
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


export const eventService = {
    createEventIntoDb,
    getAllEventsFromDb,
    getSingleEventFromDB

};
