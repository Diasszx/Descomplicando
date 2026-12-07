import { describe, expect, it } from 'vitest';
import { resolveGameMediaUrl } from './media-url';

describe('resolveGameMediaUrl', () => {
  it('deve concatenar base URL do Supabase Storage com caminho relativo sem barras duplicadas', () => {
    const url = resolveGameMediaUrl(
      'associacao-som-imagem/nivel-1/audio/bola.mp3',
      'https://demo.supabase.co/storage/v1/object/public/fonogames-media/',
    );
    expect(url).toBe(
      'https://demo.supabase.co/storage/v1/object/public/fonogames-media/associacao-som-imagem/nivel-1/audio/bola.mp3',
    );
  });

  it('deve rejeitar path traversal ou URL absoluta indevida', () => {
    expect(() =>
      resolveGameMediaUrl(
        '../secreto.mp3',
        'https://demo.supabase.co/storage/v1/object/public/fonogames-media',
      ),
    ).toThrow();

    expect(() =>
      resolveGameMediaUrl(
        'https://malicious.example/audio.mp3',
        'https://demo.supabase.co/storage/v1/object/public/fonogames-media',
      ),
    ).toThrow();
  });
});
