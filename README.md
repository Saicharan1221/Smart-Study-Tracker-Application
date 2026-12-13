# StudyFlow

StudyFlow is a MERN study-planning application that helps students organize study tasks, track completion, and monitor their progress from a dashboard.

> **Repository and demo:** StudyFlow is a MERN stack application that helps students organize study tasks, track completion, and monitor learning progress through a responsive dashboard.
>
>##  Live Demo
 Live : https://smart-study-tracker-application-okf.vercel.app/

## Features

- Student signup and login with hashed passwords and JWT authentication.
- Authenticated student profile retrieval and sign out.
- Create, view, edit, complete, and delete study tasks.
- Per-student task ownership enforced by the backend.
- Task fields for title, subject, due date, priority, description, and completion status.
- Dashboard totals, completion progress, task search, and status filters.
- Responsive dashboard and profile panel.

## Technologies

- **Frontend:** React, Vite, JavaScript, CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs`

## Application architecture

```text
React + Vite frontend
        |
        | JSON over HTTP; JWT Bearer token for protected calls
        v
Express REST API
  ├── /api/auth  — signup, login, current student
  └── /api/tasks — authenticated task CRUD
        |
        v
Mongoose models
  ├── Student
  └── StudyTask (associated with its student)
        |
        v
MongoDB
```

The frontend runs on Vite's development server and sends API requests to `http://localhost:5000`. The backend verifies JWTs for protected routes and scopes study task operations to the authenticated student.

## Requirements

- Node.js **20.19 or later**
- npm
- A MongoDB database, such as a MongoDB Atlas cluster

## Setup

1. Clone the repository after it has been published:

   ```sh
   git clone https://github.com/Saicharan1221/Smart-Study-Tracker-Application.git

   cd Smart-Study-Tracker
   ```

2. Install backend dependencies:

   ```sh
   cd backend
   npm install
   ```

3. Create `backend/.env` with your own database connection and JWT secret:

   ```dotenv
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_long_random_secret
   PORT=5000
   ```

   `PORT` is optional and defaults to `5000`. Keep the actual `.env` file private; never commit or share its values. The backend's `.gitignore` excludes `.env`.

4. In a separate terminal, install frontend dependencies:

   ```sh
   cd frontend
   npm install
   ```

## Run the application

Start the backend from the `backend` directory:

```sh
npm run dev
```

Start the frontend from the `frontend` directory in another terminal:

```sh
npm run dev
```

Open the local address printed by Vite (typically `http://localhost:5173`). Confirm that MongoDB is reachable from the backend environment; for Atlas, its network access rules must allow the backend's outbound IP.

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Create a student account |
| `POST` | `/api/auth/login` | Verify credentials and return a JWT |
| `GET` | `/api/auth/me` | Return the authenticated student's profile |
| `POST` | `/api/tasks` | Create a study task |
| `GET` | `/api/tasks` | List the authenticated student's tasks |
| `PUT` | `/api/tasks/:id` | Update an owned task |
| `DELETE` | `/api/tasks/:id` | Delete an owned task |

Protected endpoints require an `Authorization: Bearer <token>` header.

## Demo walkthrough

1. Open the app and create a student account, then sign in.
2. Add a task with a title and subject; optionally set its due date, priority, and description.
3. View the task in the dashboard, mark it complete, or edit and delete it.
4. Search by title or subject and filter tasks by pending or completed status.
5. Open the profile icon to view the signed-in student's details, then choose **Sign Out**.

## AI development experience

I used Code0 as an AI coding assistant during development to inspect the existing project, plan changes, implement features in approved steps, and verify them with the project's build and syntax-check commands.

Specific Code0-assisted tasks included:

1. Creating the Mongoose Student model with required fields and timestamps.
2. Implementing student signup and login APIs with password hashing and JWTs.
3. Adding JWT authentication middleware and the authenticated `/api/auth/me` endpoint.
4. Creating the student-owned StudyTask model and authenticated CRUD APIs.
5. Connecting the React signup, login, task dashboard, and student profile/sign-out flows to the backend.
