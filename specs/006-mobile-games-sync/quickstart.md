# Quickstart Validation Guide: Sincronização de Jogos Mobile

**Feature**: `006-mobile-games-sync` | **Date**: 2026-12-22

---

## Pré-requisitos

1. Flutter SDK (channel stable, Dart `^3.13.2`) e emulador Android/iOS ou dispositivo físico.
2. Backend `apps/api` acessível (localmente em `http://localhost:3000` / `http://10.0.2.2:3000` no emulador Android, ou staging/produção) com o jogo seedado `associacao-som-imagem`.
3. Três contas de teste disponíveis:
   - **Paciente A**: com `associacao-som-imagem` liberado no plano terapêutico ativo.
   - **Paciente B**: sem nenhum jogo liberado no plano terapêutico ativo.
   - **Usuário Autônomo**: com acesso ao catálogo completo.

---

## 1. Verificar Sincronia OpenAPI → Dart

Na raiz do monorepo:

```powershell
pnpm openapi:generate
Set-Location apps/mobile
dart run swagger_parser
dart run build_runner build --delete-conflicting-outputs
```

**Resultado esperado**: Nenhuma divergência ou erro de geração em `apps/mobile/lib/core/api/generated/games/`.

---

## 2. Validar Análise Estática e Testes Automatizados

```powershell
Set-Location apps/mobile
flutter pub get
flutter analyze
flutter test
```

**Resultado esperado**:
- `flutter analyze`: zero erros e zero warnings.
- `flutter test`: 100% dos testes unitários e de widget passando (catálogo, detalhes/níveis, engine `sound-image`, runner de sessão/abandoned, aba Progresso e guardrails de tema/acessibilidade).

---

## 3. Cenários de Validação Ponta a Ponta (Emulador / Dispositivo)

Execute o aplicativo apontando para a API e host de mídia:

```powershell
Set-Location apps/mobile
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000 --dart-define=MEDIA_BASE_URL=http://10.0.2.2:5173/mock-media
```

### Cenário A — Isolamento de Plano Terapêutico (US1)
1. Faça login com **Paciente A** e abra a aba **Jogos**.
   - **Esperado**: Apenas o card de `Associação Som-Imagem` é exibido; nenhum jogo fictício aparece.
2. Faça logout e login com **Paciente B**.
   - **Esperado**: Estado vazio acolhedor explicando que nenhum jogo foi liberado pelo fonoaudiólogo ainda.
3. Faça logout e login com **Usuário Autônomo**.
   - **Esperado**: Todos os jogos ativos do catálogo são exibidos.

### Cenário B — Paridade Pedagógica de "Associação Som-Imagem" (US2)
1. Com **Paciente A**, toque em `Associação Som-Imagem`.
   - **Esperado**: Nível 1 desbloqueado; Níveis 2+ bloqueados.
2. Inicie o Nível 1.
   - **Esperado**: Áudio do estímulo toca automaticamente; botão **Repetir som** reproduz novamente; botão de silenciar efeitos silencia apenas sons de feedback.
3. Toque propositalmente em uma opção incorreta.
   - **Esperado**: Feedback acolhedor sem punição; permanece na mesma rodada e permite tentar até acertar.
4. Acerte todas as rodadas até concluir o nível.
   - **Esperado**: Tela de resumo exibe acertos, total de tentativas, taxa de acerto percentual e tempo; ao voltar para os níveis, Nível 1 aparece concluído e Nível 2 desbloqueado.

### Cenário C — Saída Segura e Telemetria na Aba Progresso (US3 & US4)
1. Inicie o Nível 2, responda 1 rodada e acione o botão voltar do aparelho ou "Sair do jogo".
   - **Esperado**: Diálogo de confirmação aparece; ao confirmar, a sessão é encerrada como interrompida (`abandoned`).
2. Abra a aba **Progresso**.
   - **Esperado**: Tanto a sessão concluída do Nível 1 quanto a sessão interrompida do Nível 2 aparecem listadas com métricas coerentes e origem remota registrada no servidor.
