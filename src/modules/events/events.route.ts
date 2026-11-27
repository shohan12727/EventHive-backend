import { eventController } from './events.controller';
import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { authorizeRole } from "../../middleware/role.middleware";

const router =Router();

router.post("/", authenticate, authorizeRole("organizer"), eventController.createEvent);

export const eventRouter = router;