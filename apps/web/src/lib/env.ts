import { z } from 'zod';

const environmentSchema = z.object({
  VITE_SUPABASE_URL: z.url('VITE_SUPABASE_URL deve ser uma URL válida.'),
  VITE_SUPABASE_ANON_KEY: z.string().min(1, 'VITE_SUPABASE_ANON_KEY é obrigatória.'),
  VITE_STORE_SLUG: z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'VITE_STORE_SLUG deve conter apenas letras minúsculas, números e hífens.',
    ),
});

const parsedEnvironment = environmentSchema.safeParse(import.meta.env);

if (!parsedEnvironment.success) {
  const details = z.prettifyError(parsedEnvironment.error);

  throw new Error(`Configuração de ambiente inválida:\n${details}`);
}

export const env = {
  supabaseUrl: parsedEnvironment.data.VITE_SUPABASE_URL,
  supabaseAnonKey: parsedEnvironment.data.VITE_SUPABASE_ANON_KEY,
  storeSlug: parsedEnvironment.data.VITE_STORE_SLUG,
} as const;
