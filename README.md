# EventHub

Event management and ticket reservation web application for TEDI 2026.

## Run Locally

Backend:

```bash
cd eventhub-api
./mvnw spring-boot:run
```

Frontend:

```bash
cd eventhub-frontend
npm run dev
```

Open:

```text
http://localhost:5173/
```

## Run With Local SSL/TLS

This project includes a self-signed localhost certificate for the assignment demo.
The browser may show a warning because the certificate is not issued by a public CA.

Backend:

```bash
cd eventhub-api
./mvnw spring-boot:run -Dspring-boot.run.profiles=https
```

Frontend:

```bash
cd eventhub-frontend
npm run dev:https
```

Open:

```text
https://localhost:5173/
```

## Demo Accounts

The application seeds demo data automatically on first startup.

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Organizer | `demo-organizer` | `123456` |
| Organizer | `city-events` | `123456` |
| Attendee | `demo-attendee` | `123456` |
| Attendee | `maria21` | `123456` |
| Pending organizer | `pending-organizer` | `123456` |

The seeded dataset includes published, draft and cancelled events, ticket types,
bookings, visits, messages, media URLs and geolocation data.

## Demo Flow

1. Login as `admin` and open `/admin`.
2. Review the pending user, export events as JSON/XML, and run `Evaluate BMF`.
3. Login as `demo-organizer`, open `My Events`, create/edit/publish/cancel events.
4. Login as `demo-attendee`, search/filter events, inspect details/map, and book tickets.
5. Open `Messages` to see organizer-attendee communication.
6. Open `Events` after visiting/booked events to see personalized recommendations.

## Recommendation / Bonus Coverage

The recommendation requirement is implemented in the backend with a from-scratch
Biased Matrix Factorization service.

- bookings are treated as strong positive interactions
- event detail visits are recorded as lighter positive interactions
- users with visit history but no bookings still receive personalized suggestions
- users with no history receive a popular-events fallback
- the frontend records visits from the event details page and displays recommendations
  on the events page
- admin users can evaluate the model with holdout metrics

Main implementation files:

- `eventhub-api/src/main/java/com/example/eventhub_api/service/RecommendationService.java`
- `eventhub-api/src/main/java/com/example/eventhub_api/controller/RecommendationController.java`
- `eventhub-frontend/src/pages/Events.jsx`
- `eventhub-frontend/src/pages/EventDetails.jsx`
- `eventhub-frontend/src/pages/AdminDashboard.jsx`

Admin evaluation:

- Login as admin
- Open `/admin`
- Use `Evaluate BMF` in the recommendations panel
- Backend endpoint: `GET /api/admin/recommendations/evaluate?limit=5`
- Reported metrics include Precision@K, Recall@K, MAP@K, RMSE, total interactions,
  train/holdout split, evaluated users, factors and iterations

## Checks

Backend:

```bash
cd eventhub-api
./mvnw test
```

Frontend:

```bash
cd eventhub-frontend
npm run lint
npm run build
```

## First Time Requirements

Install Java 17 or 21 and Node.js/npm.

On Ubuntu:

```bash
sudo apt update
sudo apt install openjdk-17-jdk
```

If Spring Boot fails because of Java version, select Java 17 or 21:

```bash
sudo update-alternatives --config java
sudo update-alternatives --config javac
```

## Delivery Notes

Do not include generated/runtime folders in the final zip:

- `eventhub-api/target/`
- `eventhub-api/data/`
- `eventhub-frontend/node_modules/`
- `eventhub-frontend/dist/`

The PDF report still needs to describe design decisions, assumptions, setup,
REST API, roles/security/JWT, SSL/TLS, database design, tests and the BMF
recommendation implementation.
