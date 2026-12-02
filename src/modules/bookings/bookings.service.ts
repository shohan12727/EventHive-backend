import { pool } from "../../db";
import type { CreateBookingPayload } from "../../types/type";

// Create booking

const createBookingIntoDB = async (
    payload: CreateBookingPayload,
    attendee_id: number
) => {
    const { event_id, tickets_booked } = payload;

    // 1. Validate input
    if (
        !Number.isInteger(event_id) ||
        event_id <= 0 ||
        !Number.isInteger(tickets_booked) ||
        tickets_booked <= 0
    ) {
        const error: any = new Error(
            "Invalid event_id or tickets_booked"
        );
        error.statusCode = 400;
        throw error;
    }

    // 2. Execute booking query
    const result = await pool.query(
        `
        WITH target_event AS MATERIALIZED (
            SELECT
                id,
                organizer_id,
                date,
                price,
                available_seats
            FROM events
            WHERE id = $1
            FOR UPDATE
        ),

        updated_event AS (
            UPDATE events AS e
            SET
                available_seats = e.available_seats - $2,
                updated_at = CURRENT_TIMESTAMP
            FROM target_event AS te
            WHERE
                e.id = te.id
                AND te.organizer_id <> $3
                AND te.date >= CURRENT_TIMESTAMP
                AND te.available_seats >= $2
            RETURNING e.id, te.price
        ),

        inserted_booking AS (
            INSERT INTO bookings (
                event_id,
                attendee_id,
                tickets_booked,
                total_price,
                status
            )
            SELECT
                ue.id,
                $3,
                $2,
                ue.price * $2,
                'confirmed'
            FROM updated_event AS ue
            RETURNING *
        )

        SELECT
            'booked' AS outcome,
            jsonb_build_object(
                'id', ib.id,
                'event_id', ib.event_id,
                'attendee_id', ib.attendee_id,
                'tickets_booked', ib.tickets_booked,
                'total_price', ib.total_price::text,
                'status', ib.status,
                'created_at', ib.created_at,
                'updated_at', ib.updated_at
            ) AS booking
        FROM inserted_booking AS ib

        UNION ALL

        SELECT
            CASE
                WHEN te.organizer_id = $3
                    THEN 'own_event'

                WHEN te.date < CURRENT_TIMESTAMP
                    THEN 'event_passed'

                WHEN te.available_seats < $2
                    THEN 'insufficient_seats'

                ELSE 'booking_failed'
            END AS outcome,
            NULL::jsonb AS booking
        FROM target_event AS te
        WHERE NOT EXISTS (
            SELECT 1 FROM inserted_booking
        )

        UNION ALL

        SELECT
            'not_found' AS outcome,
            NULL::jsonb AS booking
        WHERE NOT EXISTS (
            SELECT 1 FROM target_event
        );
        `,
        [event_id, tickets_booked, attendee_id]
    );

    // 3. Get booking result
    const booking = result.rows[0];

    // 4. Handle business errors
    if (booking.outcome === "not_found") {
        const error: any = new Error("Event not found");
        error.statusCode = 404;
        throw error;
    }

    if (booking.outcome === "own_event") {
        const error: any = new Error(
            "Organizers cannot book their own events"
        );
        error.statusCode = 403;
        throw error;
    }

    if (booking.outcome === "event_passed") {
        const error: any = new Error(
            "Cannot book an event that has already passed"
        );
        error.statusCode = 400;
        throw error;
    }

    if (booking.outcome === "insufficient_seats") {
        const error: any = new Error(
            "Sold out or insufficient available seats"
        );
        error.statusCode = 400;
        throw error;
    }

    if (booking.outcome !== "booked") {
        const error: any = new Error(
            `Booking failed. Actual outcome: ${booking.outcome}`
        );
        error.statusCode = 500;
        throw error;
    }

    // 5. Return booking information
    return booking.booking;
};


// get all booking


const getAllBookingFromDB = async (userId: number) => {

    const result = await pool.query(
        `
        SELECT
            b.id,
            json_build_object(
                'id', e.id,
                'title', e.title,
                'date', e.date,
                'location', e.location
            ) AS event,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
        FROM bookings AS b
        JOIN events AS e
            ON b.event_id = e.id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC
        `,
        [userId]
    );

    return result;
};


//cancel booking 

const cancelBookingFromDB = async (bookingId: number, userId: number) => {

    // 1. Validate booking ID
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        throw Object.assign(new Error("Invalid booking ID"), {
            statusCode: 400,
        });
    }

    const client = await pool.connect();

    try {

        await client.query("BEGIN");

        // 2. Find booking and its associated event
        const bookingResult = await client.query(
            `
            SELECT
                b.id,
                b.event_id,
                b.attendee_id,
                b.tickets_booked,
                b.total_price,
                b.status,
                e.date
            FROM bookings AS b
            JOIN events AS e
                ON b.event_id = e.id
            WHERE b.id = $1
            FOR UPDATE OF b, e
            `,
            [bookingId]
        );

        // 3. Check whether booking exists
        if (bookingResult.rows.length === 0) {
            throw Object.assign(new Error("Booking not found"), {
                statusCode: 404,
            });
        }

        const booking = bookingResult.rows[0];

        // 4. Check booking ownership
        if (booking.attendee_id !== userId) {
            throw Object.assign(new Error("You are not authorized to cancel this booking"), {
                statusCode: 403,
            });
        }

        // 5. Check whether already cancelled
        if (booking.status === "cancelled") {
            throw Object.assign(new Error("Booking is already cancelled"), {
                statusCode: 409,
            });
        }

        // 6. Check whether event has already started
        if (new Date(booking.date).getTime() <= Date.now()) {
            throw Object.assign(new Error("Cannot cancel booking after the event has started"), {
                statusCode: 400,
            });
        }

        // 7. Update booking status
        const updatedBooking = await client.query(
            `
            UPDATE bookings
            SET
                status = 'cancelled',
                updated_at = NOW()
            WHERE id = $1
            RETURNING *
            `,
            [bookingId]
        );

        // 8. Restore available seats
        await client.query(
            `
            UPDATE events
            SET
                available_seats = available_seats + $1,
                updated_at = NOW()
            WHERE id = $2
            `,
            [booking.tickets_booked, booking.event_id]
        );

        await client.query("COMMIT");

        return updatedBooking;

    } catch (error) {

        await client.query("ROLLBACK");

        throw error;

    } finally {

        client.release();

    }
};



export const bookingService = {
    createBookingIntoDB,
    getAllBookingFromDB,
    cancelBookingFromDB
};
