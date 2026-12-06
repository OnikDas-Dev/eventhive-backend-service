import type { NextFunction, Request, Response } from "express";
import {
  bookingIdParamSchema,
  createBookingSchema,
  getBookingsUserIdSchema,
} from "./booking.schemas.js";
import {
  cancelBooking,
  createBooking,
  getUserBookings,
} from "./booking.service.js";

export async function createBookingController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    next(parsed.error);
    return;
  }

  const booking = await createBooking(parsed.data, req.user?.id);

  res.status(201).json({
    success: true,
    message: "Booking confirmed successfully",
    data: booking,
  });
}

export async function getBookingsController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const rawUserId = req.query.user_id ?? (req.body as { user_id?: unknown } | undefined)?.user_id;
  const parsed = getBookingsUserIdSchema.safeParse({ user_id: rawUserId });
  if (!parsed.success) {
    next(parsed.error);
    return;
  }

  const bookings = await getUserBookings(req.user?.id, parsed.data.user_id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
}

export async function cancelBookingController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const parsed = bookingIdParamSchema.safeParse(req.params);
  if (!parsed.success) {
    next(parsed.error);
    return;
  }

  const cancelledBooking = await cancelBooking(parsed.data.id, req.user?.id);

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: cancelledBooking,
  });
}
