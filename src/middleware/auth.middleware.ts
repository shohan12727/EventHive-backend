import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import type { UserRole } from "./role.middleware";

const isAuthenticatedUser = (
    payload: string | JwtPayload,
): payload is JwtPayload & { id: number; role: UserRole } => {
    return (
        typeof payload === "object" &&
        payload !== null &&
        typeof payload.id === "number" &&
        Number.isSafeInteger(payload.id) &&
        (payload.role === "attendee" || payload.role === "organizer")
    );
};

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
    if (!config.jwt_secret) {
        return res.status(500).json({
            success: false,
            message: "Authentication is not configured",
        });
    }

    const authorization = req.get("authorization")?.trim();
    if (!authorization) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized",
        });
    }

    const bearerMatch = /^Bearer\s+(\S+)$/i.exec(authorization);
    const token = bearerMatch ? bearerMatch[1] : authorization;
    if (!token || /\s/.test(token)) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized",
        });
    }

    let payload: string | JwtPayload;
    try {
        payload = jwt.verify(token, config.jwt_secret, {
            algorithms: ["HS256"],
        });
    } catch {
        return res.status(401).json({
            success: false,
            message: "Unauthorized",
        });
    }

    if (!isAuthenticatedUser(payload)) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized",
        });
    }

    req.user = {
        id: payload.id,
        role: payload.role,
    };
    return next();
};
