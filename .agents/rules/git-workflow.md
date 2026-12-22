---
trigger: always_on
description: Política e fluxo obrigatório de Git colaborativo no repositório FonoGames (sem rebase, sempre pull antes de push e proteção contra perda de alterações de colegas).
---

# Regra de Fluxo Git Colaborativo (Sem Rebase e Pull Obrigatório)

Este repositório é mantido por mais de uma pessoa trabalhando simultaneamente (especialmente nas branches compartilhadas `staging` e `main`).

## Diretrizes Obrigatórias (Inegociáveis)

- ❌ **NUNCA** execute `git pull --rebase`, `git rebase` ou `git push --force` / `--force-with-lease` em branches compartilhadas (`staging`, `main` ou qualquer branch já publicada no remoto).
- ❌ **NUNCA** faça `git push` sem antes sincronizar a branch local com o remoto (`git fetch` + `git pull --no-rebase`).
- ❌ **NUNCA** resolva conflitos descartando cegamente o trabalho de outro colaborador (proibido usar `git checkout --ours` / `git checkout --theirs` sem inspecionar linha a linha o que foi alterado por ambos).
- ✅ **SEMPRE** sincronize alterações remotas via **merge padrão (`--no-rebase`)**, preservando integralmente os commits e hashes de todos os colaboradores.

## Fluxo Obrigatório Antes de Qualquer Push

Siga exatamente esta sequência antes de enviar qualquer alteração ao remoto:

1. **Verificar o estado atual da branch e arquivos modificados:**
   ```bash
   git status
   git branch --show-current
   ```
2. **Garantir que suas alterações locais estejam salvas em commit (antes de puxar do remoto):**
   ```bash
   git add <arquivos>
   git commit -m "<tipo>(<escopo>): <descrição objetiva>"
   ```
3. **Buscar e integrar as alterações dos colegas com merge padrão (SEM rebase):**
   ```bash
   git fetch origin
   git pull --no-rebase origin <branch-atual>
   ```
4. **Se houver conflitos de merge:**
   - Abra cada arquivo em conflito e leia **ambos os blocos** (`HEAD` e o commit remoto).
   - **Preserve** todas as funcionalidades, imports, schemas e ajustes feitos por outros colaboradores, combinando com as suas alterações.
   - Após resolver, valide rapidamente que o projeto ainda compila/passa nos testes (`typecheck` / `test` / `flutter analyze`) antes de finalizar o merge commit:
     ```bash
     git add <arquivos-resolvidos>
     git commit --no-edit
     ```
5. **Confirmar integridade antes do push:**
   - Verifique `git status` (working tree limpa) e `git log --oneline -n 5` (confirmando que os commits remotos dos colegas estão preservados no histórico).
6. **Só então enviar ao remoto (push normal, nunca `--force`):**
   ```bash
   git push origin <branch-atual>
   ```
