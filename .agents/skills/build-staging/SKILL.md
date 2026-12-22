---
name: build-staging
description: >-
  Gera o APK Android release do app Flutter (`apps/mobile`) apontando para a API
  de staging (`https://descomplicando.onrender.com`). Use quando o usuário
  invocar /build-staging.
---

# Build Android Staging — FonoGames (`/build-staging`)

Gera o APK release do aplicativo Flutter em `apps/mobile` configurado para o ambiente de **Staging**.

## Configuração do Ambiente

- **API Base URL (Staging):** `https://descomplicando.onrender.com`
- **Media Base URL (Supabase Storage):** `https://emajaxiaiorhsyedbekw.supabase.co/storage/v1/object/public/fonogames-media/fonogames-media`
- **Diretório:** `apps/mobile`
- **Padrão de build:** `--release --split-per-abi` (gera APKs menores por arquitetura; o principal para celulares Android modernos é `app-arm64-v8a-release.apk`).
  - Se o usuário pedir explicitamente *"universal"*, omitir `--split-per-abi`.

## Fluxo Obrigatório

1. Execute na pasta `apps/mobile`:
   ```powershell
   Set-Location apps/mobile
   flutter build apk --release --split-per-abi --dart-define=API_BASE_URL=https://descomplicando.onrender.com --dart-define=MEDIA_BASE_URL=https://emajaxiaiorhsyedbekw.supabase.co/storage/v1/object/public/fonogames-media/fonogames-media --suppress-analytics
   ```
   *(Se o usuário pedir APK universal, remova `--split-per-abi`.)*

2. Após o build concluir com sucesso, liste os arquivos gerados em `apps/mobile/build/app/outputs/flutter-apk/` com tamanho em MB.

3. Apresente ao usuário:
   - Caminho clicável do APK principal (`apps/mobile/build/app/outputs/flutter-apk/app-arm64-v8a-release.apk` ou `app-release.apk`).
   - Confirmação da URL embutida (`https://descomplicando.onrender.com`).
   - Dica rápida de instalação (`flutter install --release` via USB ou envio direto do `.apk`).
