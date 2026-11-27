
import { pool } from "../../db";

interface CreateEventPayload {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
}

const createEventIntoDb = async (
    payload: CreateEventPayload,
    organizerId: number,
) => {
    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
    } = payload;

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
        VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
        RETURNING *
        `,
        [
            title,
            description,
            category,
            date,
            location,
            total_seats,
            price,
            organizerId,
        ]
    );

    return result;
};

const getAllEventsFromDb = async () => {
    const result = await pool.query(`
    SELECT * FROM events  
      `);
    return result;
}


// const getSingleEventFromDB = async (id: string) => {
//   const result = await pool.query(
//     `
//     SELECT * FROM events WHERE id=$1  
//       `,
//     [id],
//   );
//   return result;
// };

const getSingleEventFromDB = async (id: string) => {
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
        [id],
    );

    return result;
};



const updateEventFromDB = async (payload: any, id: string) => {
    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
    } = payload;

    // 1. Check whether the event exists
    const eventResult = await pool.query(
        `SELECT id FROM events WHERE id = $1`,
        [id]
    );

    if (eventResult.rows.length === 0) {
        throw new Error("Event not found");
    }

    // 2. Build dynamic UPDATE query
    const fields = {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
    };

    const setParts: string[] = [];
    const values: any[] = [];

    for (const [key, value] of Object.entries(fields)) {
        if (value !== undefined) {
            values.push(value);
            setParts.push(`${key} = $${values.length}`);
        }
    }

    // 3. Handle seat adjustment
    if (total_seats !== undefined) {
        const soldResult = await pool.query(
            `
            SELECT COALESCE(SUM(tickets_booked), 0) AS sold
            FROM bookings
            WHERE event_id = $1
            AND status = 'confirmed'
            `,
            [id]
        );

        const sold = Number(soldResult.rows[0].sold);

        if (total_seats < sold) {
            throw new Error(
                `Cannot reduce total seats below tickets already sold (${sold})`
            );
        }

        const availableSeats = total_seats - sold;

        values.push(availableSeats);
        setParts.push(`available_seats = $${values.length}`);
    }

    // 4. Validate that at least one field is provided
    if (setParts.length === 0) {
        throw new Error("At least one field is required");
    }

    // 5. Update timestamp
    setParts.push(`updated_at = NOW()`);

    // 6. Add event ID to parameterized values
    values.push(id);

    // 7. Execute dynamic UPDATE query
    const result = await pool.query(
        `
        UPDATE events
        SET ${setParts.join(", ")}
        WHERE id = $${values.length}
        RETURNING *
        `,
        values
    );

    return result;
};


const deleteEventFromDB = async (id: string) => {
    const result = await pool.query(
        `
    DELETE FROM events WHERE id=$1  
      `,
        [id],
    );
    return result;
};



export const eventService = {
    createEventIntoDb,
    getAllEventsFromDb,
    getSingleEventFromDB,
    updateEventFromDB,
    deleteEventFromDB

};
