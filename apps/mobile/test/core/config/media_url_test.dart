import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/config/media_url.dart';

void main() {
  group('resolveGameMediaUrl', () {
    test('combina baseUrl e caminho relativo normalizando barras', () {
      expect(
        resolveGameMediaUrl(
          '/games/sound-image/gato.mp3',
          baseUrl: 'https://cdn.fonogames.com.br/',
        ),
        'https://cdn.fonogames.com.br/games/sound-image/gato.mp3',
      );
    });

    test('aceita URL absoluta https válida', () {
      expect(
        resolveGameMediaUrl('https://cdn.fonogames.com.br/assets/gato.png'),
        'https://cdn.fonogames.com.br/assets/gato.png',
      );
    });

    test('rejeita caminho vazio ou path traversal', () {
      expect(
        () => resolveGameMediaUrl('', baseUrl: 'https://cdn.fonogames.com.br'),
        throwsArgumentError,
      );
      expect(
        () => resolveGameMediaUrl(
          '../secrets/config.json',
          baseUrl: 'https://cdn.fonogames.com.br',
        ),
        throwsArgumentError,
      );
      expect(
        () => resolveGameMediaUrl(
          r'games\sound\gato.mp3',
          baseUrl: 'https://cdn.fonogames.com.br',
        ),
        throwsArgumentError,
      );
    });
  });
}
