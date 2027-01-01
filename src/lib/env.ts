import { z } from "zod";

const envSchema = z.object({
  API_BASE_URL: z.string().url().transform((value) => value.replace(/\/$/, "")),
  SITE_URL: z
    .string()
    .url()
    .transform((value) => value.replace(/\/$/, "")),
  GOOGLE_SITE_VERIFICATION: z.string().trim().min(1).optional(),
});

export const env = envSchema.parse(process.env);
