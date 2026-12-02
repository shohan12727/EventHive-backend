
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/app.ts
var import_express4 = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/modules/auth/auth.service.ts
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);

// src/db/index.ts
var import_pg = require("pg");

// src/config/index.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config({
  path: import_path.default.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN ?? "7d"
};
var config_default = config;

// src/db/index.ts
var pool = new import_pg.Pool({
  connectionString: config_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
           CREATE TABLE IF NOT EXISTS users (
           id SERIAL PRIMARY KEY,
           name VARCHAR(255) NOT NULL,
           email VARCHAR(255) UNIQUE NOT NULL,
           password VARCHAR(255) NOT NULL,
           role VARCHAR(20) NOT NULL DEFAULT 'attendee',    
           CHECK (role IN ('attendee', 'organizer')),
           created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
           updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            `);
    await pool.query(`
               CREATE TABLE IF NOT EXISTS events (
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(100) NOT NULL,
            date TIMESTAMP NOT NULL,
            location VARCHAR(255) NOT NULL,
            total_seats INT NOT NULL CHECK (total_seats > 0),
            available_seats INT NOT NULL
                CHECK (available_seats >= 0 AND available_seats <= total_seats),
            price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
            organizer_id INT NOT NULL REFERENCES users(id),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
               );
                `);
    await pool.query(`
              CREATE TABLE IF NOT EXISTS bookings (
            id SERIAL PRIMARY KEY,

            event_id INT NOT NULL
                REFERENCES events(id) ON DELETE CASCADE,
            attendee_id INT NOT NULL
                REFERENCES users(id),
            tickets_booked INT NOT NULL
                CHECK (tickets_booked > 0),
            total_price DECIMAL(10, 2) NOT NULL CHECK (total_price >= 0),
            status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
                CHECK (status IN ('confirmed', 'cancelled')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );    
            `);
    console.log("Database connected...");
  } catch (error) {
    console.log(error);
  }
};

// src/modules/auth/auth.service.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(message, statusCode, errors) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
};
var signupUser = async (body) => {
  const { name, email, password } = body;
  const role = body.role ?? "attendee";
  const errors = [];
  if (typeof name !== "string" || !name.trim()) {
    errors.push({
      field: "name",
      message: "Name is required"
    });
  }
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.push({
      field: "email",
      message: "Valid email is required"
    });
  }
  if (typeof password !== "string" || !password) {
    errors.push({
      field: "password",
      message: "Password is required"
    });
  }
  if (role !== "attendee" && role !== "organizer") {
    errors.push({
      field: "role",
      message: "Role must be attendee or organizer"
    });
  }
  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await pool.query(
    `SELECT id FROM users WHERE email = $1`,
    [normalizedEmail]
  );
  if (existingUser.rows.length > 0) {
    throw new AppError("Email already registered", 409);
  }
  const hashedPassword = await import_bcryptjs.default.hash(password, 10);
  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, role, created_at, updated_at`,
      [
        name.trim(),
        normalizedEmail,
        hashedPassword,
        role
      ]
    );
    return result.rows[0];
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      throw new AppError("Email already registered", 409);
    }
    throw error;
  }
};
var loginUser = async (body) => {
  const input = typeof body === "object" && body !== null && !Array.isArray(body) ? body : {};
  const emailValue = "email" in input ? input.email : void 0;
  const passwordValue = "password" in input ? input.password : void 0;
  const email = typeof emailValue === "string" ? emailValue.trim() : "";
  const password = typeof passwordValue === "string" ? passwordValue : "";
  const errors = [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push({
      field: "email",
      message: "Valid email is required"
    });
  }
  if (!password) {
    errors.push({
      field: "password",
      message: "Password is required"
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
  if (!user || !await import_bcryptjs.default.compare(password, user.password)) {
    throw new AppError("Invalid email or password", 401);
  }
  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
  const secret = config_default.jwt_secret;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  const signOptions = {
    expiresIn: config_default.jwt_expires_in
  };
  const token = import_jsonwebtoken.default.sign({ id: safeUser.id, role: safeUser.role }, secret, signOptions);
  return { token, user: safeUser };
};
var authService = {
  signupUser,
  loginUser
};

// src/modules/auth/auth.controller.ts
var signup = async (req, res) => {
  const result = await authService.signupUser(req.body);
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: result
  });
};
var login = async (req, res) => {
  try {
    const result = await authService.loginUser(req.body);
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    if (!(error instanceof AppError)) {
      throw error;
    }
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...error.errors ? { errors: error.errors } : {}
    });
  }
};
var authController = {
  signup,
  login
};

