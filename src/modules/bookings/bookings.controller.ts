
import type { Request, Response } from "express";
import { bookingService } from "./bookings.service";

const bookingTicket = async (req: Request, res: Response) => {
    try {
        const result = await bookingService.createBookingIntoDB(
            req.body,
            req.user!.id
        );

        res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: result,
        });

    } catch (error: any) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message,
            error: error,
        });
    }
};

export const bookingController = {
    bookingTicket,
};
