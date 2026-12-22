---
name: build-prod
description: >-
  Valida (`flutter analyze` e `flutter test`) e gera o APK/AAB Android release
  do app Flutter (`apps/mobile`) apontando para a API de produção
  (`https://fono-api-liaw.onrender.com`). Use quando o usuário invocar
  /build-prod.
---

# Build Android Produção — FonoGames (`/build-prod`)

Executa validação de qualidade e gera o build release do aplicativo Flutter em `apps/mobile` configurado para o ambiente de **Produção**.

## Configuração do Ambiente

- **API Base URL (Produção):** `https://fono-api-liaw.onrender.com`
- **Media Base URL (Supabase Storage):** `https://emajaxiaiorhsyedbekw.supabase.co/storage/v1/object/public/fonogames-media/fonogames-media`
- **Diretório:** `apps/mobile`
- **Padrão de build:** `--release --split-per-abi` (gera APKs leves por arquitetura; o principal para celulares modernos é `app-arm64-v8a-release.apk`).
  - Se o usuário pedir *"universal"*, omita `--split-per-abi`.
  - Se o usuário pedir *"Play Store"* ou *"aab"*, execute `flutter build appbundle --release --dart-define=API_BASE_URL=https://fono-api-liaw.onrender.com --dart-define=MEDIA_BASE_URL=https://emajaxiaiorhsyedbekw.supabase.co/storage/v1/object/public/fonogames-media/fonogames-media`.

## Fluxo Obrigatório

1. **Quality Gate antes de gerar build de produção:**
   ```powershell
   Set-Location apps/mobile
   flutter analyze --suppress-analytics
   flutter test --suppress-analytics
   ```
   Se `flutter analyze` ou `flutter test` falhar, **pare e reporte os erros** antes de gerar o APK de produção.

2. **Gerar build release de produção:**
   ```powershell
   Set-Location apps/mobile
   flutter build apk --release --split-per-abi --dart-define=API_BASE_URL=https://fono-api-liaw.onrender.com --dart-define=MEDIA_BASE_URL=https://emajaxiaiorhsyedbekw.supabase.co/storage/v1/object/public/fonogames-media/fonogames-media --suppress-analytics
   ```

3. Liste os artefatos gerados em `apps/mobile/build/app/outputs/flutter-apk/` (ou `bundle/release/` para `.aab`) com tamanho em MB.

4. Apresente ao usuário:
   - Caminho clicável do APK/AAB gerado.
   - Confirmação da URL de produção embutida (`https://fono-api-liaw.onrender.com`).
   - Lembrete de conferência do `google-services.json` de produção (quando o fluxo Firebase estiver ativo).
