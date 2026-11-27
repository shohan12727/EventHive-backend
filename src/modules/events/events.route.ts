import { authorizeRole } from './../../middleware/role.middleware';
import { eventController } from './events.controller';
import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";

const router = Router();

router.post("/", authenticate, authorizeRole("organizer"), eventController.createEvent);
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);
router.patch("/:id", authenticate, authorizeRole("organizer"), eventController.updateEvent);
router.delete("/:id", authenticate, authorizeRole("organizer"), eventController.deleteEvent);


export const eventRouter = router;