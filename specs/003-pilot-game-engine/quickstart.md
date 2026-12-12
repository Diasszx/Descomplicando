# Quickstart & Validation Guide: Motor de Jogos e Jogo Piloto (Associação Som-Imagem)

**Feature**: `003-pilot-game-engine`  
**References**: [spec.md](./spec.md) | [data-model.md](./data-model.md) | [contracts/](./contracts/)

---

## 1. Pré-requisitos

1. Node.js 22+ e `pnpm` instalados.
2. PostgreSQL ativo (local ou nuvem) com `DATABASE_URL` configurada em `apps/api/.env`.
3. Bucket público criado no **Supabase Storage** (ex.: `fonogames-media`) contendo os áudios `.mp3` e imagens `.webp`/`.png` dos 3 níveis do jogo piloto `associacao-som-imagem`.
4. Variável `VITE_MEDIA_BASE_URL` configurada em `apps/web/.env` apontando para a URL pública do bucket (ex.: `https://<project-ref>.supabase.co/storage/v1/object/public/fonogames-media`).

---

## 2. Setup do Banco e Carga Inicial (Seed)

```bash
# 1. Aplicar migrations do Prisma
pnpm --filter @fono/api prisma migrate dev

# 2. Popular matriz terapêutica, jogo piloto (3 níveis x 5 rodadas) e vínculos de teste
pnpm --filter @fono/api prisma db seed

# 3. Compilar contratos compartilhados
pnpm --filter @fono/shared build
```

---

## 3. Execução Local e Validação Automatizada

```bash
# Subir API e Web em paralelo
pnpm dev

# Checagens obrigatórias da Constitution (CI gates)
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

---

## 4. Cenários de Validação Ponta a Ponta

### Cenário 1 — Usuário Autônomo executa o jogo piloto com erro e acerto (US1 / Q1 / Q4)
1. Faça login como usuário `AUTONOMO` e acesse `/jogos`.
2. Confirme que o card **Associação Som-Imagem** aparece usando `GameCard` (sem cores hardcoded e sem anúncios).
3. Abra o jogo, confirme que os **3 níveis** estão desbloqueados e inicie o **Nível 1** (2 opções por rodada).
4. Na 1ª rodada, clique propositalmente na figura incorreta → verifique o feedback gentil, que o áudio permanece disponível para repetição e que a rodada não avança.
5. Clique na figura correta → confirme o avanço até concluir as 5 rodadas.
6. No resumo final e em `/jogos/historico`, verifique:
   - Status `Concluída`, `6` tentativas totais (`5` acertos, `1` erro, `83,33%`), ordem das tentativas e `reactionTimeMs` preenchidos.
7. Inicie novamente o Nível 1 e confirme que a ordem das rodadas e posições das figuras foram embaralhadas.

### Cenário 2 — Fonoaudiólogo com Context Switcher e Banner Fixo (US2 / Anti-IDOR)
1. Faça login como `PROFISSIONAL` e abra `/jogos` sem paciente selecionado → jogue e confirme em `/jogos/historico` que a sessão foi gravada com origem `TESTE_PROFISSIONAL_AUTONOMO`.
2. Selecione um paciente da sua carteira ativa no Context Switcher → confirme o **banner fixo** exibindo o nome do paciente no catálogo e dentro da partida.
3. Inicie diretamente o **Nível 3** (seleção livre para profissional) e conclua a partida → confirme que a sessão foi gravada no prontuário do paciente com origem `CLINICA_PRESENCIAL`.
4. (Teste de segurança/Supertest) Tente iniciar sessão passando o `patientId` de outro profissional → confirme resposta `403 Forbidden`.

### Cenário 3 — Abandono Voluntário e Fechamento de Aba (US3)
1. Inicie o Nível 1, responda 2 rodadas e clique em **Sair** (confirmando no diálogo) → verifique em `/jogos/historico` o status `Abandonada` com as 2 tentativas preservadas.
2. Inicie outra partida, responda 1 rodada e feche a aba do navegador → reabra `/jogos/historico` e confirme o registro como `Abandonada` com 1 tentativa preservada.

### Cenário 4 — Paciente com Prescrição por Jogo Inteiro e Desbloqueio Sequencial (US4 / Q3)
1. Faça login como `PACIENTE` que tenha apenas o jogo piloto liberado no plano `ACTIVE`.
2. Em `/jogos`, confirme que apenas jogos liberados aparecem.
3. Abra o jogo piloto: confirme **Nível 1 desbloqueado** e **Níveis 2 e 3 bloqueados**.
4. Conclua o Nível 1 → confirme que o **Nível 2** é imediatamente desbloqueado e que a sessão foi gravada com origem `CASA_REMOTO`.
5. Tente acessar via URL direta um jogo não liberado ou iniciar o Nível 3 ainda bloqueado → confirme bloqueio (`403 Forbidden` na API e mensagem segura na UI).
