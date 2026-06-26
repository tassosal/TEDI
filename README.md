# EventHub - τεχνικό README

Αυτό είναι ένα λίγο πιο τεχνικό readme για όλη την εφαρμογή. Δεν μπαίνει σε άπειρη λεπτομέρεια,
απλώς εξηγεί πως τρέχει το project και τι περίπου κάνει κάθε κομμάτι.

Η εφαρμογή είναι web app για events και κρατήσεις εισιτηρίων. Έχει:

- React + Vite front end
- Spring Boot REST API backend
- H2 local database
- JWT login/security
- admin approval
- event management
- bookings
- messages
- BMF recommendations για το bonus

## Δομή project

Οι δύο βασικοί φάκελοι είναι:

eventhub-api
eventhub-frontend

Το `eventhub-api` είναι το backend. Εκεί υπάρχουν controllers, services, repositories,
models, DTOs και security config.

Το `eventhub-frontend` είναι το React app. Εκεί υπάρχουν οι σελίδες, το routing, το axios
client και τα CSS.

Η γενική ροή είναι:

React page -> Axios request -> Spring Boot controller -> Service -> Repository -> H2 DB

Το front end δεν μιλάει απευθείας με τη βάση. Αυτό είναι βασικό, γιατί οι έλεγχοι ασφαλείας
και τα business rules γίνονται στο backend.

## Backend

Το backend είναι Spring Boot REST API. Το Spring Boot μας δίνει έτοιμο web server,
routing, security, validation και σύνδεση με database.

Στον κώδικα έχουμε controllers, services, repositories, models, DTOs και config.
Παράδειγμα:

EventController -> EventService -> EventRepository -> Event table

Το service layer είναι το πιο σημαντικό, γιατί εκεί ελέγχουμε permissions, ownership,
capacity, deletes κλπ.

## Database

Η βάση είναι H2 local database. Δηλαδή δεν έχουμε ξεχωριστό MySQL/PostgreSQL server.
Η βάση ανοίγει μαζί με το backend και γράφει σε local αρχεία.

Στο `application.properties` υπάρχει:

spring.datasource.url=jdbc:h2:file:./data/eventhub

Η βάση κρατάει users, events, ticket types, bookings, messages και event visits.
Για πραγματικό public deployment, πιο σωστό θα ήταν να βάλουμε PostgreSQL ή MySQL.

## Login και JWT

Το login γίνεται με JWT.

Ο χρήστης στέλνει username/password στο backend. Αν είναι σωστά και ο λογαριασμός είναι
approved, το backend επιστρέφει JWT token. Το front end το κρατάει στο `localStorage`.

Μετά, σε protected requests, το Axios στέλνει:

Authorization: Bearer <token>

Το Spring Boot έχει JWT filter. Αν το token είναι valid, φορτώνει τον χρήστη και τον βάζει
στο SecurityContext. Αν δεν είναι valid, ο χρήστης θεωρείται guest/not logged in και το
backend γυρνάει 401 ή 403 ανάλογα με την περίπτωση.

## Roles

Έχουμε:

- guest: βλέπει μόνο published events
- attendee: κάνει bookings και στέλνει messages μετά από booking
- organizer: φτιάχνει και διαχειρίζεται τα δικά του events
- admin: εγκρίνει users, κάνει exports, βλέπει όλα, τρέχει BMF evaluation

Οι guests πλέον δεν μπορούν να δουν draft/cancelled events ούτε με manual URL. Αυτό ελέγχεται
στο backend, όχι μόνο στο UI.

## Front end

Το front end είναι React με Vite. Το `App.jsx` έχει το routing και το navbar.
Οι σελίδες είναι στο `src/pages`: login/register, events, event details, my events,
messages, admin dashboard κλπ.

Για routing χρησιμοποιούμε React Router. Για HTTP requests χρησιμοποιούμε Axios.
Το κοινό axios client είναι στο:

eventhub-frontend/src/api/axios.js

Εκεί μπαίνει αυτόματα το JWT token στα requests. Υπάρχει και session helper στο:

eventhub-frontend/src/auth/session.js

Αυτό καθαρίζει ληγμένα/άκυρα tokens, ώστε να μη δείχνει το header ότι είσαι logged in ενώ
το backend σε βλέπει σαν guest.

Το styling είναι custom CSS, κυρίως σε `App.css` και `index.css`. Στο event details έχουμε
και OpenStreetMap iframe για την τοποθεσία του event.

## Events και bookings

Ο organizer/admin δημιουργεί event με τίτλο, κατηγορία, χώρο, ημερομηνίες, capacity,
ticket types, περιγραφή και media. Τα events ξεκινάνε ως `DRAFT` και μετά γίνονται
`PUBLISHED` ή `CANCELLED`.

Στα tickets ελέγχουμε ότι το άθροισμα των quantities δεν ξεπερνάει το capacity. Στο booking
ελέγχουμε published event, σωστό ticket type και available tickets. Αν κάποιος ζητήσει από
DevTools 1000 εισιτήρια ενώ υπάρχουν 10, κόβεται από το backend.

## Messages

Τα messages είναι δεμένα με bookings/events. Δεν είναι γενικό chat.

