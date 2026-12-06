import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../errors/AppError.js";
import {
  createEventSchema,
  eventIdParamSchema,
  eventQuerySchema,
  updateEventSchema,
} from "./event.schemas.js";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from "./event.service.js";

export async function createEventController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    next(new AppError("Authentication required", 401));
    return;
  }

  const parsed = createEventSchema.safeParse(req.body);
  if (!parsed.success) {
    next(parsed.error);
    return;
  }

  const event = await createEvent(parsed.data, req.user.id);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
}

export async function getEventsController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const parsed = eventQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    next(parsed.error);
    return;
  }

  const { events, meta } = await getAllEvents(parsed.data);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
    meta,
  });
}

export async function getEventByIdController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const parsed = eventIdParamSchema.safeParse(req.params);
  if (!parsed.success) {
    next(parsed.error);
    return;
  }

  const event = await getEventById(parsed.data.id);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
}

export async function updateEventController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    next(new AppError("Authentication required", 401));
    return;
  }

  const paramResult = eventIdParamSchema.safeParse(req.params);
  if (!paramResult.success) {
    next(paramResult.error);
    return;
  }

  const bodyResult = updateEventSchema.safeParse(req.body);
  if (!bodyResult.success) {
    next(bodyResult.error);
    return;
  }

  const updatedEvent = await updateEvent(
    paramResult.data.id,
    bodyResult.data,
    req.user.id
  );

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: updatedEvent,
  });
}

export async function deleteEventController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    next(new AppError("Authentication required", 401));
    return;
  }

  const paramResult = eventIdParamSchema.safeParse(req.params);
  if (!paramResult.success) {
    next(paramResult.error);
    return;
  }

  await deleteEvent(paramResult.data.id, req.user.id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
}

