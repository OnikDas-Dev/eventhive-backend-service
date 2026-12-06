import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import {
  cancelBookingController,
  createBookingController,
  getBookingsController,
} from "./booking.controller.js";

export const bookingRouter = Router();

bookingRouter.post("/", authenticate, createBookingController);
bookingRouter.get("/", authenticate, getBookingsController);
bookingRouter.patch("/:id/cancel", authenticate, cancelBookingController);
