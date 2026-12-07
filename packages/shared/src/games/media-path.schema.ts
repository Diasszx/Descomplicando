import { z } from 'zod';

const FORBIDDEN_PROTOCOL_REGEX = /^(https?:|data:|javascript:|blob:|file:|\/\/)/i;

export const RelativeMediaPathSchema = z
  .string()
  .trim()
  .min(1, 'Caminho de mídia é obrigatório')
  .max(300, 'Caminho de mídia excede o limite de 300 caracteres')
  .refine((value) => !value.startsWith('/'), {
    message: 'Caminho de mídia não deve iniciar com barra (/)',
  })
  .refine((value) => !value.includes('..') && !value.includes('\\'), {
    message: 'Caminho de mídia contém sequência inválida',
  })
  .refine((value) => !FORBIDDEN_PROTOCOL_REGEX.test(value), {
    message: 'Caminho de mídia deve ser relativo, sem protocolo ou domínio',
  });

export type RelativeMediaPath = z.infer<typeof RelativeMediaPathSchema>;
