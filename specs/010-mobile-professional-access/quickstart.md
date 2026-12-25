# Quickstart & Validação Ponta a Ponta: Acesso Profissional no Mobile (010)

## 1. Sincronização de Contratos OpenAPI → Dart

```powershell
pnpm --filter @fono/shared build
pnpm --filter @fono/api openapi:generate
cd apps/mobile
flutter pub get
dart run swagger_parser
dart run build_runner build --delete-conflicting-outputs
```

## 2. Cenários de Validação

### Cenário A — Login `PROFISSIONAL` + MFA TOTP + Biometria (US1)
1. Abrir o app mobile e autenticar com conta `PROFISSIONAL` sem MFA.
2. **Esperado**: abre `MfaSetupPage` exibindo QR Code, chave copiável e campo de 6 dígitos; após confirmar código válido do autenticador, entra na `ProfessionalShellPage`.
3. Aceitar o diálogo de opt-in biométrico, fazer logout/bloquear e reentrar com biometria: **esperado** acesso direto ao shell profissional.
4. Tentar login com conta `ADMIN`: **esperado** `RoleBlockedPage` orientando o portal web.

### Cenário B — Contexto Clínico + Trava de Sessão (US2)
1. No shell profissional, confirmar 4 abas (`Pacientes`, `Jogos`, `Progresso`, `Perfil`) e banner fixo **"Modo Teste Livre"**.
2. Jogar uma partida em Modo Teste e verificar que não aparece no prontuário de pacientes.
3. Selecionar um paciente na aba `Pacientes`: banner muda para **"Atendendo: [Nome]"**.
4. Ativar **"Travar tela na sessão do paciente"** e tentar abrir a aba `Pacientes` ou `Perfil`: **esperado** prompt biométrico/PIN do dispositivo (`local_auth`).
5. Jogar uma partida no contexto do paciente e confirmar que o registro aparece na aba `Progresso` daquele paciente e no portal web.

### Cenário C — Carteira e Confirmação de Convite criado pela IA (US3)
1. Na aba `Pacientes`, filtrar por **"Aguardando confirmação"**, abrir um paciente criado via MCP (feature 009), conferir o e-mail e tocar em **Confirmar e enviar convite**.
2. **Esperado**: status muda para **"Convite enviado"** em menos de 30 s.
3. Cadastrar um novo paciente pelo app (modo convite padrão) e editar os jogos/meta semanal de um paciente existente.

### Cenário D — Conexões de IA no Mobile (US4)
1. Abrir `Perfil` → **Conexões de IA**.
2. **Esperado**: exibe IAs conectadas (ex.: Muse), dias restantes até expiração, bottom sheet com histórico de 90 dias e revogação funcional.

## 3. Suite Automatizada

```powershell
cd apps/mobile
flutter analyze
flutter test
```
