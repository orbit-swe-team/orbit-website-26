import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export const loginFormSchema = z.object({
  email: z
    .string({ error: "Enter your NITT email." })
    .trim()
    .min(1, "Enter your NITT email.")
    .pipe(z.email("Enter a valid email address.")),
  password: z
    .string({ error: "Enter your password." })
    .min(1, "Enter your password.")
    .max(
      MAX_PASSWORD_LENGTH,
      `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer.`,
    ),
});

export const setPasswordFormSchema = z
  .object({
    password: z
      .string({ error: "Enter and confirm your password." })
      .min(1, "Enter and confirm your password.")
      .min(
        MIN_PASSWORD_LENGTH,
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      )
      .max(
        MAX_PASSWORD_LENGTH,
        `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer.`,
      ),
    confirmPassword: z
      .string({ error: "Confirm your password." })
      .min(1, "Confirm your password.")
      .max(
        MAX_PASSWORD_LENGTH,
        `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer.`,
      ),
    targetUri: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
