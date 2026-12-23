# CampusEvent — College Event & Registration Management System

A full-stack MERN platform featuring a **Lavender & White** UI where college administrators and authorized organizers manage campus events and students discover and register for upcoming events.

Built for seamless deployment on **MongoDB Atlas** (database), **Render** (backend API), and **Vercel** (frontend).

---

## Features (All 27 Assignment Requirements Covered)

1. **Authentication & Roles**
   - Student registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) for all roles.
   - Secure password hashing with `bcryptjs`.
   - Stateless JWT authentication (`Authorization: Bearer <token>`).
   - Strict roles: `student`, `organizer`, `admin`. Public registration always assigns `student` to prevent privilege escalation.

2. **Event Management**
   - Create events with title, description, category, tags, level, venue, date, end time label, registration deadline, maximum capacity, and learning hours.
   - Update, cancel (`PATCH /api/events/:id/cancel`), or delete events.
   - Display upcoming and past events (`?timing=upcoming|past|all`).
   - Search & filter by title/keyword, category, date (`YYYY-MM-DD`), and open status.
   - Restricted to authorized users (`admin` or `organizer`).

3. **Event Registration**
   - Students can register for upcoming events (`POST /api/events/:id/register`).
   - Prevents duplicate active registrations (application check **plus** MongoDB partial unique index `{ event: 1, student: 1 }` for `status: 'confirmed'`).
   - Rejects registrations after the deadline, when cancelled, after the event date, or when full.
   - Atomic seat reservation via `$expr: { $lt: ['$registeredCount', '$maxCapacity'] }` prevents overbooking under concurrent requests.
   - Students can cancel their own upcoming registrations (`DELETE /api/registrations/:id`).

4. **Organizer Dashboard & Authorization**
   - **Organizers can manage only events they are authorized to manage** (either created by them or explicitly assigned by an admin via `authorizedOrganizers`).
   - Retrieve registered students (`GET /api/events/:id/registrations`).
   - Track total registrations, available seats, fill percentage, and registration status (`open`, `full`, `deadline_passed`, `completed`, `cancelled`).
   - Search registered students by name, email, or student ID, toggle check-in status, and export CSV.

5. **Security & Data Validation**
   - Students can view only their own registrations (`GET /api/registrations/my`).
   - Validates event dates (`registrationDeadline <= date`, future dates on creation) and capacity (`>= 1`, cannot reduce below current `registeredCount`).
   - Meaningful HTTP errors for invalid ObjectIds (`400`), unauthorized access (`403`), duplicates (`409`), full events (`409`), deadlines (`400`), and validation errors (`400`).
   - Helmet headers, CORS configured for Vercel domains, and API rate limiting.

---

## Project Structure

```text
Campus Event/
├── package.json                 # Root helper scripts
├── render.yaml                  # Render Blueprint for backend deployment
├── postman_collection.json      # Ready-to-import Postman API test collection
├── .env                         # Root local env file
├── .env.example                 # Root env template
├── .gitignore
├── backend/
│   ├── package.json
│   ├── package-lock.json
│   ├── .env                     # Backend runtime env file
│   ├── .env.example             # Backend env template
│   ├── server.js
│   ├── src/
│   │   ├── app.js
│   │   ├── config/db.js
│   │   ├── models/              # User, Event, Registration
│   │   ├── middleware/          # auth, validate, errorHandler
│   │   ├── controllers/         # auth, event, registration, organizer, admin, notification
│   │   ├── routes/
│   │   ├── utils/
│   │   └── scripts/seed.js
│   └── tests/eventHelpers.test.js
└── frontend/
    ├── package.json
    ├── package-lock.json
    ├── vercel.json              # Vercel SPA rewrites & security headers
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── .env                     # Frontend local env file
    ├── .env.example             # Frontend env template
    └── src/
        ├── api/client.js
        ├── context/             # AuthContext, ToastContext
        ├── components/          # Layout, EventCard, EventModal, StatCard, StatusBadge, ConfirmDialog
        └── pages/               # Login, Register, StudentDashboard, BrowseEvents, EventDetails,
                                 # MyRegistrations, OrganizerDashboard, EventAttendees, AdminDashboard,
                                 # Notifications, Profile
```

---

## Local Setup

1. **Configure Environment Variables**
   - Edit `backend/.env` and set `MONGO_URI` to your **MongoDB Atlas** URI (or local MongoDB: `mongodb://127.0.0.1:27017/campus_events`).
   - Set a strong `JWT_SECRET` in `backend/.env`.
   - `frontend/.env` already points to `http://localhost:5000/api`.

