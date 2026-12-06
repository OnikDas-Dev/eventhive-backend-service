import { AppError } from "../../errors/AppError.js";
import {
  deleteEventById,
  findEventById,
  findEvents,
  findEventWithOrganizerById,
  getConfirmedSoldTickets,
  insertEvent,
  updateEventById,
  type EventRecord,
  type EventWithOrganizer,
  type UpdateEventRecordParams,
} from "./event.repository.js";
import type {
  CreateEventInput,
  EventQueryInput,
  UpdateEventInput,
} from "./event.schemas.js";

export async function createEvent(
  input: CreateEventInput,
  organizerId: number
): Promise<EventRecord> {
  return insertEvent({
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

export async function getEventById(id: number): Promise<EventWithOrganizer> {
  const event = await findEventWithOrganizerById(id);
  if (!event) {
    throw new AppError("Event not found", 404);
  }
  return event;
}

export async function updateEvent(
  id: number,
  input: UpdateEventInput,
  organizerId: number
): Promise<EventRecord> {
  const existing = await findEventById(id);
  if (!existing) {
    throw new AppError("Event not found", 404);
  }

  if (existing.organizer_id !== organizerId) {
    throw new AppError("You are not allowed to update this event", 403);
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
    const sold = await getConfirmedSoldTickets(id);
    if (input.total_seats < sold) {
      throw new AppError(
        `Total seats cannot be less than sold tickets (${sold})`,
        400
      );
    }

    updateParams.totalSeats = input.total_seats;
    updateParams.availableSeats = input.total_seats - sold;
  }

  const updated = await updateEventById(id, updateParams);
  if (!updated) {
    throw new AppError("Event not found", 404);
  }

  return updated;
}

export async function deleteEvent(
  id: number,
  organizerId: number
): Promise<void> {
  const existing = await findEventById(id);
  if (!existing) {
    throw new AppError("Event not found", 404);
  }

  if (existing.organizer_id !== organizerId) {
    throw new AppError("You are not allowed to delete this event", 403);
  }

  const sold = await getConfirmedSoldTickets(id);
  if (sold > 0) {
    throw new AppError(
      "Cannot delete event that has confirmed bookings",
      400
    );
  }

  const deleted = await deleteEventById(id);
  if (!deleted) {
    throw new AppError("Event not found", 404);
  }
}

