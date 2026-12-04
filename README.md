# CampusHub — Equipment & Resource Booking Management System

A modern, full-stack campus equipment, laboratory inventory, and facility reservation platform built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, and **MongoDB Atlas (Mongoose)**.

> **Developer:** Vidhi Mandaliya  
> **Assignment:** Equipment & Resource Booking System (Problem Statement 3)  
> **GitHub Repository:** https://github.com/Vidhi2807/NextJSProject.git

---

## 1. Project Overview & Problem Statement

Colleges, laboratories, and academic departments share high-value resources—laptops, DSLR cameras, projectors, electronics lab kits, robotics systems, audio rigs, sports gear, and meeting rooms. When reservations are handled through paper registers or ad-hoc spreadsheets, institutions encounter:

- **Double Bookings & Over-Allocation:** Overlapping reservations exceeding available stock.
- **Blind Availability:** Students and faculty cannot verify resource availability for specific dates before submitting requests.
- **Unaccounted Check-Outs & Overdue Loans:** No centralized record of who currently holds equipment or when it is due back.
- **Missing Condition Tracking:** Partial returns and damaged accessories go undocumented.

### The Solution: CampusHub

**CampusHub** replaces manual booking workflows with a cohesive SaaS operations dashboard featuring:

1. **Real-Time Window Availability Engine:** Server-side overlap detection calculates active `Approved` and `Issued` reservations across any requested `[startDate, endDate]` and time window against `totalQuantity`.
2. **Full Resource Catalogue CRUD:** Grid and table inventory views, search, category and availability filters, detailed resource specification pages, and deletion protection for active bookings.
3. **Structured Reservation Lifecycle:** End-to-end transitions (`Pending` → `Approved` → `Issued` → `Completed`, plus `Rejected` and `Cancelled`) with unique reference codes (`CHB-XX-XXXXXX`).
4. **Interactive Multi-View Calendar:** Day, Week, and Month views color-coded by booking status with click-to-inspect event modals.
5. **Issue & Partial/Full Return Desk:** Check-out quantity tracking, overdue return flags, condition inspections (`Excellent`, `Good`, `Damaged`, `Needs Maintenance`), and automatic stock restocking.
6. **Chronological Activity Ledger & CSV Export:** Audit trail of inventory changes, approvals, check-outs, returns, and condition updates with downloadable CSV exports.
7. **Live MongoDB Analytics:** Recharts visualizations for monthly booking trends, category distribution, most-booked resources, and fleet utilization.

---

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| **Framework** | Next.js 15 (App Router, Server & Client Components) |
| **Language** | TypeScript 5 (Strict Mode) |
| **Styling & UI** | Tailwind CSS, Plus Jakarta Sans & JetBrains Mono, Lucide React |
| **Charts & Feedback** | Recharts, Sonner Toast Notifications |
| **Backend** | Next.js API Route Handlers (`src/app/api/**`) |
| **Database & ODM** | MongoDB Atlas + Mongoose (cached connection pooling) |
| **Validation & Dates** | Zod, date-fns |
| **Deployment** | Vercel |

---

## 3. Project Folder Structure

```text
NextProject/
├── public/
│   └── images/resources/          # Bespoke SVG illustrations for sample resources
├── scripts/
│   └── seed.mjs                   # MongoDB Atlas seeder (12 resources, 18 bookings, returns & audit logs)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── activity/route.ts          # GET chronological audit trail
│   │   │   ├── analytics/route.ts         # GET dashboard KPIs & Recharts aggregations
│   │   │   ├── availability/route.ts      # GET date/time window conflict check
│   │   │   ├── bookings/
│   │   │   │   ├── route.ts               # GET, POST bookings (with conflict checks)
│   │   │   │   └── [id]/route.ts          # GET, PUT/PATCH (approve/reject/issue/cancel), DELETE
│   │   │   ├── health/route.ts            # GET DB health check
│   │   │   ├── resources/
│   │   │   │   ├── route.ts               # GET (search/filter), POST resource
│   │   │   │   └── [id]/route.ts          # GET, PUT, DELETE resource
│   │   │   └── returns/route.ts           # GET, POST partial/full returns & inspections
│   │   ├── about/page.tsx                 # Platform overview & developer attribution
│   │   ├── analytics/page.tsx             # Detailed Recharts analytics & CSV report export
│   │   ├── bookings/
│   │   │   ├── new/page.tsx               # New booking request + live availability panel
│   │   │   └── page.tsx                   # Booking management table, modals & CSV export
│   │   ├── calendar/page.tsx              # Interactive Day / Week / Month calendar
│   │   ├── dashboard/page.tsx             # Executive KPIs, charts, pending queue & feeds
│   │   ├── history/page.tsx               # Chronological audit timeline & CSV export
│   │   ├── resources/
│   │   │   ├── new/page.tsx               # Register new resource page
│   │   │   ├── [id]/page.tsx              # Resource details, specs & booking history
│   │   │   └── page.tsx                   # Inventory catalogue (Grid & Table views)
│   │   ├── returns/page.tsx               # Issue desk, overdue alerts & return inspection form
│   │   ├── globals.css                    # Tailwind base & CampusHub component tokens
│   │   ├── layout.tsx                     # Root layout with Google Fonts, AppShell & Toaster
│   │   └── page.tsx                       # Redirects to /dashboard
│   ├── components/
│   │   ├── common/                        # ConfirmDialog, EmptyState, Skeletons, StatusBadge
│   │   ├── layout/                        # AppShell (Sidebar + Topbar + Footer), CampusHubLogo
│   │   └── resources/                     # ResourceForm (Add/Edit)
│   ├── lib/
│   │   ├── api-response.ts                # Standardized JSON response helpers
│   │   ├── availability.ts                # Date/time overlap & inventory state helpers
│   │   ├── db.ts                          # Cached Mongoose Atlas connection
│   │   ├── format.ts                      # Date formatting & CSV download utilities
│   │   └── validators.ts                  # Zod request schemas
│   ├── models/                            # Mongoose schemas: Resource, Booking, Return, UsageHistory
│   └── types/index.ts                     # Shared TypeScript DTOs & enums
├── .env.example                           # Environment variables template
├── eslint.config.mjs                      # ESLint configuration
├── next.config.ts                         # Next.js configuration
├── package.json                           # Dependencies & scripts
├── tailwind.config.ts                     # Tailwind theme colors & typography
└── tsconfig.json                          # TypeScript configuration
```

