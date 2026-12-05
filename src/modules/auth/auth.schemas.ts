import { z } from "zod";

export const ALLOWED_SIGNUP_ROLES = ["attendee", "organizer"] as const;
export type AccountRole = (typeof ALLOWED_SIGNUP_ROLES)[number];

export const registerRequestSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(1, "Name cannot be empty")
    .max(120, "Name must not exceed 120 characters"),
  email: z
    .string({ error: "Email is required" })
    .trim()
    .toLowerCase()
    .pipe(z.email("Please provide a valid email address"))
    .refine((value) => value.length <= 255, {
      message: "Email must not exceed 255 characters",
    }),
  password: z
    .string({ error: "Password is required" })
    .min(6, "Password must be at least 6 characters long")
    .max(128, "Password must not exceed 128 characters"),
  role: z
    .enum(ALLOWED_SIGNUP_ROLES, {
      error: "Role must be either 'attendee' or 'organizer'",
    })
    .default("attendee"),
});

export type RegisterRequestInput = z.infer<typeof registerRequestSchema>;

export const loginRequestSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .trim()
    .toLowerCase()
    .pipe(z.email("Please provide a valid email address")),
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required"),
});

export type LoginRequestInput = z.infer<typeof loginRequestSchema>;

