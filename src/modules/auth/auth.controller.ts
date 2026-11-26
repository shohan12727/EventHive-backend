import type { Request, Response } from "express";
import { AppError, authService } from "./auth.service";

const signup = async (req: Request, res: Response) => {
    const result = await authService.signupUser(req.body);

    res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: result,
    });
};

const login = async (req: Request, res: Response) => {
    try {
        const result = await authService.loginUser(req.body);

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: result,
        });
    } catch (error) {
        if (!(error instanceof AppError)) {
            throw error;
        }

        res.status(error.statusCode).json({
            success: false,
            message: error.message,
            ...(error.errors ? { errors: error.errors } : {}),
        });
    }
};

export const authController = {
    signup,
    login,
}