# FlowMate — AI-Powered Team Productivity Platform

FlowMate is an autonomous team productivity and calendar block planner designed to actively intervene before you miss deadlines. It divides task backlogs into subtask breakdowns, automatically blocks calendar hours, scans threat lists to alert you on deadline risk levels, and automatically sends daily email summaries.

---

## Technical Stack

* **Frontend**: React 18 + Tailwind CSS (v3) + Vite + React Router (v6) + React Big Calendar
* **Backend**: Node.js + Express.js + Mongoose
* **Database**: MongoDB Atlas
* **AI Engine**: Google Gemini 1.5 Flash API
* **Auth**: Firebase Authentication (Google OAuth Only)
* **SMTP Delivery**: Nodemailer (Gmail SMTP)
* **Deployment**: Docker (Google Cloud Run / Port 8080)

---

## Project Structure

```
flowmate/
├── client/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── pages/ (Landing, Dashboard, Tasks Kanban Board, Calendar, Organization Workspaces)
│   │   ├── components/ (Navbar, Sidebar, TaskCard, TaskModal, NotificationBell, OrgCard, SubtaskList)
│   │   ├── context/ (AuthContext)
│   │   ├── firebase.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── server/
│   ├── models/ (User, Task, Organization, Notification Schemas)
│   ├── routes/ (Auth, Tasks, Orgs, Gemini, Notifications Express routers)
│   ├── services/ (geminiService, emailService using Nodemailer)
│   ├── middleware/ (verifyFirebaseToken)
│   ├── jobs/ (reminderJob cron scheduler)
│   ├── index.js
│   ├── .env.example
│   └── package.json
│
├── Dockerfile
├── .dockerignore
└── README.md
```

---

## Prerequisites

1. **Node.js**: v20.x or higher
2. **MongoDB Atlas**: A cluster connection string
3. **Google Gemini API Key**: Created at [Google AI Studio](https://aistudio.google.com/app/apikey)
4. **Firebase Project**:
   * Client: API Key, Auth Domain, Project ID, App ID
   * Admin SDK: Service account credential values (Project ID, Private Key, Client Email)
5. **Gmail SMTP App Password**: App password enabled for Nodemailer mail outbox

---

## Configuration Settings

### Backend Environment (`server/.env`)
Create a `.env` file under the `/server` folder:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/flowmate
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com
GEMINI_API_KEY=your-gemini-api-key
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=your-gmail-app-password
CLIENT_URL=http://localhost:5173
```

### Client Environment (`client/.env`)
Create a `.env` file under the `/client` folder:
```env
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-firebase-auth-domain
VITE_FIREBASE_PROJECT_ID=your-firebase-project-id
VITE_FIREBASE_APP_ID=your-firebase-app-id
VITE_API_URL=http://localhost:5000
```

> **Developer Note on Mock Fallback:**
> If you start the client or server *without* configuring the Firebase/Gemini/Email credentials, FlowMate will automatically fallback to **Mock Mode**.
> * Sign In: A browser prompt will ask for a mock name. It will log you in locally and upsert a mock user to MongoDB.
> * Gemini: Automatically structures estimates and checklist items locally.
> * Email: Outputs Nodemailer outbox contents in server terminal logs.

---

## Running Locally

### 1. Start the Express Backend
From the root directory:
```bash
cd server
npm run dev
```
Runs the server on `http://localhost:5000`.

### 2. Start the Vite React Client
From the root directory:
```bash
cd client
npm run dev
```
Runs the client on `http://localhost:5173`. Open it to access the application.

---

## Container Build & Test (Docker)

To run the full stack container locally (which compiles React assets and serves them via Express on port 8080):

1. **Build the image**:
   ```bash
   docker build -t flowmate .
   ```

2. **Run the container**:
   ```bash
   docker run -p 8080:8080 --env-file server/.env flowmate
   ```
   Open `http://localhost:8080` in your browser.

---

## Key Feature Checklist

* [x] **Google Sign-In**: Powered by Firebase Auth with auto-registration to MongoDB Atlas.
* [x] **Tasks Kanban Board**: Move task cards between columns with drag & drop.
* [x] **AI Subtask Generator**: Gemini divides tasks into subtask lists with timing estimates.
* [x] **AI Time Blocking**: Block calendar hours dynamically to fit task deadlines.
* [x] **AI Risk Scanner**: Analyzes incomplete task lists and displays threat notices.
* [x] **Collaborative Workspaces**: Invite teammate emails, assign tasks, and monitor lists.
* [x] **Email & In-App Alerts**: Scheduled notifications and Nodemailer Gmail daily summaries.

