import { Router } from "express";
import {
  createEventController,
  getEventByIdController,
  getEventsController,
} from "./event.controller.js";

export const eventRouter = Router();

eventRouter.post("/", createEventController);
eventRouter.get("/", getEventsController);
eventRouter.get("/:id", getEventByIdController);

