export type UserRole = "attendee" | "organizer";

export interface SignupInput {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
}

export interface LoginUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
}

export interface ValidationError {
    field: string;
    message: string;
}

export interface CreateEventPayload {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface CreateBookingPayload {
    event_id: number;
    tickets_booked: number;
}