---

## 4. Environment Variable Setup

Create a `.env.local` file in the project root (never commit `.env.local` to Git):

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/campushub?retryWrites=true&w=majority
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

See `.env.example` for reference.

---

## 5. Installation & Running Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Vidhi2807/NextJSProject.git
   cd NextJSProject
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure MongoDB Atlas:**
   - Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
   - Create a database user and allow network access (e.g., `0.0.0.0/0` for Vercel serverless functions).
   - Copy your connection string into `.env.local` as `MONGODB_URI`.

4. **Seed realistic sample data:**
   ```bash
   npm run seed
   ```
   This populates 12 campus resources across all 8 categories, 18 bookings spanning 6 months (including Pending, Approved, Issued, Overdue, Completed, Rejected, and Cancelled states), return inspection records, and audit logs.

5. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

6. **Verify TypeScript, linting, and production build:**
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```

---

## 6. API Documentation

All endpoints return JSON in the shape `{ success: boolean, data?: T, message?: string, error?: string }`.

### Resources
- `GET /api/resources` — List resources (`?search=&category=&availability=`)
- `POST /api/resources` — Create a new resource (Zod-validated, logs `RESOURCE_CREATED`)
- `GET /api/resources/[id]` — Get single resource with recent bookings
- `PUT /api/resources/[id]` — Update resource inventory/details (prevents dropping `totalQuantity` below currently issued units)
- `DELETE /api/resources/[id]` — Delete resource (blocked with `409` if `Pending`, `Approved`, or `Issued` bookings exist)

### Bookings & Availability
- `GET /api/availability` — Check window availability (`?resourceId=&startDate=&endDate=&startTime=&endTime=&quantity=`)
- `GET /api/bookings` — List bookings (`?status=&resource=&search=&from=&to=`)
- `POST /api/bookings` — Submit booking request (validates dates, enforces server-side conflict check, generates `CHB-XX-XXXXXX` reference)
- `GET /api/bookings/[id]` — Fetch booking details and associated returns
- `PUT / PATCH /api/bookings/[id]` — Transition status via `{ action: "approve" | "reject" | "issue" | "cancel", managerNotes?, issuedQuantity?, expectedReturnDate? }`
- `DELETE /api/bookings/[id]` — Delete non-issued booking record

### Returns, Analytics & Activity
- `GET /api/returns` — List inspection records (`?bookingId=&condition=`)
- `POST /api/returns` — Record partial or full return, store condition & notes, restock `Resource.availableQuantity`, and auto-complete booking when all issued units are returned
- `GET /api/analytics` — Live MongoDB KPI summary, 6-month booking trends, category distribution, top resources, status breakdown, and overdue list
- `GET /api/activity` — Chronological audit ledger (`?action=&search=&limit=`)
- `GET /api/health` — Database connectivity & resource count check

---

## 7. Vercel Deployment Guide

1. Push the repository to GitHub (`https://github.com/Vidhi2807/NextJSProject.git`).
2. Sign in to [Vercel](https://vercel.com/) and click **Add New → Project**.
3. Import the `Vidhi2807/NextJSProject` repository.
4. In **Environment Variables**, configure:
   - `MONGODB_URI`: Your MongoDB Atlas connection string (ensure Atlas Network Access allows `0.0.0.0/0` for Vercel dynamic IPs).
   - `NEXT_PUBLIC_APP_URL`: Your deployed Vercel domain (e.g., `https://campushub-project.vercel.app`).
5. Click **Deploy**. Vercel automatically detects Next.js, runs `npm run build`, and deploys all pages and API Route Handlers.
6. Verify deployment by opening `/api/health` and `/dashboard`.

---

## 8. Attribution

Designed and developed by **Vidhi Mandaliya**.
