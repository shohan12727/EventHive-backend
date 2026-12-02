
import type { Request, Response } from "express";
import { bookingService } from "./bookings.service";
import { AppError } from "../../utils/AppError";


// BOOK TICKETS
const bookingTicket = async (req: Request, res: Response) => {

    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const result = await bookingService.createBookingIntoDB(
        req.body,
        req.user.id
    );

    return res.status(201).json({
        success: true,
        message: "Tickets booked successfully",
        data: result
    });
};


// GET USER BOOKINGS
const getAllBookings = async (req: Request, res: Response) => {

    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const result = await bookingService.getAllBookingFromDB(
        req.user.id
    );

    return res.status(200).json({
        success: true,
        message: "Bookings retrieved successfully",
        data: result.rows
    });
};


// CANCEL BOOKING
const cancelBookings = async (req: Request, res: Response) => {

    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const id = Number(req.params.id);

    const result = await bookingService.cancelBookingFromDB(
        id,
        req.user.id
    );

    return res.status(200).json({
        success: true,
        message: "Booking cancelled successfully",
        data: result.rows[0]
    });
};


export const bookingController = {
    bookingTicket,
    getAllBookings,
    cancelBookings
};