// src/modules/auth/auth.route.ts
var router = (0, import_express.Router)();
router.post("/signup", authController.signup);
router.post("/login", authController.login);
var authRoute = router;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/middleware/role.middleware.ts
var authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Permission Denied"
      });
    }
    return next();
  };
};

// src/modules/events/events.service.ts
var createEventIntoDb = async (payload, organizerId) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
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
      organizerId
    ]
  );
  return result;
};
var getAllEventsFromDb = async () => {
  const result = await pool.query(`
    SELECT * FROM events  
      `);
  return result;
};
var getSingleEventFromDB = async (id) => {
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
var updateEventFromDB = async (payload, id) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  } = payload;
  const eventResult = await pool.query(
    `SELECT id FROM events WHERE id = $1`,
    [id]
  );
  if (eventResult.rows.length === 0) {
    throw new Error("Event not found");
  }
  const fields = {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  };
  const setParts = [];
  const values = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value !== void 0) {
      values.push(value);
      setParts.push(`${key} = $${values.length}`);
    }
  }
  if (total_seats !== void 0) {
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
  if (setParts.length === 0) {
    throw new Error("At least one field is required");
  }
  setParts.push(`updated_at = NOW()`);
  values.push(id);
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
var deleteEventFromDB = async (id) => {
  const result = await pool.query(
    `
    DELETE FROM events WHERE id=$1  
      `,
    [id]
  );
  return result;
};
var eventService = {
  createEventIntoDb,
  getAllEventsFromDb,
  getSingleEventFromDB,
  updateEventFromDB,
  deleteEventFromDB
};

// src/modules/events/events.controller.ts
var createEvent = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await eventService.createEventIntoDb(req.body, req.user.id);
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var getAllEvents = async (req, res) => {
  try {
    const result = await eventService.getAllEventsFromDb();
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully!",
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var getSingleEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await eventService.getSingleEventFromDB(id);
    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found!!"
      });
    }
    res.status(200).json({
      success: true,
      message: "Event retrived successfully!",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await eventService.updateEventFromDB(req.body, id);
    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "Event not found!!"
      });
    }
    res.status(200).json({
      success: true,
      message: "Event updated successfully!",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await eventService.deleteEventFromDB(id);
    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "Event not found!!"
      });
    }
    res.status(200).json({
      success: true,
      message: "Event deleted successfully!"
      // data: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/modules/events/events.route.ts
var import_express2 = require("express");

// src/middleware/auth.middleware.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var isAuthenticatedUser = (payload) => {
  return typeof payload === "object" && payload !== null && typeof payload.id === "number" && Number.isSafeInteger(payload.id) && (payload.role === "attendee" || payload.role === "organizer");
};
var authenticate = (req, res, next) => {
  if (!config_default.jwt_secret) {
    return res.status(500).json({
      success: false,
      message: "Authentication is not configured"
    });
  }
  const authorization = req.get("authorization")?.trim();
  if (!authorization) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized"
    });
  }
  const bearerMatch = /^Bearer\s+(\S+)$/i.exec(authorization);
  const token = bearerMatch ? bearerMatch[1] : authorization;
  if (!token || /\s/.test(token)) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized"
    });
  }
  let payload;
  try {
    payload = import_jsonwebtoken2.default.verify(token, config_default.jwt_secret, {
      algorithms: ["HS256"]
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: "Unauthorized"
    });
  }
  if (!isAuthenticatedUser(payload)) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized"
    });
  }
  req.user = {
    id: payload.id,
    role: payload.role
  };
  return next();
};

