import { RelativeMediaPathSchema } from '@fono/shared';
import { webEnv } from './env';

export function resolveGameMediaUrl(relativePath: string, baseUrl: string = webEnv.VITE_MEDIA_BASE_URL): string {
  const sanitizedRelative = RelativeMediaPathSchema.parse(relativePath);
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return `${normalizedBase}/${sanitizedRelative}`;
}
