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



const getAllEvents = async (req: Request, res: Response) => {

    try {
        const result = await eventService.getAllEventsFromDb();
        res.status(200).json({
            success: true,
            message: "Events retrieved successfully!",
            data: result.rows,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error,
        });
    }
};


const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params; // req.params.id
    const result = await eventService.getSingleEventFromDB(id as string);
    // console.log(result);

    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found!!",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event retrived successfully!",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};



const updateEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await eventService.updateEventFromDB(req.body, id as string);
    // console.log(result);

    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "Event not found!!",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event updated successfully!",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};


const deleteEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await eventService.deleteEventFromDB(id as string);
    // console.log(result);

    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "Event not found!!",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event deleted successfully!",
      // data: result.rows[0],
    });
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
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
}
