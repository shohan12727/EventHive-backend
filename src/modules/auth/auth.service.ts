import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../db";
import config from "../../config";

type UserRole = "attendee" | "organizer";

interface SignupInput {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
}

interface LoginUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
}

interface ValidationError {
    field: string;
    message: string;
}


export class AppError extends Error {
    statusCode: number;
    errors: ValidationError[] | undefined;

    constructor(message: string, statusCode: number, errors?: ValidationError[]) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.errors = errors;
    }
}

const signupUser = async (body: SignupInput) => {

    // 1. Validate input
    const { name, email, password } = body;
    const role = body.role ?? "attendee";

    const errors: ValidationError[] = [];

    if (typeof name !== "string" || !name.trim()) {
        errors.push({
            field: "name",
            message: "Name is required",
        });
    }

    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errors.push({
            field: "email",
            message: "Valid email is required",
        });
    }

    if (typeof password !== "string" || !password) {
        errors.push({
            field: "password",
            message: "Password is required",
        });
    }

    if (role !== "attendee" && role !== "organizer") {
        errors.push({
            field: "role",
            message: "Role must be attendee or organizer",
        });
    }

    if (errors.length > 0) {
        throw new AppError("Validation Error", 400, errors);
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Check existing email
    const existingUser = await pool.query(
        `SELECT id FROM users WHERE email = $1`,
        [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
        throw new AppError("Email already registered", 409);
    }

    // 3. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Insert user into database
    try {
        const result = await pool.query(
            `INSERT INTO users (name, email, password, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, role, created_at, updated_at`,
            [
                name.trim(),
                normalizedEmail,
                hashedPassword,
                role,
            ]
        );

        // 5. Return user data without password
        return result.rows[0];

    } catch (error: unknown) {

        // Handle duplicate email race condition
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "23505"
        ) {
            throw new AppError("Email already registered", 409);
        }
        throw error;
    }
};

const loginUser = async (body: unknown) => {
    const input = typeof body === "object" && body !== null && !Array.isArray(body)
        ? body
        : {};
    const emailValue = "email" in input ? input.email : undefined;
    const passwordValue = "password" in input ? input.password : undefined;
    const email = typeof emailValue === "string" ? emailValue.trim() : "";
    const password = typeof passwordValue === "string" ? passwordValue : "";
    const errors: ValidationError[] = [];

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push({
            field: "email",
            message: "Valid email is required",
        });
    }

    if (!password) {
        errors.push({
            field: "password",
            message: "Password is required",
        });
    }

    if (errors.length > 0) {
        throw new AppError("Validation Error", 400, errors);
    }

    const normalizedEmail = email.toLowerCase();
    const result = await pool.query(
        `SELECT id, name, email, password, role FROM users WHERE email = $1`,
        [normalizedEmail]
    );
    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password))) {
        throw new AppError("Invalid email or password", 401);
    }

    const safeUser: LoginUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
    };
    const secret = config.jwt_secret;
    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    const signOptions: SignOptions = {
        expiresIn: config.jwt_expires_in as `${number}${"s" | "m" | "h" | "d"}`,
    };
    const token = jwt.sign({ id: safeUser.id, role: safeUser.role }, secret, signOptions);

    return { token, user: safeUser };
};

export const authService = {
    signupUser,
    loginUser,
}