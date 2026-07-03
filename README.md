# Healthcare Appointment Manager

A full-stack healthcare appointment management system with three portals (Patient, Doctor, Admin) featuring AI-powered summaries, email notifications, Google Calendar integration, and medication reminders.

## System Design

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Frontend (Vite + React 19)                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────────────┐  │
│  │  Public  │  │ Patient  │  │  Doctor  │  │      Admin         │  │
│  │  Pages   │  │  Portal  │  │  Portal  │  │     Portal         │  │
│  └──────────┘  └──────────┘  └──────────┘  └────────────────────┘  │
│         │              │              │                │            │
│         └──────────────┴──────────────┴────────────────┘            │
│                            │  Axios + JWT                           │
│                            ▼                                        │
│                    ┌──────────────┐                                 │
│                    │  Auth Context│ (Token refresh interceptor)     │
│                    └──────────────┘                                 │
└───────────────────────────┬─────────────────────────────────────────┘
                            │  /api/* (proxied)
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     Backend (Express + TypeScript)                   │
│                                                                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────────────┐  │
│  │  Auth    │  │   JWT    │  │   Zod    │  │    Rate Limit      │  │
│  │Middleware│  │  Verify  │  │ Validate │  │    + CORS + Helmet │  │
│  └──────────┘  └──────────┘  └──────────┘  └────────────────────┘  │
│         │              │              │                │            │
│         └──────────────┴──────────────┴────────────────┘            │
│                            ▼                                        │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                     Route Controllers                        │    │
│  │  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌─────────┐  │    │
│  │  │Auth  │ │Appt  │ │Doctor│ │Patient│ │Admin │ │Prescript│  │    │
│  │  │Ctrl  │ │Ctrl  │ │Ctrl  │ │Ctrl   │ │Ctrl  │ │Ctrl     │  │    │
│  │  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘ └─────────┘  │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                            ▼                                        │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                      Services Layer                          │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────┐              │    │
│  │  │AI Service│  │  Email   │  │ Google Cal   │              │    │
│  │  │(OpenAI)  │  │(Nodemail)│  │ (OAuth+API)  │              │    │
│  │  └──────────┘  └──────────┘  └──────────────┘              │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                            ▼                                        │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                 Prisma ORM + PostgreSQL                       │    │
│  │   16 models: User, Patient, Doctor, Appointment,            │    │
│  │   Prescription, AISummary, Notification, MedicationReminder │    │
│  │   DoctorAvailability, DoctorLeave, Symptom, Report,         │    │
│  │   AuditLog, CalendarEvent, Specialization                   │    │
│  └─────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │                    Background Jobs (node-cron)                   │
  │  ┌──────────────────────────────┐  ┌──────────────────────────┐ │
  │  │ Appointment Reminder (24h)   │  │ Medication Reminder      │ │
  │  │ Checks upcoming appointments │  │ Checks med schedules     │ │
  │  │ Sends email + in-app notif   │  │ Sends email + in-app     │ │
  │  └──────────────────────────────┘  └──────────────────────────┘ │
  └─────────────────────────────────────────────────────────────────┘
```

### Database Schema (ERD)

```
┌─────────────────┐       ┌──────────────────┐       ┌───────────────────┐
│      User       │       │     Patient      │       │      Doctor       │
├─────────────────┤       ├──────────────────┤       ├───────────────────┤
│ id (PK)         │◄──────│ userId (PK,FK)   │  ┌───│ userId (PK,FK)    │
│ email (unique)  │       │ dateOfBirth      │  │   │ licenseNumber     │
│ password (hash) │       │ gender           │  │   │ qualification     │
│ name            │       │ bloodGroup       │  │   │ experience        │
│ role (enum)     │       │ city             │  │   │ consultationFee   │
│ phone           │       │ medicalHistory   │  │   │ rating            │
│ isVerified      │       └──────────────────┘  │   │ slotDuration      │
│ createdAt       │                              │   │ bio               │
└────────┬────────┘                              │   └────────┬──────────┘
         │                                       │            │
         │                                       │            │
         │◄──────────────────────────────────────┘            │
         │                                                    │
         │   ┌──────────────────┐     ┌───────────────────┐   │
         │   │  Appointment     │     │ DoctorLeave       │   │
         │   ├──────────────────┤     ├───────────────────┤   │
         │   │ id (PK)          │     │ id (PK)           │   │
         ├───│ patientId (FK)   │     │ doctorId (FK)─────┘   │
         │   │ doctorId (FK)────┘     │ startDate            │
         │   │ slotDate              │ endDate              │
         │   │ slotTime              │ reason               │
         │   │ status (enum)         │ status (enum)        │
         │   │ reason                │ approvedBy           │
         │   │ notes                 └──────────────────────┘
         │   │ cancellationReason
         │   │ rescheduledFrom       ┌──────────────────────┐
         │   └─────────┬────────────┘│ DoctorAvailability   │
         │             │             ├──────────────────────┤
         │             │             │ id (PK)              │
         │             │             │ doctorId (FK)────────┘
         │   ┌─────────▼────────┐   │ dayOfWeek (0-6)
         │   │    Symptom       │   │ startTime
         │   ├──────────────────┤   │ endTime
         │   │ id (PK)          │   │ isActive
         │   │ appointmentId(FK)│   └──────────────────────
         │   │ patientId (FK)   │
         │   │ doctorId (FK)    │   ┌──────────────────────┐
         │   │ description      │   │   Prescription       │
         │   │ severity         │   ├──────────────────────┤
         │   │ duration         │   │ id (PK)              │
         │   └──────────────────┘   │ appointmentId (FK)───┘
         │                          │ doctorId (FK)─────────┐
         │   ┌──────────────────┐   │ patientId (FK)────────┤
         │   │  AISummary       │   │ diagnosis             │
         │   ├──────────────────┤   │ notes                 │
         │   │ id (PK)          │   │ medicines (JSON)      │
         │   │ appointmentId(FK)│   └───────────────────────┘
         │   │ patientId (FK)   │
         │   │ summaryType      │   ┌──────────────────────┐
         │   │ content (JSON)   │   │ MedicationReminder   │
         │   │ generatedAt      │   ├──────────────────────┤
         │   └──────────────────┘   │ id (PK)              │
         │                          │ patientId (FK)───────┘
         │   ┌──────────────────┐   │ medicineName
         │   │  Notification    │   │ dosage
         │   ├──────────────────┤   │ frequency
         │   │ id (PK)          │   │ startDate
         │   │ userId (FK)──────┘   │ endDate
         │   │ type (enum)          └──────────────────────
         │   │ title
         │   │ message              ┌──────────────────────┐
         │   │ isRead               │    Report            │
         │   │ data (JSON)          ├──────────────────────┤
         │   │ createdAt            │ id (PK)              │
         │   └──────────────────────│ patientId (FK)───────┘
         │                          │ fileName
         │   ┌──────────────────┐   │ filePath
         │   │  AuditLog        │   │ fileType
         │   ├──────────────────┤   │ uploadedAt
         │   │ id (PK)          │   └──────────────────────
         │   │ userId (FK)──────┘
         │   │ action               ┌──────────────────────┐
         │   │ entity               │  CalendarEvent       │
         │   │ entityId             ├──────────────────────┤
         │   │ details (JSON)       │ id (PK)              │
         │   │ ipAddress            │ userId (FK)──────────┘
         │   │ createdAt            │ summary
         │   └──────────────────────│ description
         │                          │ startTime
         │   ┌──────────────────┐   │ endTime
         │   │  Specialization  │   │ googleEventId
         │   ├──────────────────┤   └──────────────────────
         │   │ id (PK)          │
         │   │ name (unique)    │
         └───│ description      │
             └──────────────────┘
```

### Authentication Flow

```
┌──────────┐         ┌──────────┐         ┌──────────┐
│  Client  │         │  Server  │         │Database  │
└────┬─────┘         └────┬─────┘         └────┬─────┘
     │                    │                    │
     │  POST /auth/login  │                    │
     │  {email,password}  │                    │
     ├───────────────────►│  Find user by email│
     │                    ├───────────────────►│
     │                    │◄───────────────────┤
     │                    │                    │
     │                    │  Compare bcrypt    │
     │                    │  ↓                 │
     │                    │  Generate JWT      │
     │                    │  accessToken (15m) │
     │                    │  refreshToken (7d) │
     │◄───────────────────┤                    │
     │ {accessToken,      │                    │
     │  refreshToken,     │                    │
     │  user}             │                    │
     │                    │                    │
     │  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─   │
     │                    │                    │
     │  GET /api/protected│                    │
     │  Authorization:    │                    │
     │  Bearer <token>    │                    │
     ├───────────────────►│  Verify JWT        │
     │                    │  ↓                 │
     │                    │  Check role        │
     │                    │  (authenticate +   │
     │                    │   authorize)       │
     │◄───────────────────┤                    │
     │  {data}            │                    │
     │                    │                    │
     │  ─ ─ ─ ─ ─ token expires ─ ─ ─ ─ ─ ─  │
     │                    │                    │
     │  GET /api/protected│                    │
     │  (expired token)   │                    │
     ├───────────────────►│  401 Unauthorized  │
     │◄───────────────────┤                    │
     │                    │                    │
     │  POST /auth/refresh│                    │
     │  {refreshToken}    │                    │
     ├───────────────────►│  Verify refresh    │
     │                    │  ↓                 │
     │                    │  Issue new pair    │
     │◄───────────────────┤                    │
     │  {newAccessToken,  │                    │
     │   newRefreshToken} │                    │
     │                    │                    │
     │  Retry original    │                    │
     │  request with new  │                    │
     │  accessToken       │                    │
     └────────────────────┴────────────────────┘
```

### Data Flow: Appointment Booking

```
Patient selects
  doctor + date       ───►  GET /appointments/slots?doctorId=X&date=Y
                                │
                                ├── Lookup DoctorAvailability for dayOfWeek
                                ├── Generate 30-min time slots
                                ├── Subtract already booked slots
                                └── Return available slots list

Patient selects time
  + submits symptoms  ───►  POST /appointments
                                │
                                ├── Zod validation (doctorId, slotDate, slotTime)
                                ├── Check double-booking (race condition guard)
                                ├── Create Appointment (status: CONFIRMED)
                                ├── Create Symptoms record
                                ├── Create Notification for patient
                                ├── Create Notification for doctor
                                ├── (Optional) Create Google Calendar event
                                └── (Optional) Send confirmation email
```

### Frontend Component Architecture

```
App.tsx
├── PublicLayout
│   ├── LandingPage
│   ├── LoginPage
│   ├── RegisterPage
│   └── FindDoctorsPage
│
├── DashboardLayout (Role-based sidebar + header)
│   ├── PatientPortal
│   │   ├── DashboardPage
│   │   ├── AppointmentsPage
│   │   ├── BookAppointmentPage (4-step wizard)
│   │   ├── FindDoctorsPage
│   │   ├── MedicalHistoryPage
│   │   ├── MedicationsPage
│   │   ├── AiSummariesPage
│   │   ├── NotificationsPage
│   │   └── ProfilePage
│   │
│   ├── DoctorPortal
│   │   ├── DashboardPage
│   │   ├── AppointmentsPage
│   │   ├── PatientsPage
│   │   ├── AvailabilityPage
│   │   ├── LeavesPage
│   │   ├── PrescriptionsPage
│   │   ├── AiSummariesPage
│   │   ├── NotificationsPage
│   │   └── ProfilePage
│   │
│   └── AdminPortal
│       ├── DashboardPage (Recharts charts)
│       ├── UsersPage
│       ├── ManageDoctorsPage
│       ├── ManageAppointmentsPage
│       ├── LeavesPage
│       ├── ReportsPage
│       ├── AuditLogsPage
│       ├── SpecializationsPage
│       └── NotificationsPage
│
Shared: Card, Button, Badge, Modal, Input (Tailwind + glassmorphism)
```

### Background Jobs Architecture

```
node-cron scheduler (runs every 15 minutes)
│
├── Appointment Reminder Job
│   ├── Query: appointments in 24h with status CONFIRMED
│   ├── Create in-app notification per appointment
│   └── Send email notification if SMTP configured
│
└── Medication Reminder Job
    ├── Query: active medication reminders due within window
    ├── Create in-app notification per reminder
    └── Send email notification if SMTP configured
```

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **JWT access + refresh tokens** | Short-lived access tokens (15m) reduce leak risk; refresh tokens (7d) enable seamless renewal without re-login |
| **Prisma ORM** | Type-safe database access, auto-generated migrations, relational queries with includes |
| **Zod validation** | Runtime schema validation at API boundary ensures malformed data never reaches controllers |
| **Role-based middleware** | `authenticate` + `authorize('PATIENT'\|'DOCTOR'\|'ADMIN')` enforces access control at route level |
| **TanStack Query** | Automatic caching, background refetching, stale-while-revalidate for all API data |
| **Framer Motion** | Page transitions, staggered list animations, modal enter/exit animations |
| **services layer** | AI, Email, Calendar are abstracted behind service classes with graceful fallbacks when API keys are missing |
| **slotDate + slotTime (separate)** | Storing date and time separately simplifies queries for "appointments on a given date" and "available slots" generation |

## Tech Stack

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, TanStack Query, Recharts
**Backend:** Node.js, Express, TypeScript, Prisma ORM, PostgreSQL
**Services:** OpenAI API, Nodemailer, Google Calendar API, Node Cron

## Features

### Patient Portal
- Register, login, profile management
- Search doctors by name/specialization
- Book, cancel, reschedule appointments
- Submit symptoms before appointments
- View AI-generated pre-visit & post-visit summaries
- Receive medication reminders (email + in-app)
- Upload and view medical reports
- View/download prescriptions
- Receive email & in-app notifications

### Doctor Portal
- Manage weekly availability schedule
- Apply for leave (admin approval required)
- View appointments with patient details
- Review AI symptom summaries before consultation
- Create prescriptions with medicine management
- Generate patient-friendly AI summaries
- View patient history

### Admin Portal
- Dashboard with statistics and charts
- Manage users, doctors, specializations
- View all appointments
- Approve/reject doctor leave requests
- Generate reports with visual charts
- View audit logs
- Manage specializations

### AI Features
- Pre-visit summary: urgency level, chief complaint, possible concerns, suggested questions
- Post-visit summary: easy explanation, medication schedule, diet/lifestyle tips, warning signs
- Graceful fallback if AI service is unavailable

### Background Jobs
- Appointment reminders (24 hours before)
- Medication reminders (based on frequency/timing)

## Project Structure

```
├── backend/
│   ├── prisma/          # Schema & seed
│   ├── src/
│   │   ├── config/      # App configuration
│   │   ├── controllers/ # Route handlers
│   │   ├── jobs/        # Cron jobs
│   │   ├── middlewares/  # Auth, validation, error handling
│   │   ├── routes/      # Express routes
│   │   ├── services/    # AI, Email, Calendar services
│   │   ├── utils/       # Prisma client, helpers
│   │   └── validators/  # Zod schemas
│   └── templates/       # Email templates
├── frontend/
│   └── src/
│       ├── components/  # UI & shared components
│       ├── contexts/    # Auth context
│       ├── layouts/     # Public & dashboard layouts
│       ├── lib/         # Utilities
│       ├── pages/       # All pages by role
│       └── services/    # API client
└── README.md
```

## Installation

### Prerequisites
- Node.js 18+
- PostgreSQL
- npm or yarn

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your database URL and API keys
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`.

## Environment Variables

See `backend/.env.example` for all required environment variables.

Key variables:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` / `JWT_REFRESH_SECRET` - JWT signing secrets
- `OPENAI_API_KEY` - OpenAI API key (optional, for AI features)
- `SMTP_USER` / `SMTP_PASS` - Email credentials (optional)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` - Google OAuth (optional)

## Demo Accounts

After seeding:
- **Patient:** patient@healthcare.com / password123
- **Doctor:** doctor@healthcare.com / password123
- **Admin:** admin@healthcare.com / password123

## API Endpoints

### Auth
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/profile` - Get profile
- `POST /api/auth/logout` - Logout

### Appointments
- `GET /api/appointments/slots` - Get available slots
- `POST /api/appointments` - Book appointment
- `GET /api/appointments/patient` - Patient's appointments
- `GET /api/appointments/doctor` - Doctor's appointments
- `PUT /api/appointments/:id/cancel` - Cancel
- `PUT /api/appointments/:id/reschedule` - Reschedule
- `PUT /api/appointments/:id/complete` - Complete

### Patient
- `GET/PUT /api/patient/profile`
- `GET /api/patient/notifications`
- `GET /api/patient/medications`
- `GET /api/patient/ai-summaries`
- `POST /api/patient/reports/upload`

### Doctor
- `GET/PUT /api/doctors/profile`
- `GET/POST /api/doctors/availability`
- `GET/POST /api/doctors/leaves`
- `GET /api/doctors/patients`

### Admin
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `GET/PUT /api/admin/leaves`
- `GET /api/admin/reports`
- `GET /api/admin/audit-logs`
- `GET/POST/DELETE /api/admin/specializations`

### Prescriptions
- `POST /api/prescriptions` - Create prescription
- `GET /api/prescriptions/:id`
- `POST/GET /api/prescriptions/:appointmentId/ai-summary`

### Public
- `GET /api/public/doctors`
- `GET /api/public/specializations`
- `POST /api/public/contact`

## Deployment

### Frontend (Vercel)
```bash
cd frontend
npm run build
# Deploy the dist/ folder to Vercel
```

### Backend (Railway/Render)
```bash
cd backend
npm run build
# Set environment variables and deploy
```

### Database (Neon PostgreSQL)
Create a PostgreSQL instance on Neon and update the `DATABASE_URL`.

## Google Calendar Setup

1. Go to Google Cloud Console
2. Create a new project and enable Google Calendar API
3. Create OAuth 2.0 credentials
4. Add redirect URI: `http://localhost:5000/api/auth/google/callback`
5. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`

## AI Features

The app supports OpenAI (GPT-3.5 Turbo) for generating:
- Pre-visit summaries from patient symptoms
- Post-visit summaries from doctor's diagnosis

If no API key is configured, the app falls back to template-based summaries.
