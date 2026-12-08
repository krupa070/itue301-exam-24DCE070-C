# MediSlot Clinic Appointment Booking System (Frontend)

React + Vite frontend for the MediSlot Clinic Appointment Booking System.

## Setup Instructions (Frontend)

1. **Navigate to `frontend/` and install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Update `VITE_API_URL` if your backend runs on a different host/port:
   ```env
   VITE_API_URL=http://localhost:5000
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Build for production**
   ```bash
   npm run build
   ```

---

## Environment Configuration

- `.env.example` defines `VITE_API_URL=http://localhost:5000`.
- `src/services/api.js` reads `import.meta.env.VITE_API_URL` as the base URL for all API requests and attaches `Authorization: Bearer <token>` from `AuthContext` for protected endpoints.

---

## API Integration

All API calls are centralized in `src/services/api.js`:

| Feature | Method & Endpoint | Auth Required |
| --- | --- | --- |
| User Login | `POST /api/v1/auth/login` | No |
| Fetch Doctors | `GET /api/v1/doctors` | Yes (`Bearer <token>`) |
| Book Appointment | `POST /api/v1/appointments` | Yes (`Bearer <token>`) |
| My Appointments | `GET /api/v1/appointments/my` | Yes (`Bearer <token>`) |
| Cancel Appointment | `PATCH /api/v1/appointments/:id/cancel` | Yes (`Bearer <token>`) |

- **401 Handling:** If any protected request returns `401`, `logout()` is called and the user is redirected to `/`.
- **Client-Side Filtering:** `MyAppointmentsPage` filters the already-fetched `appointments` array by `status` (`All`, `booked`, `checked-in`, `in-consultation`, `completed`, `cancelled`) and `visitType` (`All`, `in-person`, `video`) without extra API calls.
- **Cancellation:** `onCancel(appointmentNo)` resolves the appointment's MongoDB `_id`, calls `PATCH /api/v1/appointments/:id/cancel`, and updates that item in local state from the server response.
- **Booking & Fee Calculation:** `BookAppointmentPage` calculates `Payable fee: ₹{fee}` live during render (`consultationFee` for `in-person`, `Math.round(consultationFee * 0.8)` for `video`) while the backend remains authoritative for the final fee.

---

## Performance Evidence (DoctorPanel Lazy Loading)

`DoctorPanel` is code-split using `React.lazy(() => import('./pages/DoctorPanel'))` and wrapped in `<Suspense fallback={<div className="card">Loading doctor tools…</div>}>` in `src/App.jsx`.

| Version | Main JS bundle size |
| --- | --- |
| Before lazy loading | `181.85 kB` (gzip: `58.01 kB`) |
| After lazy loading | `180.94 kB` (gzip: `58.36 kB`) + separate `DoctorPanel-CNlgB3UP.js` (`3.95 kB`, gzip: `1.34 kB`) |

### How to Measure & Capture Evidence Locally

#### 1. Measure Before vs. After Bundle Sizes & Capture Terminal Build Output
1. Temporarily replace `const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));` in `src/App.jsx` with a static import `import DoctorPanel from './pages/DoctorPanel';` (and remove `<Suspense>`).
2. Run `npm run build` and record the `dist/assets/index-*.js` size under **Before lazy loading** in the table above.
3. Restore the `React.lazy()` and `<Suspense>` implementation in `src/App.jsx`.
4. Run `npm run build` again. Verify that Vite outputs a separate chunk for `DoctorPanel` (e.g., `dist/assets/DoctorPanel-*.js`) alongside `dist/assets/index-*.js`, record the new main JS bundle size under **After lazy loading**, and take a screenshot of the terminal output.

#### 2. Capture Browser DevTools Network Tab (Slow 3G)
1. Start the production preview server (`npm run preview`) or dev server (`npm run dev`).
2. Open the app in Chrome/Edge and press `F12` to open **DevTools** → **Network** tab.
3. Set throttling from **No throttling** to **Slow 3G** and filter by **JS**.
4. Log in as a doctor (or click **Demo Doctor Login** on `/`)—or first load `/` and `/book` as a patient and observe that `DoctorPanel` JS chunk is **not** downloaded.
5. Navigate to `/doctor` and observe the `Loading doctor tools…` fallback briefly while the `DoctorPanel-*.js` chunk is fetched on demand in the Network tab.
6. Take a screenshot of the DevTools Network tab showing the `DoctorPanel` chunk request triggered upon navigating to `/doctor`.

