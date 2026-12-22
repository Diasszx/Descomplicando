# Quickstart & Validation Guide: `004-mobile-patient-auth`

Este guia descreve como validar ponta a ponta a feature de autenticação mobile, sessão segura e shell inicial no `apps/mobile` (Flutter).

## 1. Pré-requisitos

- Flutter SDK `stable` (validado em `3.47.2` / Dart `3.13.2`).
- Emulador Android ativo (`Pixel_6` / `emulator-5554`) ou dispositivo físico conectado.
- `apps/api` acessível localmente na porta `3000` (no emulador Android: `http://10.0.2.2:3000`).
- Configuração do Firebase no app Flutter (`google-services.json` para Android ou Firebase Auth Emulator via `--dart-define=FIREBASE_AUTH_EMULATOR_HOST=10.0.2.2:9099`).

## 2. Sincronizar Contratos OpenAPI → Dart

Sempre antes de validar ou após alterar `apps/api`:

```powershell
pnpm openapi:generate
cd apps/mobile
dart run swagger_parser
dart run build_runner build
```

## 3. Validação Automatizada (Quality Gate)

```powershell
cd apps/mobile
flutter analyze
flutter test
```

**Resultado esperado:** `No issues found!` no analyzer e 100% dos testes unitários e de widget passando (validadores, mapeador de erros, tracker de 30 minutos, controller de sessão, telas de auth e shell inicial).

## 4. Cenários de Validação Manual no Emulador Android

Executar o app no emulador:

```powershell
cd apps/mobile
flutter run -d emulator-5554 --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

| # | Cenário | Ação | Resultado Esperado |
| :--- | :--- | :--- | :--- |
| 1 | **Validação local (US1)** | Tocar em Entrar com e-mail inválido ou senha vazia | Bloqueia envio antes da rede e mostra erro acessível nos campos |
| 2 | **Login válido `PACIENTE`/`AUTONOMO` (US1)** | Entrar com conta ativa e sem pendências | Sincroniza via `POST /auth/sync`, salva token no cofre seguro e abre o Shell (**Jogos**, **Progresso**, **Perfil**) |
| 3 | **Reabertura silenciosa (US1)** | Fechar e reabrir o app | Revalida via `GET /auth/me` e abre direto no Shell sem pedir senha |
| 4 | **Troca obrigatória de senha (US2)** | Entrar com `PACIENTE` marcado com `mustChangePassword = true` | Bloqueia o Shell, exige nova senha válida (`>=8`, maiúscula e minúscula, diferente da temporária), confirma via `POST /auth/password-changed` e só então libera o Shell |
| 5 | **Bloqueio de `ADMIN`/`PROFISSIONAL` (US3)** | Tentar entrar com conta clínica/admin | Limpa credenciais locais, não abre o Shell e exibe aviso direcionando ao portal web |
| 6 | **Recuperação de senha e Logout (US4)** | Testar "Esqueci minha senha" e depois botão **Sair** na aba Perfil | Confirmação neutra na recuperação; **Sair** limpa cofre seguro e exige novo login ao reabrir |
| 7 | **Timeout de 30 minutos (US4)** | Simular inatividade >= 30 min (validado em teste unitário + retomada de background) | Encerra sessão local e retorna ao login com aviso claro |
| 8 | **Falha de rede (Edge Case)** | Desligar API / modo avião ao reabrir | Exibe estado de erro acolhedor com **Tentar novamente** e **Sair**, sem loading infinito |
