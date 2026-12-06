import { z } from "zod";

export const createEventSchema = z.object({
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(1, "Title cannot be empty")
    .max(200, "Title must not exceed 200 characters"),
  description: z.string().trim().default(""),
  category: z
    .string({ error: "Category is required" })
    .trim()
    .min(1, "Category cannot be empty")
    .max(100, "Category must not exceed 100 characters"),
  date: z.coerce.date({ error: "Please provide a valid event date" }),
  location: z
    .string({ error: "Location is required" })
    .trim()
    .min(1, "Location cannot be empty")
    .max(255, "Location must not exceed 255 characters"),
  total_seats: z.coerce
    .number({ error: "Total seats is required" })
    .int("Total seats must be a whole number")
    .positive("Total seats must be greater than 0"),
  price: z.coerce
    .number({ error: "Price must be a valid number" })
    .min(0, "Price cannot be negative")
    .default(0),
  organizer_id: z.coerce.number().int().positive().optional(),
});

export const eventQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  location: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const eventIdParamSchema = z.object({
  id: z.coerce
    .number({ error: "Event ID must be a valid number" })
    .int("Event ID must be a whole number")
    .positive("Event ID must be a positive number"),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type EventQueryInput = z.infer<typeof eventQuerySchema>;

export const updateEventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title cannot be empty")
      .max(200, "Title must not exceed 200 characters")
      .optional(),
    description: z.string().trim().optional(),
    category: z
      .string()
      .trim()
      .min(1, "Category cannot be empty")
      .max(100, "Category must not exceed 100 characters")
      .optional(),
    date: z.coerce
      .date({ error: "Please provide a valid event date" })
      .optional(),
    location: z
      .string()
      .trim()
      .min(1, "Location cannot be empty")
      .max(255, "Location must not exceed 255 characters")
      .optional(),
    total_seats: z.coerce
      .number({ error: "Total seats must be a valid number" })
      .int("Total seats must be a whole number")
      .positive("Total seats must be greater than 0")
      .optional(),
    price: z.coerce
      .number({ error: "Price must be a valid number" })
      .min(0, "Price cannot be negative")
      .optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: "At least one field must be provided to update" }
  );

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

