import { Router } from "express";
import {
  cancelBookingController,
  createBookingController,
  getBookingsController,
} from "./booking.controller.js";

export const bookingRouter = Router();

bookingRouter.post("/", createBookingController);
bookingRouter.get("/", getBookingsController);
bookingRouter.patch("/:id/cancel", cancelBookingController);
