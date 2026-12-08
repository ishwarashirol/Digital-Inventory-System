# Digital Inventory & Sales Management System (Next.js + Node.js + TypeScript)

A full-stack **Next.js 15 (App Router)**, **Node.js Serverless API**, **TypeScript**, **Tailwind CSS**, **Chart.js**, **jsPDF**, and **Prisma PostgreSQL** implementation inside the `web/` folder, ready to deploy to **Vercel**.

*(Your original Java / Spring Boot project in the repository root remains untouched.)*

---

## 1. Tech Stack

- **Frontend & UI:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS (Dark Navy & Black Theme), Lucide Icons, Chart.js 4, jsPDF
- **Serverless Backend:** Next.js Node.js Route Handlers (`/api/**`) + Edge Middleware (`src/middleware.ts`)
- **Database:** Prisma ORM configured for **PostgreSQL** (Neon / Vercel Postgres / Supabase) — with an optional offline SQLite schema (`prisma/schema.sqlite.prisma`)
- **Auth:** Node.js `crypto.scryptSync` password hashing + `jose` HTTP-only JWT session cookies

---

## 2. Deploy to Vercel (Free & Fast)

Because Vercel uses read-only serverless functions, the backend is pre-configured for **PostgreSQL** (e.g., your **Neon** PostgreSQL database).

### Step 1: Push Your Code to GitHub
Make sure the `web/` folder is committed and pushed to your GitHub repository.

### Step 2: Import Project in Vercel
1. Go to **[vercel.com](https://vercel.com)** → **Add New... → Project** → import your GitHub repository.
2. Under **Root Directory**, click **Edit** and select **`web`**.
3. Framework Preset is automatically detected as **Next.js** (and `vercel.json` automatically runs `npm run vercel-build`).

### Step 3: Add Environment Variables in Vercel
In Vercel **Project Settings → Environment Variables**, add:
- **`DATABASE_URL`**: Your Neon PostgreSQL connection string (e.g., `postgresql://user:pass@ep-xxxx.neon.tech/neondb?sslmode=require`)
- **`SESSION_SECRET`**: Any long random secret string (e.g., generated via `openssl rand -hex 32`)

### Step 4: Deploy & Verify
1. Click **Deploy**. During the build, `scripts/vercel-build.mjs` automatically runs:
   - `npx prisma generate`
   - `npx prisma db push --skip-generate` (creates all tables in Neon automatically)
   - `npx next build`
2. Once live, open `https://your-app.vercel.app/api/health` — it should return `{"status":"ok","database":"connected"}`.
3. Open `https://your-app.vercel.app/login` and sign in with:
   - **Username:** `admin`
   - **Password:** `admin123`
   *(The app auto-seeds the default admin, store settings, categories, products, customers, and sample sales on first request! Change your password in **Settings** right after logging in.)*

---

## 3. Running Locally (macOS / MacBook Air)

### Prerequisites
Install **Node.js LTS** (v20 or v22) from **https://nodejs.org** (or `brew install node`).

### Option A: Local with Neon PostgreSQL (Recommended)
1. Paste your Neon connection string into `web/.env` as `DATABASE_URL`.
2. Run:
   ```bash
   cd "web"
   npm install
   npx prisma db push
   npm run dev
   ```
3. Open **http://localhost:3000**.

### Option B: Local Offline with SQLite (No External DB)
1. Copy the SQLite schema over `schema.prisma`:
   ```bash
   cd "web"
   cp prisma/schema.sqlite.prisma prisma/schema.prisma
   ```
2. Set `DATABASE_URL="file:./dev.db"` in `web/.env`.
3. Run:
   ```bash
   npm install
   npx prisma db push
   npm run dev
   ```

---

## 4. Serverless Backend API Endpoints (`web/src/app/api/`)

| Route | Purpose |
| :--- | :--- |
| `GET /api/health` | Public health check verifying PostgreSQL connectivity |
| `POST /api/auth/login` | Admin login with `scrypt` verification + HTTP-only JWT cookie |
| `POST /api/auth/logout` | Clears session cookie |
| `GET /api/auth/me` | Current admin, store settings & low-stock alert badge count |
| `GET /api/dashboard` | Dynamic KPIs, weekly/monthly chart series, top products & alerts |
| `GET / POST /api/products` | Search/filter products & create product with duplicate-ID validation |
| `PUT / DELETE /api/products/[id]` | Update product or safely delete unused products |
| `PATCH /api/products/[id]/stock` | Atomic stock adjustments (`delta` or stock/price edits) |
| `GET / POST /api/sales` | Search/filter sales & `@prisma` transactional POS checkout |
| `GET /api/sales/[id]` | Single tax invoice data (used for Print & jsPDF download) |
| `GET / POST /api/customers` | Search & create customers |
| `GET / PUT / DELETE /api/customers/[id]` | Customer details + purchase history, update & safe delete |
| `GET /api/analytics` | Daily/Weekly/Monthly/Yearly & custom date range analytics |
| `GET / POST /api/categories` & `DELETE /api/categories/[id]` | Category management |
| `GET / PUT /api/settings` | Store profile, default GST %, currency & admin password change |
