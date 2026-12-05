# CampusHub — Equipment & Resource Booking Management System

A clean, student-friendly Next.js web application for managing campus equipment, shared rooms, and student booking requests.

- **Developer:** Vidhi Mandaliya
- **GitHub Repository:** https://github.com/Vidhi2807/NextJSProject.git

---

## Features

- **Dashboard:** Shows Total Resources, Available Resources, Total Bookings, Pending Bookings, Recently Added Resources, and Recent Bookings.
- **Resources Management:** Add, view, edit, delete, search, and filter resources by category (`Laptops`, `Cameras`, `Projectors`, `Laboratory Equipment`, `Meeting Rooms`, `Sports Equipment`).
- **Bookings Management:** Create booking requests, validate dates and available quantity, filter by status, and Approve, Reject, Cancel, Complete, or Delete bookings.
- **About Page:** Project summary, technologies used, and developer attribution.

---

## Technology Stack

- **Frontend:** Next.js (App Router), TypeScript, React, Tailwind CSS, Lucide React
- **Backend:** Next.js API Route Handlers
- **Database:** MongoDB Atlas with Mongoose

---

## Project Structure

```text
NextProject/
├── public/images/resources/       # Sample SVG resource images
├── scripts/seed.mjs               # Sample data seeder (6 resources, 6 bookings)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── bookings/          # GET, POST, PUT, DELETE /api/bookings
│   │   │   └── resources/         # GET, POST, PUT, DELETE /api/resources
│   │   ├── about/page.tsx         # About page
│   │   ├── bookings/page.tsx      # Bookings list, actions & create modal
│   │   ├── dashboard/page.tsx     # Dashboard stats & recent activity
│   │   ├── resources/page.tsx     # Resource cards, search, filter & CRUD modal
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx               # Redirects to /dashboard
│   ├── components/
│   │   ├── common/                # ConfirmDialog, EmptyState, StatusBadge
│   │   └── SidebarLayout.tsx      # Simple responsive sidebar navigation
│   ├── lib/db.ts                  # Mongoose connection helper
│   ├── models/
│   │   ├── Booking.ts             # Booking Mongoose schema
│   │   └── Resource.ts            # Resource Mongoose schema
│   └── types/index.ts             # TypeScript types & category/status lists
├── .env.example
└── package.json
```

---

## Setup & Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create `.env.local` based on `.env.example`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/campushub?retryWrites=true&w=majority
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

3. **Seed sample data:**
   ```bash
   npm run seed
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## API Endpoints

### Resources
- `GET /api/resources` — List all resources (`?search=&category=`)
- `POST /api/resources` — Create a new resource
- `GET /api/resources/[id]` — Get single resource by ID
- `PUT /api/resources/[id]` — Update resource details
- `DELETE /api/resources/[id]` — Delete resource (blocked if active Pending/Approved bookings exist)

### Bookings
- `GET /api/bookings` — List all bookings (`?status=`)
- `POST /api/bookings` — Create booking with date & available-quantity validation
- `PUT /api/bookings/[id]` — Update booking status (`Pending`, `Approved`, `Rejected`, `Cancelled`, `Completed`)
- `DELETE /api/bookings/[id]` — Delete booking record
