
import { pool } from "../../db";
import type { CreateEventPayload, UpdateEventPayload } from "../../types/type";
import { AppError } from "../../utils/AppError";

// CREATE EVENT
const createEventIntoDb = async (
    payload: CreateEventPayload,
    organizerId: number
) => {
    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price
    } = payload;

    // Validate required fields
    const errors = [];

    for (const field of ["title", "description", "category", "date", "location"] as const) {
        if (typeof payload[field] !== "string" || !payload[field].trim()) {
            errors.push({
                field,
                message: `${field} is required`
            });
        }
    }

    if (!Number.isInteger(total_seats) || total_seats <= 0) {
        errors.push({
            field: "total_seats",
            message: "Total seats must be a positive integer"
        });
    }

    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
        errors.push({
            field: "price",
            message: "Price must be a non-negative number"
        });
    }

    if (typeof date !== "string" || !Number.isFinite(Date.parse(date))) {
        errors.push({
            field: "date",
            message: "Valid date is required"
        });
    }

    if (errors.length > 0) {
        throw new AppError("Validation Error", 400, errors);
    }

    const result = await pool.query(
        `
        INSERT INTO events (
            title,
            description,
            category,
            date,
            location,
            total_seats,
            available_seats,
            price,
            organizer_id
        )
        VALUES ($1,$2,$3,$4,$5,$6,$6,$7,$8)
        RETURNING *
        `,
        [
            title.trim(),
            description.trim(),
            category.trim(),
            date,
            location.trim(),
            total_seats,
            price,
            organizerId
        ]
    );

    return result.rows[0];
};


// GET ALL EVENTS + SEARCH
const getAllEventsFromDb = async (search?: string) => {

    const result = await pool.query(
        `
        SELECT *
        FROM events
        WHERE
            $1::text IS NULL
            OR title ILIKE $1
            OR description ILIKE $1
        ORDER BY created_at DESC
        `,
        [search ? `%${search}%` : null]
    );

    return result;
};


// GET SINGLE EVENT
const getSingleEventFromDB = async (id: number) => {

    const result = await pool.query(
        `
        SELECT
            e.id,
            e.title,
            e.description,
            e.category,
            e.date,
            e.location,
            e.total_seats,
            e.available_seats,
            e.price,
            e.organizer_id,
            json_build_object(
                'id', u.id,
                'name', u.name,
                'email', u.email
            ) AS organizer,
            e.created_at,
            e.updated_at
        FROM events e
        JOIN users u ON u.id = e.organizer_id
        WHERE e.id = $1
        `,
        [id]
    );

    return result;
};


// UPDATE EVENT
const updateEventFromDB = async (
    payload: UpdateEventPayload,
    id: number,
    organizerId: number
) => {

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Check event existence and lock its row
        const eventResult = await client.query(
            `
            SELECT id, organizer_id
            FROM events
            WHERE id = $1
            FOR UPDATE
            `,
            [id]
        );

        if (eventResult.rows.length === 0) {
            throw new AppError("Event not found", 404);
        }

        // 2. Check ownership
        if (eventResult.rows[0].organizer_id !== organizerId) {
            throw new AppError(
                "You are not authorized to update this event",
                403
            );
        }

        // 3. Validate allowed fields
        const allowedFields = [
            "title",
            "description",
            "category",
            "date",
            "location",
            "total_seats",
            "price"
        ] as const;

        const fields = Object.entries(payload).filter(
            ([key, value]) =>
                allowedFields.includes(key as typeof allowedFields[number]) &&
                value !== undefined
        );

        if (fields.length === 0) {
            throw new AppError(
                "At least one field is required",
                400
            );
        }

        const errors = [];

        for (const [key, value] of fields) {
            if (
                ["title", "description", "category", "location"].includes(key) &&
                (typeof value !== "string" || !value.trim())
            ) {
                errors.push({
                    field: key,
                    message: `${key} cannot be empty`
                });
            }

            if (
                key === "total_seats" &&
                (!Number.isInteger(value) || Number(value) <= 0)
            ) {
                errors.push({
                    field: key,
                    message: "Total seats must be a positive integer"
                });
            }

            if (
                key === "price" &&
                (typeof value !== "number" || !Number.isFinite(value) || value < 0)
            ) {
                errors.push({
                    field: key,
                    message: "Price must be non-negative"
                });
            }

            if (
                key === "date" &&
                (typeof value !== "string" || !Number.isFinite(Date.parse(value)))
            ) {
                errors.push({
                    field: key,
                    message: "Valid date is required"
                });
            }
        }

        if (errors.length > 0) {
            throw new AppError("Validation Error", 400, errors);
        }

        // 4. Build parameterized UPDATE query
        const setParts: string[] = [];
        const values: unknown[] = [];

        for (const [key, value] of fields) {
            values.push(
                typeof value === "string" ? value.trim() : value
            );

            setParts.push(`${key} = $${values.length}`);
        }

        // 5. Recalculate available seats only if total_seats changes
        const totalSeats = payload.total_seats;

        if (totalSeats !== undefined) {

            const soldResult = await client.query(
                `
                SELECT COALESCE(SUM(tickets_booked), 0) AS sold
                FROM bookings
                WHERE event_id = $1
                AND status = 'confirmed'
                `,
                [id]
            );

            const sold = Number(soldResult.rows[0].sold);

            if (totalSeats < sold) {
                throw new AppError(
                    "Total seats cannot be lower than tickets already sold",
                    400
                );
            }

            const availableSeats = totalSeats - sold;

            values.push(availableSeats);

            setParts.push(
                `available_seats = $${values.length}`
            );
        }

        setParts.push("updated_at = NOW()");

        values.push(id);

        // 6. Execute update
        const result = await client.query(
            `
            UPDATE events
            SET ${setParts.join(", ")}
            WHERE id = $${values.length}
            RETURNING *
            `,
            values
        );

        await client.query("COMMIT");

        return result;

    } catch (error) {

        await client.query("ROLLBACK");

        throw error;

    } finally {
        client.release();
    }
};


// DELETE EVENT
const deleteEventFromDB = async (
    id: number,
    organizerId: number
) => {

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Check event existence and lock its row
        const eventResult = await client.query(
            `
            SELECT id, organizer_id
            FROM events
            WHERE id = $1
            FOR UPDATE
            `,
            [id]
        );

        if (eventResult.rows.length === 0) {
            throw new AppError("Event not found", 404);
        }

        // 2. Check ownership
        if (eventResult.rows[0].organizer_id !== organizerId) {
            throw new AppError(
                "You are not authorized to delete this event",
                403
            );
        }

        // 3. Check confirmed bookings
        const bookingResult = await client.query(
            `
            SELECT COUNT(*)::int AS count
            FROM bookings
            WHERE event_id = $1
            AND status = 'confirmed'
            `,
            [id]
        );

        if (bookingResult.rows[0].count > 0) {
            throw new AppError(
                "Cannot delete event with confirmed bookings",
                400
            );
        }

        // 4. Delete event
        // Cancelled bookings will be deleted by ON DELETE CASCADE
        await client.query(
            `
            DELETE FROM events
            WHERE id = $1
            `,
            [id]
        );

        await client.query("COMMIT");

        return true;

    } catch (error) {

        await client.query("ROLLBACK");

        throw error;

    } finally {
        client.release();
    }
};


export const eventService = {
    createEventIntoDb,
    getAllEventsFromDb,
    getSingleEventFromDB,
    updateEventFromDB,
    deleteEventFromDB
};
