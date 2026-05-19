import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required") // Can't be empty
    .email("Enter a valid email address"), // Must be email format
  password: z
    .string()
    .min(1, "Password is required") // Can't be empty
    .min(6, "Password must be at least 6 characters"),
});

export type LoginFormData = z.infer<typeof loginSchema>