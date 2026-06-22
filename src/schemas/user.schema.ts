import { z } from "zod";

export const UserAccountSchema = z.object({
  account: z.object({
    id: z.number().or(z.string()),
    username: z.string(),
    displayName: z.string(),
  }),
  token: z.string(),
});

export type UserAccountType = z.TypeOf<typeof UserAccountSchema>;

export const RegisterAccountSchema = z.object({
  username: z.string(),
  password: z.string().min(6),
  confirmPassword: z.string().min(6),
});

export type RegisterAccountType = z.TypeOf<typeof RegisterAccountSchema>;

export const LoginBodySchema = z.object({
  username: z.string(),
  password: z.string(),
});

export type LoginBodyType = z.TypeOf<typeof LoginBodySchema>;
