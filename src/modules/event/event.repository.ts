import { pool } from "../../config/db.js";
import type { EventQueryInput } from "./event.schemas.js";

export interface EventRecord {
  id: number;
  organizer_id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizer extends EventRecord {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

export interface CreateEventRecordParams {
  organizerId: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  totalSeats: number;
  availableSeats: number;
  price: number;
}

export interface UpdateEventRecordParams {
  title?: string;
  description?: string;
  category?: string;
  date?: Date;
  location?: string;
  totalSeats?: number;
  availableSeats?: number;
  price?: number;
}

const EVENT_SELECT_COLUMNS = `
  id,
  organizer_id,
  title,
  description,
  category,
  event_date AS date,
  location,
  total_seats,
  available_seats,
  price::float8 AS price,
  created_at,
  updated_at
`;

export async function findFallbackOrganizerId(): Promise<number | null> {
  const result = await pool.query<{ id: number }>(
    `
      SELECT id
      FROM users
      ORDER BY CASE WHEN role = 'organizer' THEN 0 ELSE 1 END, id ASC
      LIMIT 1
    `
  );
  return result.rows[0]?.id ?? null;
}

export async function insertEvent(
  params: CreateEventRecordParams
): Promise<EventRecord> {
  const sql = `
    INSERT INTO events (
      organizer_id,
      title,
      description,
      category,
      event_date,
      location,
      total_seats,
      available_seats,
      price
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING ${EVENT_SELECT_COLUMNS}
  `;

  const result = await pool.query<EventRecord>(sql, [
    params.organizerId,
    params.title,
    params.description,
    params.category,
    params.date,
    params.location,
    params.totalSeats,
    params.availableSeats,
    params.price,
  ]);

  const created = result.rows[0];
  if (!created) {
    throw new Error("Failed to create event");
  }

  return created;
}

export async function findEvents(
  filters: EventQueryInput
): Promise<{ events: EventRecord[]; total: number }> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.search) {
    values.push(`%${filters.search}%`);
    const paramIndex = values.length;
    conditions.push(
      `(title ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`
    );
  }

  if (filters.category) {
    values.push(filters.category);
    conditions.push(`LOWER(category) = LOWER($${values.length})`);
  }

  if (filters.location) {
    values.push(`%${filters.location}%`);
    conditions.push(`location ILIKE $${values.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countResult = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM events ${whereClause}`,
    values
  );
  const total = countResult.rows[0]?.total ?? 0;

  const offset = (filters.page - 1) * filters.limit;
  const listValues = [...values, filters.limit, offset];
  const limitParam = values.length + 1;
  const offsetParam = values.length + 2;

  const listResult = await pool.query<EventRecord>(
    `
      SELECT ${EVENT_SELECT_COLUMNS}
      FROM events
      ${whereClause}
      ORDER BY created_at DESC, id DESC
      LIMIT $${limitParam} OFFSET $${offsetParam}
    `,
    listValues
  );

  return {
    events: listResult.rows,
    total,
  };
}

export async function findEventById(id: number): Promise<EventRecord | null> {
  const result = await pool.query<EventRecord>(
    `
      SELECT ${EVENT_SELECT_COLUMNS}
      FROM events
      WHERE id = $1
      LIMIT 1
    `,
    [id]
  );
  return result.rows[0] ?? null;
}

export async function findEventWithOrganizerById(
  id: number
): Promise<EventWithOrganizer | null> {
  const result = await pool.query<
    EventRecord & {
      organizer_name: string;
      organizer_email: string;
    }
  >(
    `
      SELECT
        e.id,
        e.organizer_id,
        e.title,
        e.description,
        e.category,
        e.event_date AS date,
        e.location,
        e.total_seats,
        e.available_seats,
        e.price::float8 AS price,
        e.created_at,
        e.updated_at,
        u.name AS organizer_name,
        u.email AS organizer_email
      FROM events e
      JOIN users u ON u.id = e.organizer_id
      WHERE e.id = $1
      LIMIT 1
    `,
    [id]
  );

  const row = result.rows[0];
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    organizer_id: row.organizer_id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    created_at: row.created_at,
    updated_at: row.updated_at,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
  };
}

export async function getConfirmedSoldTickets(
  eventId: number
): Promise<number> {
  const result = await pool.query<{ sold: number }>(
    `
      SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
    `,
    [eventId]
  );
  return result.rows[0]?.sold ?? 0;
}

export async function updateEventById(
  id: number,
  params: UpdateEventRecordParams
): Promise<EventRecord | null> {
  const fields: string[] = [];
  const values: unknown[] = [];

  const columnMap: Array<[keyof UpdateEventRecordParams, string]> = [
    ["title", "title"],
    ["description", "description"],
    ["category", "category"],
    ["date", "event_date"],
    ["location", "location"],
    ["totalSeats", "total_seats"],
    ["availableSeats", "available_seats"],
    ["price", "price"],
  ];

  for (const [key, column] of columnMap) {
    const value = params[key];
    if (value !== undefined) {
      values.push(value);
      fields.push(`${column} = $${values.length}`);
    }
  }

  if (fields.length === 0) {
    return findEventById(id);
  }

  values.push(id);
  const idParam = values.length;

  const result = await pool.query<EventRecord>(
    `
      UPDATE events
      SET ${fields.join(", ")}, updated_at = NOW()
      WHERE id = $${idParam}
      RETURNING ${EVENT_SELECT_COLUMNS}
    `,
    values
  );

  return result.rows[0] ?? null;
}

export async function deleteEventById(id: number): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 RETURNING id`,
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

