import type { NextFunction, Request, Response } from "express";

export type UserRole = "attendee" | "organizer";

export const authorizeRole = (...allowedRoles: readonly UserRole[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Permission Denied",
            });
        }

        return next();
    };
};