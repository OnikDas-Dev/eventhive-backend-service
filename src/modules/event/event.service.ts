import { AppError } from "../../errors/AppError.js";
import {
  deleteEventById,
  findEventById,
  findEvents,
  findFallbackOrganizerId,
  insertEvent,
  updateEventById,
  type EventRecord,
  type UpdateEventRecordParams,
} from "./event.repository.js";
import type {
  CreateEventInput,
  EventQueryInput,
  UpdateEventInput,
} from "./event.schemas.js";

function isPgForeignKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23503"
  );
}

export async function createEvent(
  input: CreateEventInput,
  authUserId?: number
): Promise<EventRecord> {
  let organizerId = authUserId ?? input.organizer_id;

  if (!organizerId) {
    const fallbackId = await findFallbackOrganizerId();
    if (!fallbackId) {
      throw new AppError(
        "No user found to assign as organizer. Please register a user first or pass organizer_id.",
        400
      );
    }
    organizerId = fallbackId;
  }

  try {
    return await insertEvent({
      organizerId,
      title: input.title,
      description: input.description,
      category: input.category,
      date: input.date,
      location: input.location,
      totalSeats: input.total_seats,
      availableSeats: input.total_seats,
      price: input.price,
    });
  } catch (error) {
    if (isPgForeignKeyError(error)) {
      throw new AppError("Invalid organizer_id: user does not exist", 400);
    }
    throw error;
  }
}

export async function getAllEvents(filters: EventQueryInput): Promise<{
  events: EventRecord[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}> {
  const { events, total } = await findEvents(filters);
  const totalPages = Math.ceil(total / filters.limit) || 1;

  return {
    events,
    meta: {
      total,
      page: filters.page,
      limit: filters.limit,
      totalPages,
    },
  };
}

export async function getEventById(id: number): Promise<EventRecord> {
  const event = await findEventById(id);
  if (!event) {
    throw new AppError("Event not found", 404);
  }
  return event;
}

export async function updateEvent(
  id: number,
  input: UpdateEventInput
): Promise<EventRecord> {
  const existing = await findEventById(id);
  if (!existing) {
    throw new AppError("Event not found", 404);
  }

  const updateParams: UpdateEventRecordParams = {
    title: input.title,
    description: input.description,
    category: input.category,
    date: input.date,
    location: input.location,
    price: input.price,
  };

  if (input.total_seats !== undefined) {
    const bookedSeats = existing.total_seats - existing.available_seats;
    if (input.total_seats < bookedSeats) {
      throw new AppError(
        `Total seats cannot be less than already booked seats (${bookedSeats})`,
        400
      );
    }

    updateParams.totalSeats = input.total_seats;
    updateParams.availableSeats = input.total_seats - bookedSeats;
  }

  const updated = await updateEventById(id, updateParams);
  if (!updated) {
    throw new AppError("Event not found", 404);
  }

  return updated;
}

export async function deleteEvent(id: number): Promise<void> {
  const deleted = await deleteEventById(id);
  if (!deleted) {
    throw new AppError("Event not found", 404);
  }
}

