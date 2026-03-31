

Site: http://localhost:8080/swagger-ui/index.html


# EventHub API

A backend application for managing events, bookings, and user approvals.  
Built with Spring Boot, secured with JWT authentication, and documented using Swagger/OpenAPI.


## Features

- JWT Authentication & Authorization  
- User Roles: ADMIN, ATTENDEE  
- Admin Approval System  
- Event Management  
- Create, update, publish, cancel, delete  
- Event Search & Filtering  
- Booking Management  
- Global Exception Handling  
- Swagger/OpenAPI Documentation  


## Tech Stack

- Java 17  
- Spring Boot  
- Spring Security (JWT)  
- Spring Data JPA (Hibernate)  
- H2 Database  
- Maven  
- Swagger (springdoc-openapi)  


## How to Run

### 1. Clone the repository

```bash
git clone https://github.com/tassosal/eventhub-api.git
cd eventhub-api
```

### 2. Run the application

```bash
./mvnw spring-boot:run
```

The server will start at:

```
http://localhost:8080
```

---

## API Documentation (Swagger)

Swagger UI:

```
http://localhost:8080/swagger-ui/index.html
```

OpenAPI JSON:

```
http://localhost:8080/v3/api-docs
```

---

## Authentication

### Login

```
POST /api/auth/login
```

Example request:

```json
{
  "username": "admin",
  "password": "admin123"
}
```

Response:

```json
{
  "token": "JWT_TOKEN",
  "username": "admin",
  "role": "ADMIN"
}
```

---

### Using JWT

Add the token to requests:

```
Authorization: Bearer <JWT_TOKEN>
```

In Swagger:
- Click **Authorize**
- Paste only the token (no "Bearer")

---

## Default Admin User

```
username: admin
password: admin123
```

---

## Main Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|---------|------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login & get JWT |

---

### Events

| Method | Endpoint | Description |
|--------|---------|------------|
| GET | /api/events | Get all events |
| GET | /api/events/published | Get published events |
| GET | /api/events/{id} | Get event by ID |
| POST | /api/events | Create event (ADMIN) |
| PUT | /api/events/{id} | Update event |
| PUT | /api/events/{id}/publish | Publish event |
| PUT | /api/events/{id}/cancel | Cancel event |
| DELETE | /api/events/{id} | Delete event |

---

### Search & Filter

| Method | Endpoint |
|--------|---------|
| GET | /api/events/search?title=... |
| GET | /api/events/filter?... |

---

### Bookings

| Method | Endpoint |
|--------|---------|
| POST | /api/bookings |
| GET | /api/bookings/my/{attendeeId} |
| GET | /api/bookings/event/{eventId} |
| PUT | /api/bookings/{id}/cancel |

---

### Admin

| Method | Endpoint |
|--------|---------|
| GET | /api/admin/users |
| GET | /api/admin/users/pending |
| PUT | /api/admin/users/{id}/approve |
| PUT | /api/admin/users/{id}/reject |

---

## Error Handling

All errors return structured JSON:

```json
{
  "timestamp": "2026-03-31T11:20:02",
  "status": 400,
  "error": "Event not found"
}
```

---

## Example Workflow

1. Register user → `/api/auth/register`  
2. Admin approves user → `/api/admin/users/{id}/approve`  
3. Login → `/api/auth/login`  
4. Create event → `/api/events`  
5. Publish event → `/api/events/{id}/publish`  
6. Create booking → `/api/bookings`  

---

## Database

- H2 file database  
- Path: `./data/eventhub`  

H2 Console:

```
http://localhost:8080/h2-console
```

---

## Notes

- Stateless authentication (JWT)  
- No sessions  
- Role-based access control  
- Swagger fully integrated  