import { pool } from "../../config/db.js";
import { AppError } from "../../errors/AppError.js";
import {
  adjustEventAvailableSeats,
  findBookingForCancel,
  findBookingsByUserId,
  findEventForBooking,
  findFallbackAttendeeId,
  insertBooking,
  markBookingCancelled,
  type BookingRecord,
  type UserBookingItem,
} from "./booking.repository.js";
import type { CreateBookingInput } from "./booking.schemas.js";

function getPgErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    return (error as { code?: string }).code;
  }
  return undefined;
}

async function resolveTargetUserId(
  authUserId?: number,
  requestedUserId?: number
): Promise<number> {
  const directUserId = authUserId ?? requestedUserId;
  if (directUserId) {
    return directUserId;
  }

  const fallbackId = await findFallbackAttendeeId();
  if (!fallbackId) {
    throw new AppError(
      "No user found to process booking. Please register a user first or pass user_id.",
      400
    );
  }

  return fallbackId;
}

export async function createBooking(
  input: CreateBookingInput,
  authUserId?: number
): Promise<BookingRecord> {
  const userId = await resolveTargetUserId(authUserId, input.user_id);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const event = await findEventForBooking(client, input.event_id);
    if (!event) {
      throw new AppError("Event not found", 404);
    }

    if (event.organizer_id === userId) {
      throw new AppError("You cannot book your own event", 403);
    }

    if (new Date(event.event_date) <= new Date()) {
      throw new AppError("Cannot book tickets for a past event", 400);
    }

    if (event.available_seats < input.tickets_booked) {
      throw new AppError("Not enough seats available", 400);
    }

    const totalPrice = Number((event.price * input.tickets_booked).toFixed(2));

    await adjustEventAvailableSeats(client, event.id, -input.tickets_booked);

    const booking = await insertBooking(client, {
      userId,
      eventId: event.id,
      ticketsBooked: input.tickets_booked,
      totalPrice,
    });

    await client.query("COMMIT");
    return booking;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);

    if (getPgErrorCode(error) === "23503") {
      throw new AppError("Invalid user_id: user does not exist", 400);
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function getUserBookings(
  authUserId?: number,
  requestedUserId?: number
): Promise<UserBookingItem[]> {
  const userId = await resolveTargetUserId(authUserId, requestedUserId);
  return findBookingsByUserId(userId);
}

export async function cancelBooking(
  bookingId: number,
  authUserId?: number
): Promise<BookingRecord> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const booking = await findBookingForCancel(client, bookingId);
    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    if (authUserId !== undefined && booking.user_id !== authUserId) {
      throw new AppError("You are not allowed to cancel this booking", 403);
    }

    if (booking.status === "cancelled") {
      throw new AppError("Booking is already cancelled", 409);
    }

    if (new Date(booking.event_date) <= new Date()) {
      throw new AppError(
        "Cannot cancel a booking after the event has passed",
        400
      );
    }

    const updatedBooking = await markBookingCancelled(client, booking.id);
    await adjustEventAvailableSeats(
      client,
      booking.event_id,
      booking.tickets_booked
    );

    await client.query("COMMIT");
    return updatedBooking;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
