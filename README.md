# TeamFlow – Team & Project Management Platform

TeamFlow is a full-stack team and project management application designed to help teams organize their work, collaborate, and track project progress in one place.

**Live Demo:** https://team-work-eta.vercel.app/

**Backend Health:** https://teamflow-api-huqi.onrender.com/health

## Screenshots

### Dashboard
![TeamFlow Dashboard](screenshots/TeamFlow-dashboard.png)

### Team Management
![Team Management](screenshots/TeamFlow-teamMgt.png)

### Projects
![Projects](screenshots/TeamFlow-Projects.png)

### Tasks
![Tasks](screenshots/TeamFlow-tasks.png)

## Features

- **Authentication:** User registration, login, and protected routes using JWT authentication.
- **Team Management:** Create and manage teams, invite members, and manage team roles.
- **Project Management:** Create projects, assign team members, and track project status.
- **Task Management:** Create, update, assign, and organize tasks.
- **Comments:** Collaborate through task comments.
- **Notifications:** Receive notifications about relevant team activities.
- **Activity Tracking:** View activity across projects and teams.
- **Dashboard:** Get an overview of projects, tasks, and team progress.
- **Archive:** Access archived projects and related information.
- **Email Invitations:** Transactional invitation emails through the Brevo API, with a manual invitation-link and code fallback when email delivery is unavailable.

## Tech Stack

### Frontend
- React 19
- Vite
- Tailwind CSS
- React Router
- Lucide React

### Backend
- Node.js
- Express 5
- MongoDB
- Mongoose 9
- JSON Web Tokens (JWT)
- Brevo API for transactional emails

## Project Structure

```text
Team_Work/
├── TeamWork-backend/
│   ├── config/
│   ├── middleware/
│   ├── modules/
│   │   ├── activities/
│   │   ├── auth/
│   │   ├── comment/
│   │   ├── dashboard/
│   │   ├── notifications/
│   │   ├── projects/
│   │   ├── tasks/
│   │   └── teams/
│   ├── utils/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
└── TeamWork-frontend/
    ├── public/
    ├── src/
    │   ├── api/
    │   ├── components/
    │   ├── context/
    │   ├── layouts/
    │   ├── pages/
    │   ├── routes/
    │   └── utils/
    ├── package.json
    └── vite.config.js
```

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB Atlas or a local MongoDB replica set
- Git

**Important:** TeamFlow uses MongoDB transactions. Your MongoDB deployment must support transactions, such as MongoDB Atlas or a local replica-set configuration. A standalone local MongoDB server is not sufficient.

### 1. Clone the repository

```bash
git clone https://github.com/zerfe-123-abc/TeamWork.git
cd TeamWork
```

### 2. Set up the backend

```bash
cd TeamWork-backend
npm install
```

Create a `.env` file using `.env.example` as a reference.

Backend environment variables:

```env
PORT=3500
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:5173
CORS_ORIGIN=
BREVO_API_KEY=
EMAIL_FROM=
EMAIL_FROM_NAME=TeamFlow
```

Start the backend:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:3500
```

Health check:

```text
http://localhost:3500/health
```

### 3. Set up the frontend

Open another terminal:

```bash
cd TeamWork-frontend
npm install
```

Create a `.env` file:

```env
VITE_API_BASE_URL=http://localhost:3500/api/v1
```

Start the frontend:

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

## API Overview

The backend API uses the `/api/v1` prefix.

| Module | Endpoint |
|---|---|
| Authentication | `/api/v1/auth` |
| Teams | `/api/v1/teams` |
| Projects | `/api/v1/projects` |
| Tasks | `/api/v1/tasks` |
| Comments | `/api/v1/comments` |
| Notifications | `/api/v1/notifications` |
| Activities | `/api/v1/activities` |
| Dashboard | `/api/v1/dashboard` |

Health check: `GET /health`

## Email Invitations

TeamFlow integrates with the Brevo transactional email API.

Email configuration uses:

- `BREVO_API_KEY`
- `EMAIL_FROM`
- `EMAIL_FROM_NAME`

If email delivery is not configured or a provider request fails, the invitation is still saved as pending. Authorized team owners and administrators can share the invitation link or code manually.

## Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **Transactional Email:** Brevo API

Production environment variables must be configured in the hosting platforms. Never commit `.env` files, API keys, database credentials, or JWT secrets.

## Available Scripts

### Backend

| Command | Description |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start development server |
| `npm start` | Start production server |

### Frontend

| Command | Description |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |

## Author

**Software Engineering Student**

GitHub: https://github.com/zerfe-123-abc

---

*TeamFlow is a portfolio project built to demonstrate full-stack web development, REST API design, authentication, database modeling, and collaborative application features.*
