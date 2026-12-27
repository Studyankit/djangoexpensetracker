# FinSight AI

FinSight AI is a React + Django personal finance workspace. It uses actual database records and never fabricates financial data.

## Implemented core

- JWT authentication and user data isolation
- Account, category and transaction CRUD
- Dashboard totals and charts
- CSV import with column mapping and duplicate detection
- Investment, loan and financial goal records
- Rule-based financial insights
- CSV report export
- Responsive React TypeScript interface

## Prerequisites

- Python 3.13
- Node.js 20 or newer
- PostgreSQL 16 (optional; SQLite is used by default)

## Local setup

1. Create a virtual environment and install backend dependencies:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

2. Apply database migrations:

   ```powershell
   .\.venv\Scripts\python.exe manage.py migrate
   ```

3. Start the Django API:

   ```powershell
   .\.venv\Scripts\python.exe manage.py runserver
   ```

4. Install and start the frontend:

   ```powershell
   Set-Location frontend
   npm install
   npm run dev
   ```

The frontend runs at `http://localhost:5173` and proxies `/api` to Django at `http://127.0.0.1:8000`.

## PostgreSQL

Copy `.env.example` to `.env`, set PostgreSQL values, and run:

```powershell
docker compose up --build
```

When `POSTGRES_DB` is set, Django uses PostgreSQL. Otherwise it uses SQLite.

## Tests

```powershell
.\.venv\Scripts\python.exe manage.py test exp_tracker
```

Frontend build:

```powershell
Set-Location frontend
npm run build
```

## CSV import

Upload a UTF-8 CSV and map the exact header names for date, amount and description. Invalid rows are recorded, duplicates are detected by date/amount/description fingerprint, and no invalid transaction is silently imported.

## Financial accuracy

Money fields use decimal database types. Transfers are separated from income and expenses. Investment purchases are tracked as investments, not consumption expenses. Live market prices are never fabricated; current-price fields remain empty until a user or authorized provider supplies them.

## Current scope

The core workflow is implemented and verified. Advanced Groww adapters, LLM consent, full tax reporting, XIRR, and every requested calculator require separate phase-by-phase implementation and independent financial test vectors before they should be considered complete.