---

## Backend Setup & Documentation (Tasks 3 & 4)

### Backend Installation & Startup

1. **Navigate to `backend/` and install dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment variables**
   Copy `backend/.env.example` to `backend/.env`:
   ```bash
   cp .env.example .env
   ```
   Variables in `backend/.env`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=medislot_dev_secret_change_in_production
   CLIENT_ORIGIN=http://localhost:5173
   ```

3. **Seed MongoDB (Doctors + Doctor Account)**
   Ensure MongoDB is running locally (or provide an Atlas `MONGO_URI`), then run:
   ```bash
   npm run seed
   ```
   This seeds 4 doctors (including one with `isAvailable: false`) and a doctor login account (`doctor@medislot.com` / `Doctor@123`) without creating duplicates on re-runs.

4. **Start the backend server**
   ```bash
   npm start
   ```

---

### Backend API Endpoints (8 Endpoints)

| # | Method & Path | Role | Example Request Body |
| --- | --- | --- | --- |
| 1 | `POST /api/v1/auth/register` | Public (forces `patient`) | `{ "name": "Rohan", "email": "rohan@example.com", "password": "Password123", "phone": "9876543210" }` |
| 2 | `POST /api/v1/auth/login` | Public | `{ "email": "rohan@example.com", "password": "Password123" }` |
| 3 | `GET /api/v1/doctors` | Public | _None_ |
| 4 | `PATCH /api/v1/doctors/:id` | `doctor` | _None_ (toggles `isAvailable`) |
| 5 | `POST /api/v1/appointments` | `patient` | `{ "doctorId": "<doctorId>", "date": "2026-12-20", "timeSlot": "10:00", "visitType": "video" }` |
| 6 | `GET /api/v1/appointments/my` | `patient` | _None_ |
| 7 | `PATCH /api/v1/appointments/:id/cancel` | `patient` (owner only) | _None_ |
| 8 | `PATCH /api/v1/appointments/:id/status` | `doctor` | `{ "status": "checked-in" }` |

### JWT Authentication Instructions
- Call `POST /api/v1/auth/login` to receive `{ success: true, token, user }` (token expires in `1h`).
- For protected routes, include the header:
  ```
  Authorization: Bearer <token>
  ```

### Richardson Maturity Model (RMM) Level
- **Level 2 (HTTP Verbs & Status Codes):** The API uses resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`), appropriate HTTP methods (`GET`, `POST`, `PATCH`), and semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without HATEOAS hypermedia links (Level 3).

### Demonstrated Database Error Example
Sending an invalid phone number (e.g., `"12345"` instead of 10 digits) to `POST /api/v1/auth/register` triggers a Mongoose `ValidationError`, which the global error handler maps to `400 Bad Request`:
```json
{
  "success": false,
  "message": "Phone number must be exactly 10 digits"
}
```
*(Duplicate emails return `409 Conflict`, and malformed MongoDB ObjectIds trigger a `CastError` returning `400 Bad Request`.)*

### Testing with Postman / Thunder Client
1. **Register & Login (Patient):** `POST http://localhost:5000/api/v1/auth/register`, then `POST http://localhost:5000/api/v1/auth/login` and copy the `token`.
2. **List Doctors:** `GET http://localhost:5000/api/v1/doctors` and copy an available doctor's `_id` and an unavailable doctor's `_id`.
3. **Book Appointment (Video Fee & Conflict):**
   - `POST http://localhost:5000/api/v1/appointments` with `Authorization: Bearer <patient_token>` and `visitType: "video"` → returns `201` with `fee = Math.round(consultationFee * 0.8)`.
   - Repeat the same doctor/date/slot → returns `409 Conflict`.
   - Book with the unavailable doctor → returns `400 Bad Request`.
4. **Cancel & Re-book:**
   - `PATCH http://localhost:5000/api/v1/appointments/<id>/cancel` as another patient → returns `403 Forbidden`.
   - Cancel as the owner → returns `200`, and re-booking the same slot succeeds (`201`).