Ο attendee μπορεί να στείλει message στον organizer μόνο αφού έχει booking για το event.
Ο organizer απαντάει από inbox/reply. Για admin βάλαμε επίσης περιορισμό ώστε να μην μπορεί
να στέλνει random messages, μόνο να απαντάει σε σχετικό incoming message για event.

Υπάρχουν inbox, sent, unread count, mark as read και delete από mailbox.

## Admin

Ο admin έχει dashboard για users approval/reject, exports JSON/XML και BMF evaluation.
Το XML export ακολουθεί περίπου τη δομή της εκφώνησης με Events, TicketTypes, Bookings,
Organizer, Status, Media κλπ.

## SSL / TLS

Έχουμε local HTTPS profile με self-signed certificate μέσα στο:

eventhub-api/src/main/resources/tls/

Backend HTTPS: `./mvnw spring-boot:run -Dspring-boot.run.profiles=https`

Frontend HTTPS: `npm run dev:https`

Επειδή το certificate είναι self-signed, ο browser μπορεί να βγάλει warning. Για public site
θα θέλαμε κανονικό certificate, πχ Let's Encrypt.

## BMF - Bonus

Το bonus είναι το recommendation system με Biased Matrix Factorization.

Βασικά αρχεία: `RecommendationService.java`, `RecommendationController.java`, `Events.jsx`,
`EventDetails.jsx`, `AdminDashboard.jsx`.

BMF σημαίνει Biased Matrix Factorization. Η ιδέα είναι να προβλέψουμε ποια events μπορεί
να αρέσουν σε έναν user, με βάση προηγούμενες αλληλεπιδράσεις.

Επειδή δεν έχουμε ratings με αστέρια, φτιάχνουμε implicit ratings:

event visit -> rating 2.0
confirmed booking -> rating 5.0

Άρα ένα booking μετράει πιο πολύ από ένα απλό visit.

Το μοντέλο μαθαίνει user factors και event factors. Επίσης έχει biases:

score = globalAverage + userBias + eventBias + dot(userFactors, eventFactors)

Το `globalAverage` είναι ο γενικός μέσος όρος των interaction scores. Το `userBias`
πιάνει αν ένας user γενικά έχει πιο πολλά/δυνατά interactions, ενώ το `eventBias`
πιάνει αν ένα event είναι γενικά πιο δυνατό ή πιο δημοφιλές. Το dot product είναι το
κομμάτι που κοιτάει αν ταιριάζουν τα κρυφά χαρακτηριστικά του user με αυτά του event.

Το training γίνεται μέσα στο `train()`. Δεν χρησιμοποιούμε έτοιμη ML library, το κάνουμε
χειροκίνητα με gradient descent. Για κάθε interaction βγάζουμε πρώτα prediction, μετά
υπολογίζουμε error:

error = realRating - predictedRating

Μετά αλλάζουμε λίγο τα user/event biases και τα user/event factors, ώστε στο επόμενο
πέρασμα το prediction να είναι πιο κοντά στο πραγματικό score. Το learning rate λέει
πόσο μεγάλο βήμα κάνουμε κάθε φορά, ενώ το regularization βοηθάει να μην ξεφύγουν πολύ
οι τιμές και κάνει λίγο πιο stable το μοντέλο.

Στον κώδικα έχουμε `FACTORS = 8`, `ITERATIONS = 60`, `LEARNING_RATE = 0.015`,
`REGULARIZATION = 0.035`.

Όταν ο user ανοίγει event details, το front end στέλνει `POST /api/recommendations/visits`.
Στη σελίδα Events ζητάμε `GET /api/recommendations/{userId}?limit=5`.

Για να μη συστήνουμε πράγματα που ο user ήδη ξέρει, αφαιρούμε events στα οποία έχει ήδη
interaction. Μετά κρατάμε μόνο published events, βγάζουμε score για το καθένα και τα
ταξινομούμε από το μεγαλύτερο προς το μικρότερο.

Αν ο user δεν έχει ιστορικό, κάνουμε fallback σε popular events, με βάση visits και bookings.
Αυτό είναι το cold start case. Εκεί το μοντέλο δεν έχει ακόμα αρκετή πληροφορία για τον
συγκεκριμένο user, οπότε καλύτερα να δείξουμε events που γενικά φαίνονται δημοφιλή.

Ο admin μπορεί να πατήσει `Evaluate BMF` και να δει Precision@K, Recall@K, MAP@K,
RMSE, train/holdout interactions και users evaluated.

## Πως τρέχει

Backend:

```bash
cd eventhub-api
./mvnw spring-boot:run
```

Backend URL:

http://localhost:8080

Swagger:

http://localhost:8080/swagger-ui/index.html

Frontend:
```bash
cd eventhub-frontend
npm install
npm run dev
```

Frontend URL:

http://localhost:5173

## Demo accounts

admin / admin123
demo-organizer / 123456
city-events / 123456
demo-attendee / 123456
maria21 / 123456
pending-organizer / 123456

## Tests / build

Backend tests: `cd eventhub-api` και `./mvnw test`
Frontend build: `cd eventhub-frontend` και `npm run build`

## Σχόλιο

Το PDF το φτιάξαμε με HTML και το κάναμε export σε PDF:
libreoffice --headless --convert-to pdf --outdir . sxediastikes-epiloges-report.html
cp sxediastikes-epiloges-report.pdf Σχεδιαστικές-Επιλογές-EventHub.pdf