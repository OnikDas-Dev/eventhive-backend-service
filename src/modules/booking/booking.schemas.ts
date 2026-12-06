import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z.coerce
    .number({ error: "Event ID is required" })
    .int("Event ID must be a whole number")
    .positive("Event ID must be a positive number"),
  tickets_booked: z.coerce
    .number({ error: "Tickets booked is required" })
    .int("Tickets booked must be a whole number")
    .positive("Tickets booked must be greater than 0"),
});

export const bookingIdParamSchema = z.object({
  id: z.coerce
    .number({ error: "Booking ID must be a valid number" })
    .int("Booking ID must be a whole number")
    .positive("Booking ID must be a positive number"),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
