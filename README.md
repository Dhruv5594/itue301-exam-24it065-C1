# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301 – Advanced Web Development Frameworks (Open Book Practical Examination, Set B)  
**University / Institute:** CHARUSAT — CSPIT  
**Student:** 24IT065 (Batch C1) | **GitHub:** [Dhruv5594](https://github.com/Dhruv5594)

---

## 1. Project Introduction

**MediSlot** is a full-stack MERN clinic appointment booking platform that lets patients browse clinic doctors, check consultation fees (with an automatic 20% discount for video consultations), book time slots without double-booking conflicts, filter and cancel their bookings, and lets doctors manage availability and advance patient consultation statuses (`booked → checked-in → in-consultation → completed`).

---

## 2. Technologies Used

- **Frontend:** React 18, Vite 6, React Router DOM 6, Context API (`useState` + `createContext`), `React.lazy()` & `Suspense`, Fetch API
- **Backend:** Node.js, Express.js, Mongoose, `bcryptjs`, `jsonwebtoken` (JWT), `dotenv`, `cors`, `node-cache`, Node.js `EventEmitter`
- **Database:** MongoDB

---

## 3. Folder Structure

```text
itue301-exam-24it065-c1/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── utils/
│   │   └── cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
├── 24IT065_SetB_Report.pdf
└── README.md
```

---

## 4. MongoDB Setup

1. Start a local MongoDB Community Server on `127.0.0.1:27017` (or create a free cluster on MongoDB Atlas and copy its connection string into `backend/.env` as `MONGO_URI`).
2. Seed the initial 3 doctors (`Dr. Amit Shah`, `Dr. Neha Patel`, `Dr. Rahul Mehta`) plus demo patient/doctor accounts:
   ```bash
   cd backend
   npm run seed
   ```
   **Seeded Demo Accounts:**
   - **Patient:** `patient@medislot.com` / `Patient@123`
   - **Doctor:** `doctor@medislot.com` / `Doctor@123`

---

## 5. Backend Installation and Execution

```bash
cd backend
cp .env.example .env   # Update JWT_SECRET and MONGO_URI if needed
npm install
npm run seed
node server.js         # Also supports: npm start
```

Backend runs on `http://localhost:5000`.

---

## 6. Frontend Installation and Execution

```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:5000
npm install
npm run dev            # Development server on http://localhost:5173
npm run build          # Production build into frontend/dist
```

---

## 7. Environment Variables

**`backend/.env.example`**

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Express server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/medislot` |
| `JWT_SECRET` | Secret key for signing 1h JWTs | `replace_with_a_long_random_secret` |

**`frontend/.env.example`**

| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_URL` | Base URL of Express API | `http://localhost:5000` |

---

## 8. API Endpoint Table

| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register user (always forced to `patient` role) | `201, 400, 409` |
| `POST` | `/api/v1/auth/login` | Public | Verify bcrypt password and issue 1h JWT | `200, 400, 401` |
| `GET` | `/api/v1/doctors` | Public | List doctors (cached in `node-cache`, key `doctors:all`) | `200` |
| `PATCH` | `/api/v1/doctors/:id` | Doctor / Admin | Update doctor availability/fee & invalidate cache | `200, 400, 401, 403, 404` |
| `POST` | `/api/v1/appointments` | Authenticated | Book appointment, compute fee, emit `appointment-booked` | `201, 400, 401, 404, 409` |
| `GET` | `/api/v1/appointments/my` | Authenticated | Get logged-in patient's appointments (newest first) | `200, 401` |
| `GET` | `/api/v1/appointments` | Doctor / Admin | List all clinic appointments for DoctorPanel | `200, 401, 403` |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner Patient | Cancel own `booked` appointment | `200, 400, 401, 403, 404` |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor / Admin | Advance status (`booked → checked-in → in-consultation → completed`) | `200, 400, 401, 403, 404` |

---

## 9. Richardson Maturity Model Level

**Level:** **Level 2 (HTTP Verbs + Status Codes)**  
This API uses distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) combined with standard HTTP methods (`GET`, `POST`, `PATCH`) and semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It stops at Level 2 rather than Level 3 because responses return clean JSON payloads without HATEOAS hypermedia action links.

---

## 10. Lazy-Loading Bundle Comparison

Actual production build outputs measured with `npm run build` (`vite build`, Vite v6.4.6):

| Build Mode | Main JS Bundle | Main Gzip | Separate `DoctorPanel` Chunk | `DoctorPanel` Gzip |
| :--- | :--- | :--- | :--- | :--- |
| **Before Lazy Loading** (eager import) | `index-BVITqSLo.js` — `185.37 kB` | `59.04 kB` | None (bundled in main) | `—` |
| **After Lazy Loading** (`React.lazy` + `Suspense`) | `index-BDSQO3xd.js` — `181.97 kB` | `58.74 kB` | `DoctorPanel-QNG2OvKx.js` — `4.81 kB` | `1.68 kB` |

