import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { authorizeRole } from "../../middleware/role.middleware";
import { bookingController } from "./bookings.controller";

const router = Router();


router.post("/",authenticate,authorizeRole("organizer","attendee"),bookingController.bookingTicket);





export const bookingRouter = router;