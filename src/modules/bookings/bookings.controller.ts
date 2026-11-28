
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

const getAllBookings = async (req: Request, res: Response) => {

    try {
        const result = await bookingService.getAllBookingFromDB(req.user!.id);
        res.status(200).json({
            success: true,
            message: "Bookings retrieved successfully!",
            data: result.rows,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error,
        });
    }

}

const cancelBookings = async (req: Request, res: Response) => {

    try {
        const result = await bookingService.cancelBookingFromDB(
            Number(req.params.id),
            req.user!.id
        );
        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: result.rows,
        })
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error,
        })
    }

}



export const bookingController = {
    bookingTicket,
    getAllBookings,
    cancelBookings
};
