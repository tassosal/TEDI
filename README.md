

# To access the site:

- BACKEND:
cd eventhub-api
~TEDI/eventhub-api: ./mvnw clean spring-boot:run

- FRONTEND:
cd eventhub-frontend
~TEDI/eventhub-frontend: npm run dev

Then ctrl + click this: http://localhost:5173/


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

