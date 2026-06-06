

# To access the site:

- BACKEND:
cd eventhub-api
~TEDI/eventhub-api: ./mvnw clean spring-boot:run

- FRONTEND:
cd eventhub-frontend
~TEDI/eventhub-frontend: npm run dev

Then ctrl + click this: http://localhost:5173/

# To run with local SSL/TLS:

This project includes a self-signed localhost certificate for the assignment demo.
The browser may show a warning because the certificate is not issued by a public CA.

- HTTPS BACKEND:
cd eventhub-api
./mvnw spring-boot:run -Dspring-boot.run.profiles=https

Backend URL: https://localhost:8443

- HTTPS FRONTEND:
cd eventhub-frontend
npm run dev:https

Frontend URL: https://localhost:5173/

# Recommendation / bonus coverage:

The recommendation requirement is implemented in the backend with a from-scratch
Biased Matrix Factorization service:

- bookings are treated as strong positive interactions
- event detail visits are recorded as lighter positive interactions
- users with visit history but no bookings still receive personalized suggestions
- users with no history receive a popular-events fallback
- the frontend records visits from the event details page and displays recommendations
  on the events page

Main implementation files:

- `eventhub-api/src/main/java/com/example/eventhub_api/service/RecommendationService.java`
- `eventhub-api/src/main/java/com/example/eventhub_api/controller/RecommendationController.java`
- `eventhub-frontend/src/pages/Events.jsx`
- `eventhub-frontend/src/pages/EventDetails.jsx`

Covered by tests:

- visit-only recommendation history
- popular fallback for users without history
- booking and ticket capacity edge cases

Run all current checks:

Backend:
cd eventhub-api
./mvnw test

Frontend:
cd eventhub-frontend
npm run lint
npm run build


# To login (Login as admin needed to create an event):

Username: admin
Password: admin123

# As an atendee login (Cannot create or handle events):

Username: user3
Password: 123456

# New user admin approval:

(/eventhub-frontend/src/pages/AdminDashboard.jsx && /eventhub-frontend/src/App.jsx)

Terminal 1 — Backend
cd ~/TEDI/eventhub-api
./mvnw spring-boot:run

Terminal 2 — Frontend
cd ~/TEDI/eventhub-frontend
npm run dev

Terminal 3 — Test user registration

Paste:

curl -i -X POST http://localhost:8080/api/auth/register \
-H "Content-Type: application/json" \
-d '{
  "username": "user3",
  "password": "123456",
  "firstName": "Test",
  "lastName": "User",
  "email": "user3@test.com",
  "role": "ATTENDEE"
}'

After that:

Open frontend:

http://localhost:5173/admin
You see the new pending user.

Click: Approve or Reject
The card disappears instantly.

# run first time (requirements)

sudo apt update
sudo apt install openjdk-17-jdk

terminal 1 - run backend
cd eventhub-api
./mvnw spring-boot:run

## error chance
IF there is an error in running spring-boot:run, make sure
that you are running java 17 or java 21. You can do so by 
running the following commands, and following the instructions.

sudo update-alternatives --config java
sudo update-alternatives --config javac

terminal 2 - run front end
