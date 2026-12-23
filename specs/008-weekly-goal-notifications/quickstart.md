# Quickstart & Validation Guide: Metas Semanais e Notificações Push no Android

**Feature**: `008-weekly-goal-notifications`  
**References**: [spec.md](./spec.md) | [data-model.md](./data-model.md) | [notifications-api.yaml](./contracts/notifications-api.yaml)

---

## Pré-requisitos

1. PostgreSQL acessível via `apps/api/.env` (`DATABASE_URL`).
2. Credenciais do Firebase Admin SDK configuradas em `apps/api/.env` (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) para envio real via FCM.
3. App Android configurado com `google-services.json` em `apps/mobile/android/app/google-services.json` (mesmo projeto Firebase) e emulador/dispositivo físico Android (API 33+ recomendado para validar permissão `POST_NOTIFICATIONS`).

---

## Passos de Setup e Sincronização de Contratos

```powershell
# 1. Aplicar migrations e gerar Prisma Client
pnpm --filter @fono/api db:migrate:deploy
pnpm --filter @fono/api db:generate

# 2. Compilar contratos compartilhados e regerar OpenAPI
pnpm --filter @fono/shared build
pnpm --filter @fono/api openapi:generate

# 3. Sincronizar clientes Dart no app Flutter
cd apps/mobile
flutter pub get
dart run swagger_parser
dart run build_runner build --delete-conflicting-outputs
cd ../..
```

---

## Cenários de Validação End-to-End

### Cenário 1 — Profissional configura meta semanal na Web (US1 + US4)
1. Subir API (`pnpm --filter @fono/api dev`) e Web (`pnpm --filter @fono/web dev`).
2. Autenticar como `PROFISSIONAL`, abrir **Pacientes** e editar ou cadastrar um paciente.
3. Selecionar **Seg, Qua, Sex** e horário **18:00**; verificar o badge derivado `Meta: 3x por semana` e salvar.
4. **Resultado esperado**: A lista de pacientes exibe `0/3 esta semana` para o paciente; ao reabrir o modal, os dias e o horário aparecem persistidos.

### Cenário 2 — Registro do dispositivo e visualização da meta no Android (US3)
1. Autenticar no app Flutter Android com o paciente configurado.
2. Conceder a permissão de notificações do Android quando solicitada.
3. **Resultado esperado**:
   - O card de meta semanal aparece na aba **Jogos** exibindo `0 de 3 dias concluídos` e os dias/horário definidos.
   - O backend registra o token FCM em `notification_device_tokens` com `is_active = true`.
   - Na aba **Perfil**, o switch **Lembretes de meta semanal** permite desligar/ligar pushes sem permitir edição dos dias/horário.

### Cenário 3 — Contabilização 1x/dia e Push de Parabéns (US2 + US3)
1. No Android, concluir 1 sessão de um jogo liberado no plano terapêutico.
2. **Resultado esperado**: Progresso atualiza para `1 de 3`.
3. Concluir uma 2ª sessão no mesmo dia calendário.
4. **Resultado esperado**: Progresso permanece `1 de 3` (teto de 1 crédito por dia).
5. Ao completar o 3º dia distinto na mesma semana, o paciente recebe 1 push de celebração de meta concluída e nenhum lembrete adicional é enviado até a segunda-feira seguinte.

### Cenário 4 — Mensagens Progressivas e Tap no Android (US2)
1. Configurar o horário de lembrete para 1–2 minutos à frente no dia atual.
2. **Resultado esperado**:
   - Com 0/3 concluídos: recebe push de início ("Vamos começar a meta da semana...").
   - Com 1/3 concluídos: recebe push de continuidade ("Vamos continuar a meta da sua semana! Faltam 2 dias...").
   - Com 2/3 concluídos: recebe push de reta final ("Estamos quase terminando a meta! Falta só 1 dia...").
   - Ao tocar na notificação (app em background ou fechado), o app abre diretamente na tela inicial de jogos (`/shell`).
3. Ao fazer logout no Android, o token é marcado como `is_active = false` e novos pushes não são entregues ao aparelho.

---

## Verificação Automatizada (Qualidade & CI)

```powershell
pnpm --filter @fono/shared test
pnpm --filter @fono/api test
pnpm --filter @fono/web test
pnpm --filter @fono/api typecheck
pnpm --filter @fono/web typecheck
cd apps/mobile; flutter analyze; flutter test; cd ../..
```
