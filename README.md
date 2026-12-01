# API Cron Scheduler

A full-stack daily API cron scheduler built with **Next.js (App Router)** in `/frontend` and **Node.js + Express + node-cron** in `/backend`.

All configuration lives in `frontend/global.js` and `backend/global.js` without `.env`, `dotenv`, or `process.env`. Jobs and execution logs are persisted atomically in `backend/data.json` and `backend/log.json`.

## Folder Structure

```text
.
├── .gitignore
├── README.md
├── backend/
│   ├── global.js
│   ├── package.json
│   ├── server.js
│   ├── controllers/
│   │   ├── jobController.js
│   │   └── logController.js
│   ├── routes/
│   │   ├── jobRoutes.js
│   │   └── logRoutes.js
│   ├── scheduler/
│   │   └── cronScheduler.js
│   └── utils/
│       ├── fileHelper.js
│       └── validation.js
└── frontend/
    ├── global.js
    ├── next.config.mjs
    ├── package.json
    ├── app/
    │   ├── globals.css
    │   ├── layout.js
    │   └── page.js
    ├── components/
    │   ├── JobForm.jsx
    │   ├── JobTable.jsx
    │   └── LogTable.jsx
    └── lib/
        └── api.js
```

## Configuration

- **`backend/global.js`**: `port` (`5000`), `corsOrigins` (`http://localhost:3000`, `https://custom-cron-frontend.vercel.app`), `dataFilePath`, `logFilePath`, `cronExpression` (`* * * * *`), `requestTimeoutMs` (`10000`), `maxLogs` (`1000`), and `defaultTimezone` (`Asia/Kolkata`).
- **`frontend/global.js`**: `backendUrl` (`http://localhost:5000`), API endpoint paths, `logRefreshIntervalMs` (`10000`), and `defaultTimezone` (`Asia/Kolkata`).

## Setup & Run Commands

### 1. Install and Start the Backend

```bash
cd backend
npm install
npm start
```

The backend listens on `http://localhost:5000` and automatically creates `backend/data.json` and `backend/log.json` on startup if they do not exist.

### 2. Install and Start the Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

For a production frontend build:

```bash
cd frontend
npm run build
npm start
```

## REST API Endpoints

- `GET /api/jobs` — List all scheduled jobs
- `POST /api/jobs` — Create a scheduled job
- `GET /api/jobs/:id` — Get a single job by ID
- `PUT /api/jobs/:id` — Update a job
- `DELETE /api/jobs/:id` — Delete a job
- `POST /api/jobs/:id/run` — Trigger a job immediately
- `GET /api/logs` — List logs (supports optional `?jobId=...&status=success|failed`)
- `DELETE /api/logs` — Clear all logs

## Test Using a Public API Scheduled 2 Minutes Ahead

1. Start both the backend (`http://localhost:5000`) and frontend (`http://localhost:3000`).
2. Check your current time in `Asia/Kolkata` (or your selected timezone) and add **2 minutes** (for example, if it is `18:45`, set `18:47`).
3. In the **Schedule New API Job** form on `http://localhost:3000`:
   - **Job Name**: `Public Post Check`
   - **HTTP Method**: `GET`
   - **API Endpoint URL**: `https://jsonplaceholder.typicode.com/posts/1`
   - **Daily Time (24h)**: `<current time + 2 minutes>` (e.g., `18:47`)
   - **Timezone**: `Asia/Kolkata`
   - **Headers**: `{}`
   - **Request Body**: *(leave empty)*
   - **Enabled**: checked
4. Click **Create Scheduled Job**.
   - A `created` entry appears immediately in the **Execution & Activity Logs** table.
   - `backend/data.json` now stores the job.
5. Wait until the clock reaches the scheduled minute:
   - The backend `node-cron` scheduler executes the `GET` request automatically once for that minute slot.
   - Within 10 seconds (or immediately upon clicking **Refresh**), the **Scheduled Jobs** table updates **Last Status** to `success` with the run timestamp, and **Execution & Activity Logs** displays a new `run` entry with `status: success`, `httpStatus: 200`, `durationMs`, and the JSON `responsePreview`.
6. Optional CLI verification (`curl`):

```bash
# Replace TIME_PLUS_2 with HH:mm two minutes from now in Asia/Kolkata
curl -X POST http://localhost:5000/api/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Public Post Check",
    "url": "https://jsonplaceholder.typicode.com/posts/1",
    "method": "GET",
    "headers": {},
    "body": null,
    "time": "18:47",
    "timezone": "Asia/Kolkata",
    "enabled": true
  }'

# Inspect logs after the scheduled minute passes
curl http://localhost:5000/api/logs
```
