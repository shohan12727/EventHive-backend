import type { Request, Response } from "express"
import { eventService } from "./events.service";

const createEvent = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const result = await eventService.createEventIntoDb(req.body, req.user.id);

        res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: result.rows[0],
        })
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error,
        });
    }

};


export const eventController = {
    createEvent,
}
