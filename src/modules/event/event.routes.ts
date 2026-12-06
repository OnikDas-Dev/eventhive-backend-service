import { Router } from "express";
import {
  createEventController,
  deleteEventController,
  getEventByIdController,
  getEventsController,
  updateEventController,
} from "./event.controller.js";

export const eventRouter = Router();

eventRouter.post("/", createEventController);
eventRouter.get("/", getEventsController);
eventRouter.get("/:id", getEventByIdController);
eventRouter.patch("/:id", updateEventController);
eventRouter.delete("/:id", deleteEventController);

