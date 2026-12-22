# Quickstart & Validation Guide: 005-fix-patient-registration

## Pré-requisitos

- Dependências instaladas (`pnpm install`)
- Variáveis de ambiente configuradas em `apps/api/.env` e `apps/web/.env`
- Banco PostgreSQL populado com o seed oficial (`pnpm --filter @fono/api db:seed` ou equivalente) para que o jogo real `Associação Som-Imagem` exista e esteja ativo

## Validação Automatizada (CI Local)

```powershell
pnpm --filter @fono/shared test
pnpm --filter @fono/api test
pnpm --filter @fono/web test
pnpm lint
pnpm build
```

## Cenários de Validação Manual (End-to-End)

1. **Acesso à carteira real**:
   - Faça login como `PROFISSIONAL` e clique em **Meus Pacientes** na barra lateral (`/pacientes`).
   - Confirme que não aparecem pacientes fictícios (`Lucas Gabriel Silveira`, etc.). Caso não haja pacientes, verifique o estado vazio orientativo.
2. **Apenas jogos reais no modal de cadastro**:
   - Clique em **Cadastrar Novo Paciente**.
   - Confirme que a seção **Jogos Liberados no Plano Terapêutico** exibe exclusivamente os jogos reais retornados por `GET /games` (ex.: `Associação Som-Imagem`) e nenhum jogo fictício (`Detetive das Sílabas`, etc.).
3. **Cadastro persistido ponta a ponta**:
   - Preencha nome, data de nascimento (verifique o cálculo automático de faixa etária), e-mail, senha temporária válida e selecione um jogo real.
   - Salve e confirme o toast de sucesso + atualização imediata da listagem.
   - Recarregue a página (`F5`) e confirme que o paciente continua listado com o jogo liberado.
   - Navegue para `/jogos` e confirme que o paciente recém-cadastrado aparece no seletor de contexto clínico (`ActivePatientBanner`).
4. **Validação de erros**:
   - Tente cadastrar novamente com o mesmo e-mail e confirme o erro claro de conflito sem perda dos dados do formulário.
   - Tente submeter sem selecionar nenhum jogo e confirme o erro de validação.
