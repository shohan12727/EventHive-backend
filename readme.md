# EventHive – Event & Ticket Booking Platform

EventHive is a RESTful backend application designed to manage community events and ticket bookings. It provides secure authentication, role-based access control, event management, and automatic ticket inventory management.

##  Features

- **Authentication:** User registration and login with JWT.
- **Role-Based Access:** Separate permissions for attendees and organizers.
- **Event Management:** Create, update, delete, search, and retrieve events.
- **Ticket Booking:** Book tickets with automatic price calculation.
- **Seat Management:** Automatically update available seats after booking and cancellation.
- **Booking History:** View and manage personal bookings.
- **Security:** Password hashing with bcrypt and SQL injection prevention.
- **Error Handling:** Centralized error handling with consistent API responses.

## 🛠️ Technology Stack

- Node.js
- TypeScript
- Express.js 5
- PostgreSQL
- Native PostgreSQL Driver (`pg`)
- JSON Web Token (JWT)
- bcrypt


## 📁 Project Structure

```text
EventHive/
├── src/
│   ├── config/
│   ├── middleware/
│   ├── utils/
│   ├── modules/
│   │   ├── auth/
│   │   ├── event/
│   │   └── booking/
│   ├── app.ts
│   └── server.ts
├── package.json
├── tsconfig.json
└── README.md
```

The application follows a modular architecture, separating routes, controllers, and services for better maintainability and scalability.

## ⚙️ Installation & Setup

### Prerequisites

- Node.js
- npm
- PostgreSQL database

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/eventhive-api.git
cd eventhive-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the root directory.

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
```

### 4. Run the application

Development:

```bash
npm run dev
```

Production build:

```bash
npm run build
npm start
```

## 📡 API Documentation

**Base URL:**

```text
/api/v1
```

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/signup` | Public |
| POST | `/auth/login` | Public |

### Events

| Method | Endpoint | Access |
|---|---|---|
| POST | `/events` | Organizer |
| GET | `/events` | Public |
| GET | `/events/:id` | Public |
| PATCH | `/events/:id` | Event Owner |
| DELETE | `/events/:id` | Event Owner |

### Bookings

| Method | Endpoint | Access |
|---|---|---|
| POST | `/bookings` | Authenticated |
| GET | `/bookings` | Authenticated |
| PATCH | `/bookings/:id/cancel` | Booking Owner |

### Authentication Header

Protected endpoints require a JWT token.

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

Both Bearer and raw JWT token formats are supported.

## 🗄️ Database

EventHive uses PostgreSQL with three main relational tables:

- **users:** Stores user information, hashed passwords, and roles.
- **events:** Stores event details, pricing, seat capacity, and organizer information.
- **bookings:** Stores ticket reservations, booking status, and total prices.

Database integrity is maintained using primary keys, foreign keys, unique constraints, and check constraints.

## 🔒 Security

- Passwords are hashed using bcrypt.
- JWT verification protects authenticated routes.
- Role-based middleware restricts unauthorized operations.
- Parameterized SQL queries prevent SQL injection.
- Environment variables protect sensitive configuration.
- Centralized error handling prevents exposure of internal errors.

## 🌐 Deployment

| Resource | Link |
|---|---|
| Live Backend | YOUR_DEPLOYMENT_URL |
| GitHub Repository | YOUR_GITHUB_REPOSITORY |
| Database | NeonDB / PostgreSQL |

## 🎤 Technical Interview Video

**JWT Authentication Flow** [Watch Here](https://youtu.be/Olaj1vTdlV4?si=QKYxQwrCiyndA8A0)

**SQL Injection & Parameterized Queries** [Watch Here](https://youtu.be/Olaj1vTdlV4?si=WBlhdP2u9lzbqzER)


## 👨‍💻 Author

**Ashraful Islam Shohan**

- GitHub: [@shohan12727](https://github.com/shohan12727)
- Portfolio: [shohan001.netlify.app](https://shohan001.netlify.app)

---