2. **Install Dependencies** (already installed if run here, otherwise):
   ```bash
   npm run install:all
   ```

3. **Seed Demo Accounts & Sample Events**
   ```bash
   npm run seed
   ```
   Seeded demo accounts:
   | Role | Email | Password |
   | --- | --- | --- |
   | Admin | `admin@campus.edu` | `Admin@123` |
   | Organizer (Tech/AI/Hackathon) | `organizer@campus.edu` | `Organizer@123` |
   | Organizer (Cultural/Seminar) | `cultural@campus.edu` | `Organizer@123` |
   | Student | `student@campus.edu` | `Student@123` |
   | Student | `priya@campus.edu` | `Student@123` |

4. **Run Backend & Frontend**
   ```bash
   # Terminal 1
   npm run dev:backend

   # Terminal 2
   npm run dev:frontend
   ```
   Open `http://localhost:5173`.

5. **Run Backend Unit Tests**
   ```bash
   npm run test:backend
   ```

---

## Core API Endpoints

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check for Render |
| `POST` | `/api/auth/register` | Public | Student registration |
| `POST` | `/api/auth/login` | Public | Login & receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Current user profile |
| `PUT` | `/api/auth/me` | Authenticated | Update profile |
| `POST` | `/api/events` | Admin / Organizer | Create an event |
| `GET` | `/api/events` | Public / Auth | List & search events (`search`, `title`, `category`, `date`, `timing`, `status`) |
| `GET` | `/api/events/:id` | Public / Auth | Event details & seat status |
| `PUT` | `/api/events/:id` | Admin / Authorized Organizer | Update an event |
| `PATCH` | `/api/events/:id/cancel` | Admin / Authorized Organizer | Cancel an event |
| `DELETE` | `/api/events/:id` | Admin / Authorized Organizer | Delete an event |
| `PATCH` | `/api/events/:id/organizers` | Admin | Assign/revoke authorized organizers |
| `POST` | `/api/events/:id/register` | Student | Register for an upcoming event |
| `GET` | `/api/registrations/my` | Student | View own registrations |
| `GET` | `/api/events/:id/registrations` | Admin / Authorized Organizer | View & search attendees (`?search=`) |
| `PATCH` | `/api/events/:id/registrations/:regId/checkin` | Admin / Authorized Organizer | Toggle attendee check-in |
| `DELETE` | `/api/registrations/:id` | Student Owner / Admin | Cancel a registration |
| `GET` | `/api/organizer/events` | Organizer / Admin | List authorized managed events |
| `GET` | `/api/organizer/dashboard` | Organizer / Admin | Aggregated metrics for authorized events |
| `GET` | `/api/admin/dashboard` | Admin | Platform-wide statistics |
| `GET` | `/api/admin/users` | Admin | List/search all users |
| `PATCH` | `/api/admin/users/:id/role` | Admin | Update user role |
| `GET` | `/api/notifications` | Authenticated | Dynamic event & registration notifications |

Import `postman_collection.json` into Postman to test every route.

---

## Deployment Guide

### 1. MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with Read/Write permissions.
3. Under **Network Access**, allow access from `0.0.0.0/0` (required so Render's dynamic IPs can connect).
4. Copy the connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/campus_events?retryWrites=true&w=majority`).

### 2. Render (Backend API)
1. Push this repository to GitHub.
2. In Render, click **New + → Web Service** (or **Blueprint** using the included `render.yaml`).
3. Set **Root Directory** to `backend`, **Build Command** to `npm install`, **Start Command** to `npm start`, and **Health Check Path** to `/api/health`.
4. Add environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random secret>`
   - `JWT_EXPIRES_IN=7d`
   - `BCRYPT_SALT_ROUNDS=10`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `ALLOW_VERCEL_PREVIEWS=true`
5. Once deployed, note your backend URL (e.g. `https://campus-event-backend.onrender.com`). Run `npm run seed` locally once pointing `MONGO_URI` at Atlas if you want demo data.

### 3. Vercel (Frontend)
1. In Vercel, click **Add New → Project** and import your GitHub repository.
2. Set **Root Directory** to `frontend` (Vercel auto-detects Vite and reads `frontend/vercel.json` for SPA routing).
3. Add environment variable:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com/api`
4. Click **Deploy**.
5. Copy the resulting Vercel URL and update `CLIENT_URL` on Render if needed.
