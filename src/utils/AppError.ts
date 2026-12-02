export interface ValidationError {
    field: string;
    message: string;
}

export class AppError extends Error {
    statusCode: number;
    errors?: ValidationError[];

    constructor(
        message: string,
        statusCode: number,
        errors?: ValidationError[]
    ) {
        super(message);

        this.name = "AppError";
        this.statusCode = statusCode;

        if (errors) {
            this.errors = errors;
        }

        Error.captureStackTrace(this, this.constructor);
    }
}