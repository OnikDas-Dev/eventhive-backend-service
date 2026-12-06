import type { PoolClient } from "pg";
import { pool } from "../../config/db.js";

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingRecord {
  id: number;
  user_id: number;
  event_id: number;
  tickets_booked: number;
  total_price: number;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface UserBookingItem {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: number;
  status: BookingStatus;
  created_at: Date;
}

export interface LockedEventRow {
  id: number;
  organizer_id: number;
  event_date: Date;
  available_seats: number;
  price: number;
}

export interface LockedBookingWithEventRow extends BookingRecord {
  event_date: Date;
}

const BOOKING_SELECT_COLUMNS = `
  id,
  user_id,
  event_id,
  tickets_booked,
  total_price::float8 AS total_price,
  status,
  created_at,
  updated_at
`;

export async function findFallbackAttendeeId(): Promise<number | null> {
  const result = await pool.query<{ id: number }>(
    `
      SELECT id
      FROM users
      ORDER BY CASE WHEN role = 'attendee' THEN 0 ELSE 1 END, id ASC
      LIMIT 1
    `
  );
  return result.rows[0]?.id ?? null;
}

export async function findEventForBooking(
  client: PoolClient,
  eventId: number
): Promise<LockedEventRow | null> {
  const result = await client.query<LockedEventRow>(
    `
      SELECT id, organizer_id, event_date, available_seats, price::float8 AS price
      FROM events
      WHERE id = $1
      FOR UPDATE
    `,
    [eventId]
  );
  return result.rows[0] ?? null;
}

export async function adjustEventAvailableSeats(
  client: PoolClient,
  eventId: number,
  delta: number
): Promise<void> {
  await client.query(
    `
      UPDATE events
      SET available_seats = available_seats + $1, updated_at = NOW()
      WHERE id = $2
    `,
    [delta, eventId]
  );
}

export async function insertBooking(
  client: PoolClient,
  params: {
    userId: number;
    eventId: number;
    ticketsBooked: number;
    totalPrice: number;
  }
): Promise<BookingRecord> {
  const result = await client.query<BookingRecord>(
    `
      INSERT INTO bookings (user_id, event_id, tickets_booked, total_price, status)
      VALUES ($1, $2, $3, $4, 'confirmed')
      RETURNING ${BOOKING_SELECT_COLUMNS}
    `,
    [params.userId, params.eventId, params.ticketsBooked, params.totalPrice]
  );

  const booking = result.rows[0];
  if (!booking) {
    throw new Error("Failed to create booking");
  }

  return booking;
}

export async function findBookingsByUserId(
  userId: number
): Promise<UserBookingItem[]> {
  const result = await pool.query<{
    id: number;
    event_id: number;
    event_title: string;
    event_date: Date;
    event_location: string;
    tickets_booked: number;
    total_price: number;
    status: BookingStatus;
    created_at: Date;
  }>(
    `
      SELECT
        b.id,
        e.id AS event_id,
        e.title AS event_title,
        e.event_date,
        e.location AS event_location,
        b.tickets_booked,
        b.total_price::float8 AS total_price,
        b.status,
        b.created_at
      FROM bookings b
      JOIN events e ON e.id = b.event_id
      WHERE b.user_id = $1
      ORDER BY b.created_at DESC, b.id DESC
    `,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
}

export async function findBookingForCancel(
  client: PoolClient,
  bookingId: number
): Promise<LockedBookingWithEventRow | null> {
  const result = await client.query<LockedBookingWithEventRow>(
    `
      SELECT
        b.id,
        b.user_id,
        b.event_id,
        b.tickets_booked,
        b.total_price::float8 AS total_price,
        b.status,
        b.created_at,
        b.updated_at,
        e.event_date
      FROM bookings b
      JOIN events e ON e.id = b.event_id
      WHERE b.id = $1
      FOR UPDATE OF b, e
    `,
    [bookingId]
  );
  return result.rows[0] ?? null;
}

export async function markBookingCancelled(
  client: PoolClient,
  bookingId: number
): Promise<BookingRecord> {
  const result = await client.query<BookingRecord>(
    `
      UPDATE bookings
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = $1
      RETURNING ${BOOKING_SELECT_COLUMNS}
    `,
    [bookingId]
  );

  const updated = result.rows[0];
  if (!updated) {
    throw new Error("Failed to cancel booking");
  }

  return updated;
}
