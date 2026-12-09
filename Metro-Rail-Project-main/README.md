# Dhaka Metro Rail

A React and Django project for exploring MRT Line 6, viewing rider records, and tracking lost-item reports.

## Run locally

Use Node.js and a Python environment with pip. Run these commands from `Metro-Rail-Project-main`.

**Backend terminal**

```sh
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

**Frontend terminal**

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite. The frontend uses `http://localhost:8000` for its API by default. Set `VITE_API_ORIGIN` in `.env.local` if the backend uses another origin.

To populate a development database, run `python manage.py seed_demo --password YOUR_LOCAL_DEMO_PASSWORD` from `backend`. Sign in as `demo-rider@example.test` or `demo-admin@example.test` using the password you chose. Existing demo passwords remain in place when the command is rerun.

## Metro operations

Sign in as an admin and open **Metro operations**. Use **Service alerts** to schedule network-wide or station-specific notices in Dhaka time, **Lost & Found matches** to confirm suggested candidates, and **Work queue** to assign unresolved reports, complaints, and unclaimed items. Confirmed matches appear in the rider's **My reports**. Signed-in riders can save directional trips from **Trip planner**.

## Tests

From `backend`, run `python manage.py test metro.tests`. From `Metro-Rail-Project-main`, run:

```sh
npx playwright install chromium
npm run test:e2e
```

Playwright launches its own frontend and backend. The backend creates an isolated temporary database and seeds it with test accounts. If your Django dependencies are in a virtual environment, activate it first or set `METRO_TEST_PYTHON` to its Python executable.

## Deployment settings

Use the backend `.env.example` as a reference. Set a unique secret key, explicit API hosts, and only your trusted frontend origins. Set `DJANGO_DEBUG=false`, serve the app over HTTPS, and run `python manage.py migrate` against the intended database. Set `VITE_API_ORIGIN` before building the frontend. Serve static files and uploaded media through the deployment server or your storage provider.

The schedule shows the DMTCL terminal hours and service intervals. Upcoming departures are estimates calculated in Dhaka time. Update `src/lib/train-timetable.ts` when DMTCL revises its published schedule. The trip planner lists its timetable and fare sources.

## Repository history

The upstream history contains a tracked SQLite database. The working branch removes it from the next commit and ignores local databases and uploads. Publish through a clean repository snapshot if the historical SQLite contents should stay private. Retain the project’s MIT license and credit the original contributors.