### How to Verify Lazy Loading in Chrome DevTools (Slow 3G)

1. Run `npm run build` and `npm run preview` (or `npm run dev`), then open `http://localhost:4173` in Chrome.
2. Open **DevTools (`F12`) → Network tab**, check **Disable cache**, filter by **JS**, and set throttling to **Slow 3G**.
3. Load `/` and log in as a patient (`/book`): observe that only the main bundle (`index-*.js`) loads and `DoctorPanel-*.js` is **not** requested.
4. Log in as a doctor (`doctor@medislot.com`) and navigate to `/doctor`: observe the brief `Loading doctor tools...` Suspense fallback while `DoctorPanel-*.js` downloads on demand as a separate network request.

---

## 11. Node-Cache MISS / HIT Timing Table

`GET /api/v1/doctors` uses `node-cache` (`stdTTL: 60`, key `doctors:all`) returning `X-Cache: MISS` on MongoDB queries and `X-Cache: HIT` on cached reads; `PATCH /api/v1/doctors/:id` deletes `doctors:all`.

> **Environment Note:** Local MongoDB (`127.0.0.1:27017`) was not running during automated setup (`ECONNREFUSED`), so live MongoDB round-trip timings could not be measured in this session. After connecting MongoDB, run the test script in Section 14 to fill in the observed values below:

| Request | `X-Cache` Header | Response Time (ms) |
| :--- | :--- | :--- |
| MISS 1 | `MISS` | *Run against live MongoDB* |
| MISS 2 (after `PATCH`) | `MISS` | *Run against live MongoDB* |
| MISS 3 (after `PATCH`) | `MISS` | *Run against live MongoDB* |
| **Average MISS** | — | *Calculated average* |
| HIT 1 | `HIT` | *Run against live MongoDB* |
| HIT 2 | `HIT` | *Run against live MongoDB* |
| HIT 3 | `HIT` | *Run against live MongoDB* |
| **Average HIT** | — | *Calculated average* |

**Performance Explanation:** Cache HITs are substantially faster than cache MISSes because `node-cache` returns the already-serialized doctor list directly from Node.js in-memory RAM instead of waiting on a MongoDB TCP round-trip, query execution, and BSON-to-JS document conversion.

---

## 12. EventEmitter Asynchronous Execution

- `backend/events/appointmentEvents.js` exports a single shared instance of `AppointmentEvents extends EventEmitter`.
- `backend/listeners/reminderListener.js` registers one `appointment-booked` listener at server startup (`server.js`).
- When `POST /api/v1/appointments` saves a booking, it emits `appointment-booked` and immediately returns `HTTP 201`. The listener logs `[REMINDER] start`, waits 2 seconds (`setTimeout(..., 2000)`), and logs `[REMINDER] done` inside a `try/catch` block.

Observed console output from our middleware/EventEmitter verification run:

```text
[REMINDER] start 2026-12-08T08:51:36.396Z | appointmentNo=MS_TEST_001 doctor="Dr. Amit Shah" date=2026-12-09 timeSlot=09:00
[POST] [/validate-appt] [201] [0.83 ms]
[REMINDER] done 2026-12-08T08:51:38.411Z | SMS reminder sent for MS_TEST_001 (Dr. Amit Shah, 2026-12-09 09:00)
```

Notice that `requestLogger` recorded `[POST] ... [201] [0.83 ms]` **2.015 seconds before** `[REMINDER] done` completed.

---

## 13. Scaling Analysis (3 Backend Instances Behind a Load Balancer)

When running 3 MediSlot Express instances behind a load balancer, a stateless backend must not rely on per-process memory: `node-cache` becomes inconsistent because `PATCH /api/v1/doctors/:id` on Instance A only deletes `doctors:all` in Instance A's RAM while Instances B and C continue serving stale data, and the in-process `EventEmitter` only notifies listeners inside the emitting instance. Furthermore, two simultaneous booking requests routed to different instances can both pass the application-level `findOne` slot check and double-book the same doctor slot (race condition). To keep the API stateless and consistent, replace `node-cache` with a shared **Redis cache**, replace `EventEmitter` with **Redis Pub/Sub or a durable message queue** (e.g., BullMQ/RabbitMQ), and enforce slot uniqueness at the database layer using a **MongoDB atomic booking strategy** (unique partial compound index on `{ doctorId, date, timeSlot }` for non-cancelled statuses or MongoDB multi-document transactions).

---

## 14. Testing & Verification Instructions

Once MongoDB is running (`mongod` on `127.0.0.1:27017` or Atlas URI in `backend/.env`):

```powershell
# 1. Seed doctors & demo users
cd backend
npm run seed

# 2. Start backend
node server.js

# 3. Measure X-Cache MISS and HIT headers & times in PowerShell
Measure-Command { (Invoke-WebRequest http://localhost:5000/api/v1/doctors).Headers['X-Cache'] }
```
