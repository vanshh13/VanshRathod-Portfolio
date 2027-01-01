import { z } from "zod";

const envSchema = z.object({
  API_BASE_URL: z.string().url().transform((value) => value.replace(/\/$/, "")),
  SITE_URL: z
    .string()
    .url()
    .transform((value) => value.replace(/\/$/, "")),
});

export const env = envSchema.parse(process.env);
