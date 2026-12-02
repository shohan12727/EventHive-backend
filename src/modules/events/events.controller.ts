
import type { Request, Response } from "express";
import { eventService } from "./events.service";
import { AppError } from "../../utils/AppError";

const parseEventId = (id: string): number => {
    const parsedId = Number(id);

    if (!Number.isInteger(parsedId) || parsedId <= 0) {
        throw new AppError("Invalid event ID", 400);
    }

    return parsedId;
};


// CREATE EVENT
const createEvent = async (req: Request, res: Response) => {

    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const result = await eventService.createEventIntoDb(
        req.body,
        req.user.id
    );

    return res.status(201).json({
        success: true,
        message: "Event created successfully",
        data: result
    });
};


// GET ALL EVENTS + SEARCH
const getAllEvents = async (req: Request, res: Response) => {

    const search =
        typeof req.query.search === "string"
            ? req.query.search.trim()
            : undefined;

    const result = await eventService.getAllEventsFromDb(search);

    return res.status(200).json({
        success: true,
        message: "Events retrieved successfully",
        data: result.rows
    });
};


// GET SINGLE EVENT
const getSingleEvent = async (req: Request, res: Response) => {

    const id = parseEventId(req.params.id);

    const result = await eventService.getSingleEventFromDB(id);

    if (result.rows.length === 0) {
        throw new AppError("Event not found", 404);
    }

    return res.status(200).json({
        success: true,
        message: "Event retrieved successfully",
        data: result.rows[0]
    });
};


// UPDATE EVENT
const updateEvent = async (req: Request, res: Response) => {

    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const id = parseEventId(req.params.id);

    const result = await eventService.updateEventFromDB(
        req.body,
        id,
        req.user.id
    );

    return res.status(200).json({
        success: true,
        message: "Event updated successfully",
        data: result.rows[0]
    });
};


// DELETE EVENT
const deleteEvent = async (req: Request, res: Response) => {

    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const id = parseEventId(req.params.id);

    await eventService.deleteEventFromDB(
        id,
        req.user.id
    );

    return res.status(200).json({
        success: true,
        message: "Event deleted successfully",
        data: null
    });
};


export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
};
