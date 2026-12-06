import { Router } from "express";
import { authenticate, authorizeRoles } from "../../middleware/auth.middleware.js";
import {
  createEventController,
  deleteEventController,
  getEventByIdController,
  getEventsController,
  updateEventController,
} from "./event.controller.js";

export const eventRouter = Router();

eventRouter.post(
  "/",
  authenticate,
  authorizeRoles("organizer"),
  createEventController
);
eventRouter.get("/", getEventsController);
eventRouter.get("/:id", getEventByIdController);
eventRouter.patch(
  "/:id",
  authenticate,
  authorizeRoles("organizer"),
  updateEventController
);
eventRouter.delete(
  "/:id",
  authenticate,
  authorizeRoles("organizer"),
  deleteEventController
);
