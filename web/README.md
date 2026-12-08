# Digital Inventory & Sales Management System (Next.js + Node.js + TypeScript)

A full-stack **Next.js 15 (App Router)**, **Node.js**, **TypeScript**, **Tailwind CSS**, **Chart.js**, **jsPDF**, and **Prisma ORM** implementation inside the `web/` folder.

*(Your original Java / Spring Boot project in the repository root remains completely intact.)*

---

## 1. Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19
- **Runtime:** Node.js API Route Handlers (`/api/**`) + Edge Middleware (`src/middleware.ts`)
- **Language:** Strict TypeScript (`tsconfig.json`)
- **Styling:** Tailwind CSS (Dark Navy & Black Glassmorphic Theme + Print Styles)
- **Database:** Prisma ORM with **SQLite** (`prisma/dev.db`) by default, plus ready-to-use **Neon / PostgreSQL** schema (`prisma/schema.postgresql.prisma`)
- **Auth:** Node.js `crypto.scryptSync` password hashing + `jose` HTTP-only JWT session cookies
- **Charts & PDF:** Chart.js 4 (`ChartCanvas`) + jsPDF (`jspdf`)

---

## 2. Folder Structure

```text
web/
├── prisma/
│   ├── schema.prisma               # Default SQLite database schema
│   └── schema.postgresql.prisma    # Optional Neon / PostgreSQL schema
├── src/
│   ├── middleware.ts               # Protects all app & API routes behind login
│   ├── types/inventory.ts          # Shared TypeScript interfaces & DTOs
│   ├── lib/
│   │   ├── prisma.ts               # PrismaClient singleton
│   │   ├── password.ts             # scrypt password hashing & verification
│   │   ├── session.ts              # JWT session signing & cookie reader
│   │   ├── format.ts               # Money, date, stock status & rounding helpers
│   │   └── seed.ts                 # Auto-seeds admin + sample retail data on 1st load
│   ├── components/
│   │   ├── AppShell.tsx            # Sidebar navigation (10 items), topbar & alerts badge
│   │   ├── ChartCanvas.tsx         # Typed Chart.js React wrapper
│   │   ├── KpiCard.tsx             # Dashboard KPI stat card
│   │   ├── Modal.tsx               # Reusable dark-navy modal dialog
│   │   ├── StockBadge.tsx          # In Stock / Low Stock / Out of Stock badge
│   │   └── ToastProvider.tsx       # Toast notification context
│   └── app/
│       ├── login/                  # Admin Login
│       ├── dashboard/              # 6 KPIs, Weekly & Monthly charts, Low Stock & Recent Sales
│       ├── products/               # Product CRUD, search, category filter & quick category
│       ├── inventory/              # Stock adjustments (-1/+1/+10) & valuation
│       ├── billing/                # POS Billing interface (cart, GST, Cash/UPI/Card)
│       ├── sales/                  # Sales history + Printable / PDF Tax Invoice
│       ├── customers/              # Customer CRUD & Purchase History
│       ├── analytics/              # Daily/Weekly/Monthly/Yearly reports & 4 charts
│       ├── alerts/                 # Low Stock & Out-of-Stock alerts + Quick Restock
│       ├── settings/               # Store Profile, GST %, Categories & Password change
│       └── api/                    # Transactional Node.js REST API endpoints
└── .env                            # SQLite connection & session secret
```

---

## 3. Setup & Running Locally (macOS / MacBook Air)

### Step 1: Install Node.js LTS (if not installed yet)
1. Download and install **Node.js LTS** (v20 or v22) from **https://nodejs.org**, or via Homebrew:
   ```bash
   brew install node
   ```
2. Verify installation in a new terminal:
   ```bash
   node -v
   npm -v
   ```

### Step 2: Install Dependencies & Initialize SQLite Database
```bash
cd "web"
npm install
npx prisma db push
```

### Step 3: Start the Development Server
```bash
npm run dev
```
Open **http://localhost:3000** in your browser.

---

## 4. Default Login Credentials

- **Username:** `admin`
- **Password:** `admin123`

*(Auto-seeded on first startup along with sample categories, products, customers, and sales. You can change the password anytime from **Settings**.)*

---

## 5. Switching to Neon PostgreSQL (Optional)

1. Copy `prisma/schema.postgresql.prisma` over `prisma/schema.prisma`.
2. Update `DATABASE_URL` in `web/.env` with your Neon connection string.
3. Run:
   ```bash
   npx prisma db push
   npm run dev
   ```