// src/modules/events/events.route.ts
var router2 = (0, import_express2.Router)();
router2.post("/", authenticate, authorizeRole("organizer"), eventController.createEvent);
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getSingleEvent);
router2.patch("/:id", authenticate, authorizeRole("organizer"), eventController.updateEvent);
router2.delete("/:id", authenticate, authorizeRole("organizer"), eventController.deleteEvent);
var eventRouter = router2;

// src/modules/bookings/bookings.route.ts
var import_express3 = require("express");

// src/modules/bookings/bookings.service.ts
var createBookingIntoDB = async (payload, attendee_id) => {
  const { event_id, tickets_booked } = payload;
  if (!Number.isInteger(event_id) || event_id <= 0 || !Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    const error = new Error(
      "Invalid event_id or tickets_booked"
    );
    error.statusCode = 400;
    throw error;
  }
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
  const booking = result.rows[0];
  if (booking.outcome === "not_found") {
    const error = new Error("Event not found");
    error.statusCode = 404;
    throw error;
  }
  if (booking.outcome === "own_event") {
    const error = new Error(
      "Organizers cannot book their own events"
    );
    error.statusCode = 403;
    throw error;
  }
  if (booking.outcome === "event_passed") {
    const error = new Error(
      "Cannot book an event that has already passed"
    );
    error.statusCode = 400;
    throw error;
  }
  if (booking.outcome === "insufficient_seats") {
    const error = new Error(
      "Sold out or insufficient available seats"
    );
    error.statusCode = 400;
    throw error;
  }
  if (booking.outcome !== "booked") {
    const error = new Error(
      `Booking failed. Actual outcome: ${booking.outcome}`
    );
    error.statusCode = 500;
    throw error;
  }
  return booking.booking;
};
var getAllBookingFromDB = async (userId) => {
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
var cancelBookingFromDB = async (bookingId, userId) => {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw Object.assign(new Error("Invalid booking ID"), {
      statusCode: 400
    });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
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
    if (bookingResult.rows.length === 0) {
      throw Object.assign(new Error("Booking not found"), {
        statusCode: 404
      });
    }
    const booking = bookingResult.rows[0];
    if (booking.attendee_id !== userId) {
      throw Object.assign(new Error("You are not authorized to cancel this booking"), {
        statusCode: 403
      });
    }
    if (booking.status === "cancelled") {
      throw Object.assign(new Error("Booking is already cancelled"), {
        statusCode: 409
      });
    }
    if (new Date(booking.date).getTime() <= Date.now()) {
      throw Object.assign(new Error("Cannot cancel booking after the event has started"), {
        statusCode: 400
      });
    }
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
var bookingService = {
  createBookingIntoDB,
  getAllBookingFromDB,
  cancelBookingFromDB
};

// src/modules/bookings/bookings.controller.ts
var bookingTicket = async (req, res) => {
  try {
    const result = await bookingService.createBookingIntoDB(
      req.body,
      req.user.id
    );
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
      error
    });
  }
};
var getAllBookings = async (req, res) => {
  try {
    const result = await bookingService.getAllBookingFromDB(req.user.id);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully!",
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var cancelBookings = async (req, res) => {
  try {
    const result = await bookingService.cancelBookingFromDB(
      Number(req.params.id),
      req.user.id
    );
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var bookingController = {
  bookingTicket,
  getAllBookings,
  cancelBookings
};

// src/modules/bookings/bookings.route.ts
var router3 = (0, import_express3.Router)();
router3.post("/", authenticate, authorizeRole("organizer", "attendee"), bookingController.bookingTicket);
router3.get("/", authenticate, authorizeRole("organizer", "attendee"), bookingController.getAllBookings);
router3.patch("/:id/cancel", authenticate, authorizeRole("organizer", "attendee"), bookingController.cancelBookings);
var bookingRouter = router3;

// src/app.ts
var app = (0, import_express4.default)();
app.use(import_express4.default.json());
app.use((0, import_cors.default)());
app.use(import_express4.default.urlencoded({ extended: true }));
app.use(import_express4.default.text());
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "This is root.",
    author: "KING"
  });
});
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var main = async () => {
  initDB();
  app_default.listen(config_default.port, () => {
    console.log(`This server is running on port ${config_default.port}`);
  });
};
main();
//# sourceMappingURL=server.cjs.map