# Glorious Academy – Complete Educational Web Platform

A full-stack educational platform based on the supplied Glorious Academy Software Requirements Document.

## Included modules

### Student
- Sign up / Login / Logout
- Forgot-password-ready architecture
- Email/password authentication
- Google-login UI hook
- Profile, class and board information
- Dashboard
- Class 11 / Class 12 courses
- Subject-wise course listing
- Recorded lectures and progress
- PDF / notes module
- Quiz module with timer-ready architecture
- Live class listing
- Live comments/audio/video integration points
- Subscription and payment screens
- Student progress tracking
- Notifications
- AI study chat
- Help, Terms and Privacy UI

### Teacher / Faculty
- Teacher dashboard
- Course creation
- Subject/chapter management
- PDF upload integration point
- Recorded video integration point
- Live class scheduling
- Quiz/question management integration point
- Student performance
- Free/premium content controls

### Admin
- User management architecture
- Teacher management
- Course/subject/chapter management
- PDF/notes management
- Quiz/live class management
- Subscription/payment management
- Revenue reports
- Platform statistics
- Role-based access

### Backend
- Node.js + Express
- PostgreSQL + Prisma ORM
- JWT authentication
- bcrypt password hashing
- Razorpay test-mode order endpoint
- AI endpoint integration point
- Role-based authorization
- Progress, quiz, live class, notification, subscription and payment data models

## Run locally

### 1. Backend
```bash
cd backend
npm install
copy .env.example .env
```

Create a PostgreSQL database named `glorious_academy`, then update `DATABASE_URL` in `.env`.

```bash
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev
```

Backend: http://localhost:5000

### 2. Frontend
Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

The frontend has a demo fallback, so the UI can also be explored even if the backend is not running.

## Demo backend account

- Email: `admin@gloriousacademy.com`
- Password: `Admin@123`

Change this password before production use.

## Production integrations to add

1. Google OAuth credentials.
2. Real password reset email service.
3. Cloud storage/CDN for PDF and video files.
4. Live video provider such as Agora, Daily, Jitsi or a WebRTC server.
5. Razorpay production credentials and webhook signature verification.
6. AI provider credentials and server-side moderation/rate limits.
7. Email/SMS/OTP provider if mobile OTP is required.
8. HTTPS, secure cookies or hardened token storage, rate limiting, audit logs and backups.
9. Firebase/FCM or another push notification provider for mobile/push alerts.

## Important

This package is a complete working project scaffold/MVP: the major student, teacher and admin screens are implemented and the backend data architecture is included. Third-party production services (live video, Google OAuth, AI provider, storage and Razorpay production verification) require the project's own credentials.