5. **Doctor Status Transitions:**
   - Log in with `doctor@medislot.com` / `Doctor@123` (`POST /api/v1/auth/login`).
   - Call `PATCH http://localhost:5000/api/v1/appointments/<id>/status` sequentially: `checked-in` → `in-consultation` → `completed` (`200`). Skipping or reversing a transition returns `400 Bad Request`.

---

## Caching, Event-Driven Processing & Scaling (Task 5)

### 1. In-Memory Caching (`node-cache`)
- **Configuration:** `backend/config/cache.js` exports a single shared `NodeCache` instance with `stdTTL: 60` (60 seconds).
- **Cache Key:** `doctors:all`
- **Read Path (`GET /api/v1/doctors`):**
  - **Cache HIT:** Returns cached doctors immediately with response header `X-Cache: HIT`.
  - **Cache MISS:** Queries MongoDB (`Doctor.find().sort({ name: 1 }).lean()`), stores the result under `doctors:all` for 60 seconds, and returns the response with `X-Cache: MISS`.
- **Invalidation (`PATCH /api/v1/doctors/:id`):** After toggling a doctor's `isAvailable` flag, the controller calls `cache.del('doctors:all')` so the next `GET /api/v1/doctors` request returns `X-Cache: MISS` with fresh data from MongoDB.

### 2. Cache Performance Evidence (Postman)

| Request # | Cache Status (`X-Cache`) | Response Time (ms) |
| --- | --- | --- |
| 1 | MISS | 76.22 |
| 2 | MISS | 43.03 |
| 3 | MISS | 36.08 |
| **MISS Average** | — | **51.78** |
| 4 | HIT | 1.33 |
| 5 | HIT | 1.08 |
| 6 | HIT | 0.79 |
| **HIT Average** | — | **1.07** |

**Interpretation:** Serving the doctor list from `node-cache` in memory eliminates the MongoDB Atlas query and network round-trip, reducing average response time from `51.78 ms` (MISS) to `1.07 ms` (HIT).

### 3. Event-Driven Background Processing (`EventEmitter`)
- `backend/events/appointmentEvents.js` defines `AppointmentEventEmitter extends EventEmitter` and exports a single shared instance.
- `backend/listeners/reminderListener.js` registers a listener for `appointment-booked` that simulates an SMS reminder with a 2-second delay, logs `[REMINDER] start` and `[REMINDER] done` with ISO timestamps, and wraps execution in `try/catch` so listener errors never crash the server.
- `backend/server.js` registers the listener **once** at startup via `require('./listeners/reminderListener')`.
- `backend/controllers/appointmentController.js` emits `appointment-booked` (`{ appointmentNo, doctorName, date, timeSlot }`) after saving the appointment and immediately returns `201 Created` without waiting for the 2-second reminder.

#### Console-Log Evidence
Actual backend output from `POST /api/v1/appointments` confirming `[POST] [/api/v1/appointments] [201]` is logged before `[REMINDER] done`:
```text
[REMINDER] start | 2026-12-08T09:34:18.546Z | Appointment #MS1796722458473215 with Dr. Ananya Sharma on 2026-12-25 at 10:00
[POST] [/api/v1/appointments] [201] [204 ms]
[REMINDER] done | 2026-12-08T09:34:20.558Z | SMS reminder sent for Appointment #MS1796722458473215
```

### 4. Scaling Analysis (Multi-Instance Deployment)
Running `node-cache` across three backend instances creates separate in-memory caches that drift out of sync; replacing it with a shared **Redis** cache and distributed invalidation ensures every instance serves consistent doctor availability. Similarly, `EventEmitter` events are process-local and lost if a process restarts, so background reminders should move to a message broker (**RabbitMQ**, **Redis Pub/Sub**, or **Kafka**) consumed by dedicated worker processes. For slot-clash checks, simultaneous requests hitting different instances can both pass `findOne()`, so concurrency safety requires database-enforced atomic reservations or a unique compound index on an active-slot reservation collection. Together, these changes keep the Express API instances completely stateless and safe for horizontal scaling behind a load balancer.

### 5. GitHub Publishing Commands
```bash
git init
git add .
git commit -m "Complete MediSlot Tasks 1-5"
git branch -M main
git remote add origin https://github.com/<your-username>/itue301-exam-<roll-number>-<batch>.git
git push -u origin main
```
