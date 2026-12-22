import '../api/dio_client.dart';

/// Base URL para assets remotos de jogos (capas, imagens de opções e áudios de estímulo).
/// Sobrescreva em build/run com: --dart-define=MEDIA_BASE_URL=https://sua-cdn.com
const String kMediaBaseUrl = String.fromEnvironment(
  'MEDIA_BASE_URL',
  defaultValue:
      'https://emajaxiaiorhsyedbekw.supabase.co/storage/v1/object/public/fonogames-media/fonogames-media',
);

/// Resolve um caminho relativo de mídia retornado pela API (`coverImagePath`, `audioPath`, `imagePath`)
/// em uma URL completa, sanitizando contra path traversal e caminhos inválidos.
String resolveGameMediaUrl(
  String relativePath, {
  String? baseUrl,
}) {
  final trimmed = relativePath.trim();
  if (trimmed.isEmpty) {
    throw ArgumentError('Caminho de mídia não pode ser vazio.');
  }

  // Permite URL absoluta apenas se já vier com http/https explícito e sem path traversal
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    final uri = Uri.tryParse(trimmed);
    if (uri == null || !uri.hasAuthority || uri.pathSegments.contains('..')) {
      throw ArgumentError('URL de mídia inválida: $relativePath');
    }
    return uri.toString();
  }

  if (trimmed.contains('..') || trimmed.contains('\\') || trimmed.contains('://')) {
    throw ArgumentError('Caminho de mídia inseguro: $relativePath');
  }

  final rawBase = (baseUrl != null && baseUrl.trim().isNotEmpty)
      ? baseUrl.trim()
      : (kMediaBaseUrl.trim().isNotEmpty ? kMediaBaseUrl.trim() : kApiBaseUrl);

  final normalizedBase = rawBase.replaceAll(RegExp(r'/+$'), '');
  final normalizedRelative = trimmed.replaceAll(RegExp(r'^/+'), '');

  if (normalizedRelative.isEmpty) {
    throw ArgumentError('Caminho de mídia inválido: $relativePath');
  }

  return '$normalizedBase/$normalizedRelative';
}
