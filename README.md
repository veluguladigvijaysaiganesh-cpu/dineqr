# 🍽️ DineQR: QR-Based Restaurant & Hotel Food Ordering Management Platform

A commercial-grade, multi-tenant, mobile-first QR code dining and restaurant management system.

The platform consists of **three dedicated applications** connected to **one unified backend and database**:
1. **Customer Ordering Web Application** (`customer-app` - Port 5173): A fast, responsive, mobile-first browser web app for diners seated at restaurant tables. Customers scan their table's unique QR code, instantly identify their restaurant and table, browse customized menus, add dishes with special cooking instructions, place orders with server-validated pricing, and track live order progress with dynamically calculated preparation countdowns.
2. **Restaurant Management Dashboard** (`admin-app` - Port 5174): A desktop- and tablet-optimized administrative suite with role-based access (Super Admin, Restaurant Owner, Store Manager, Kitchen Staff). Includes real-time incoming order feeds with synthesized audio chimes, menu & category catalog management, table management with printable QR stand cards (with Wi-Fi LAN IP auto-detection), and financial reports with CSV export.
3. **Dedicated Kitchen Display System (KDS)** (`kds-app` - Port 5175): A standalone, high-contrast, distraction-free screen designed specifically for kitchen tablets and wall monitors. Shows **ONLY active orders**, with live elapsed timers, color-coded urgency indicators, dish checklists with strike-through completion, customer cooking instructions, audio alert chimes, and 1-tap "Start Cooking" / "Ready to Serve" / "Mark as Served" action buttons.

---

## 🏗️ System Architecture & Project Structure

```
qr-restaurant-system/
├── customer-app/                # Mobile-First Customer Ordering Application (Port 5173)
│   ├── src/
│   │   ├── components/          # FoodCard, Header, CartDrawer, CategoryNav, OffersBanner, TableBanner
│   │   ├── context/             # CartContext (cart items, table binding, guest info, totals)
│   │   ├── pages/
│   │   │   ├── Home.tsx         # Restaurant discovery & table scanner launcher
│   │   │   ├── ScanPage.tsx     # QR camera scanner & 1-click table simulator
│   │   │   ├── MenuPage.tsx     # Main customer menu with table validation & filters
│   │   │   └── OrderTrackingPage.tsx # Live order progress & dynamic countdown tracker
│   │   ├── index.css            # Tailwind directives & mobile styling
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── admin-app/                   # Restaurant Staff & Kitchen Dashboard (Port 5174)
│   ├── src/
│   │   ├── components/          # AdminLayout with collapsible sidebar, sound toggle, role pill
│   │   ├── context/             # AuthContext (Role management, active restaurant switcher)
│   │   ├── pages/
│   │   │   ├── DashboardOverview.tsx   # KPI cards, Recharts sales trends & popular dishes
│   │   │   ├── LiveOrdersPage.tsx      # Realtime incoming orders feed with sound alert & status actions
│   │   │   ├── KdsPage.tsx             # Kitchen Display System with checklist & ticket timers
│   │   │   ├── MenuManagementPage.tsx  # Add/edit dishes, stock toggle, image presets, categories
│   │   │   ├── TableManagementPage.tsx # Table grid, QR generator & printable table tent stands
│   │   │   ├── ReportsPage.tsx         # Financial analytics, date filters & CSV report download
│   │   │   ├── SettingsPage.tsx        # Restaurant profile, GST/tax rates, kitchen concurrency
│   │   │   └── LoginPage.tsx           # 1-click role switcher (Super Admin, Owner, Manager, Kitchen)
│   │   ├── index.css
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── shared/                      # Shared Core Library (TypeScript)
│   ├── src/
│   │   ├── types/               # Strong typing for Restaurant, Order, MenuItem, Table, etc.
│   │   ├── utils/
│   │   │   ├── prepTimeCalculator.ts # Kitchen concurrency & backlog queue algorithm
│   │   │   ├── pricing.ts            # Indian Rupee (₹) formatting & tax calculations
│   │   │   └── audioAlert.ts         # Web Audio API chime synthesizer (zero mp3 dependency)
│   │   ├── data/                # Initial seed data for multi-restaurant demo
│   │   └── lib/
│   │       ├── supabase.ts      # Supabase client factory
│   │       └── dbClient.ts      # Dual-Engine: Supabase DB + reactive cross-tab broadcast engine
│   └── package.json
│
├── supabase/
│   ├── migrations/
│   │   ├── 01_initial_schema.sql         # 10 core PostgreSQL tables, foreign keys & indexes
│   │   ├── 02_functions_and_triggers.sql # Atomic validate_and_place_order RPC & prep calculator
│   │   └── 03_rls_policies.sql           # Row Level Security (RLS) policies & Realtime publication
│   └── seed.sql                          # Authentic restaurants, tables, menus, and sample orders
│
├── .env.example
├── pnpm-workspace.yaml
└── README.md
```

---

## 🗄️ Database Schema & Security (PostgreSQL & Supabase)

The platform is designed around 10 normalized relational tables in PostgreSQL:

1. **`restaurants`**: Restaurant details, slugs, logo, cover image, addresses, GST tax rates, and active status.
2. **`profiles`**: User identities linked to Supabase Auth `auth.users`, role mapping (`super_admin`, `owner`, `manager`, `kitchen_staff`).
3. **`restaurant_members`**: Multi-tenant association between staff profiles and their assigned restaurants.
4. **`restaurant_tables`**: Dining tables with unique cryptographic QR tokens (`qr_code_token`), capacity, sections, and live status (`available`, `occupied`, `reserved`).
5. **`food_categories`**: Customized menu categories (Starters, Main Course, Biryani, Chinese, Indian Bread, Desserts, Beverages).
6. **`menu_items`**: Dish details, authentic Indian Rupee prices (₹), Veg/Non-Veg indicators, availability status, preparation times (minutes), discount percentages, and spiciness levels.
7. **`orders`**: Unique human-readable identifiers (`ORD-1025`), table and restaurant references, customer details, server-verified subtotal, tax amount, total amount, status (`placed`, `accepted`, `preparing`, `ready`, `served`, `rejected`, `cancelled`), and dynamic `estimated_ready_at` timestamps.
8. **`order_items`**: Order line items, item prices, quantities, and line-level special cooking notes.
9. **`order_status_history`**: Immutable audit log recording every status change, timestamp, and changing user.
10. **`restaurant_settings`**: Concurrency capacity (kitchen cooking slots), staging buffers, auto-accept toggle, and theme colors.

### Server-Side Security & Order Validation (`validate_and_place_order`)
Client browsers **never dictate order prices, taxes, or statuses**. An atomic PostgreSQL stored procedure (`validate_and_place_order`):
- Verifies that the table belongs to the specified restaurant and is active.
- Verifies that all cart items exist and are currently in stock.
- Pulls authentic prices directly from `menu_items` in the database, ignoring any tampered frontend payload.
- Calculates subtotal, GST taxes, and service charges accurately.
- Applies the dynamic preparation algorithm based on the items and kitchen queue.
- Generates sequential order numbers (e.g. `ORD-1025`).
- Inserts order items and audit history in a single atomic transaction.

---

## ⏱️ Dynamic Estimated Preparation Time Algorithm

Rather than naively adding item preparation times together (which ignores that cooks prepare dishes in parallel), the system implements a realistic kitchen concurrency model:

$$\text{Base Prep Time} = \max\left(\max_{i}(\text{item\_time}_i), \left\lceil \frac{\sum \text{item\_time}_i}{\text{kitchen\_concurrency\_slots}} \right\rceil\right)$$

$$\text{Estimated Time} = \text{Base Prep Time} + (\text{Active Orders Ahead} \times 3\text{ mins}) + \text{Buffer Minutes}$$

1. **Parallel Concurrency**: If a table orders Butter Chicken (16m), Garlic Naan (7m), and Lime Soda (4m), dishes are cooked simultaneously up to kitchen capacity (default 4 slots).
2. **Kitchen Backlog Delay**: Pending tickets currently queued or cooking add ~3 minutes of queue latency each.
3. **Manual Kitchen Adjustment**: Kitchen staff can adjust the estimate with `+5m` or `-5m` buttons on the dashboard; this update propagates to the customer's mobile tracking screen in real time.

---

## ⚡ Realtime Architecture: Dual-Engine Design

The application features a zero-setup **Dual-Engine Data & Realtime Layer**:
1. **Production Mode (Supabase)**: When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are provided in `.env`, the system executes server-side RPC functions and listens to Supabase Realtime websocket publications on `public.orders`.
2. **Local / Offline Mode**: If credentials are not yet configured, a built-in reactive engine automatically runs using `localStorage` and HTML5 `BroadcastChannel`. Opening the customer app in one window and the admin dashboard in another window provides instant, synchronized order placement, audio alert chiming, and live tracking status changes without any external network dependency.

---

## 🚀 Getting Started & Local Setup

### Prerequisites
- Node.js (v18 or higher; v24 recommended)
- pnpm (v9 or higher) or npm / yarn

### Step 1: Install Dependencies
```bash
# In the project root directory:
pnpm install
```

### Step 2: Build Shared Library
```bash
pnpm --filter shared build
```

### Step 3: Start All Applications & Shared Backend Concurrently
```bash
# Starts Backend (5001), Customer App (5173), Admin App (5174), and Dedicated KDS App (5175):
pnpm dev
```
Alternatively, run any service individually:
```bash
# Terminal 1: Shared Backend Server
pnpm server

# Terminal 2: Customer Mobile Ordering App
pnpm dev:customer

# Terminal 3: Restaurant Management Dashboard
pnpm dev:admin

# Terminal 4: Dedicated Kitchen Display System (KDS)
pnpm dev:kds
```

### Access URLs:
- **Customer Mobile App**: `http://localhost:5173`
- **Customer Table Menu (Table 02)**: `http://localhost:5173/menu/royal-spice?table=tb-rs-002`
- **Restaurant Admin Portal**: `http://localhost:5174/admin`
- **Dedicated Kitchen Display System (KDS - Orders Only)**: `http://localhost:5175`
- **Shared Backend API**: `http://localhost:5001/api`

### 📱 Scanning QR Codes from a Mobile Phone:
1. Ensure your mobile phone and this computer are connected to the **same Wi-Fi network**.
2. Open the Admin Dashboard -> **Tables & QR Codes** (`http://localhost:5174/admin/tables`).
3. Click **View QR Code** for any table (e.g. Table 01 or Table 02).
4. Notice that the QR code automatically encodes your local Wi-Fi LAN IP (e.g. `http://192.168.29.15:5173/menu/...`).
5. Scan the QR code directly using your phone's native camera app or Google Lens: it opens instantly on your mobile browser with no installation needed!
6. Kitchen staff can open the dedicated KDS on any tablet or iPad at `http://192.168.29.15:5175` to see **only active orders**!

---

## 🧪 Comprehensive Testing Workflow

Follow these steps to test the entire end-to-end lifecycle:

1. **Open the Admin Dashboard** (`http://localhost:5174/admin`).
   - Notice the top metric cards (Total Sales, Total Orders, Active Tables).
   - Ensure the audio chime button in the top header is enabled (`Sound Chime ON`).
2. **Go to Table Management & QR Codes** (`http://localhost:5174/admin/tables`).
   - Click **View QR Code** for **Table 02**.
   - Notice the rendered high-resolution QR code, the direct link, and the **Print Table Stand** card.
3. **Open the Customer App** (`http://localhost:5173`).
   - Click **Scan Dining Table QR** or navigate directly via:
     `http://localhost:5173/menu/royal-spice?table=tb-rs-002`
   - Notice that the table is verified on the server: a green badge displays `📍 Table 02 (Indoor Dining)`.
4. **Browse the Menu**:
   - Filter by **Pure Veg** or **Non-Veg**.
   - Switch between categories (**Starters**, **Biryani**, **Chinese**, **Desserts**).
   - Use the live search bar to search for `"Biryani"`.
5. **Add Items to the Cart**:
   - Add **Hyderabadi Chicken Dum Biryani** (`+` button).
   - Add **Paneer Tikka Angara**.
   - Add **Garlic Naan** (increase quantity to 2).
   - Notice the floating cart bar at the bottom showing items and total amount in Indian Rupees (₹).
6. **Customize & Place Order**:
   - Tap **View Cart**.
   - In **Cooking Instructions**, type: `"Make it medium spicy, extra lemon please"`.
   - Tap **Confirm & Place Order**.
7. **Verify Immediate Realtime Alert in Admin**:
   - Switch to the Admin Dashboard window (`http://localhost:5174/admin/orders`).
   - An incoming order notification chime rings via Web Audio API!
   - A banner alerts: `New Order ORD-XXXX from Table 02!`.
   - The order card displays all ordered dishes, quantities, and cooking instructions.
8. **Progress Through Kitchen Workflow**:
   - In the Admin Dashboard or Kitchen Display System (`/admin/kds`), click **Accept Order**.
   - Click **Start Cooking** (status moves to `Preparing`).
   - Switch to the customer tracking tab (`/order/:orderId`): observe that the step indicator updates to **Preparing** with the estimated preparation countdown without refreshing the page!
   - In Admin, click **Mark as Ready to Serve**: the customer page updates to **Ready to Serve**.
   - In Admin, click **Mark as Served**: celebratory confetti pops on the customer page!
9. **Multi-Tenant Isolation**:
   - In Admin, switch active restaurant to **Urban Bistro & Cafe** via the top dropdown.
   - Notice that the order feed and menus are completely isolated from Royal Spice Heritage.

---

## 🖨️ Table Stand Card Generation & Printing

Restaurant owners can generate and print table tent cards in seconds:
1. Navigate to **Admin Dashboard -> Tables & QR Codes** (`/admin/tables`).
2. Click **View QR Code** on any table.
3. Click **Print Stand**:
   - The browser opens the print dialog formatted for table stand card printing (`@media print`).
   - Contains high-resolution QR code, table number badge, restaurant logo, and scan instructions.
4. Click **Download PNG** to save the QR code image for custom graphic design.

---

## 🌐 Supabase Cloud Deployment Instructions

1. **Create a Supabase Project**:
   - Log into [supabase.com](https://supabase.com) and create a new project.
2. **Execute Database Migrations**:
   - Go to the **SQL Editor** in your Supabase dashboard.
   - Run the scripts in sequence:
     1. `supabase/migrations/01_initial_schema.sql`
     2. `supabase/migrations/02_functions_and_triggers.sql`
     3. `supabase/migrations/03_rls_policies.sql`
     4. (Optional) `supabase/seed.sql` for initial restaurant dishes and tables.
3. **Configure Environment Variables**:
   - Copy Project URL and Anon Public Key from **Project Settings -> API**.
   - Set in your production hosting platform (Vercel / Netlify):
     ```env
     VITE_SUPABASE_URL=https://your-project.supabase.co
     VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
     ```

---

## 🚢 Frontend Deployment (Vercel)

Deploy both applications to Vercel with ease:

### Deploy Customer App:
- **Root Directory**: `customer-app`
- **Build Command**: `pnpm build`
- **Output Directory**: `dist`
- **Environment Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

### Deploy Admin Dashboard:
- **Root Directory**: `admin-app`
- **Build Command**: `pnpm build`
- **Output Directory**: `dist`
- **Environment Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

---

## 🤝 Client Handover Package

When handing over to restaurant clients, provide:
1. **Admin Portal URL**: `https://admin.yourdomain.com` (or `http://localhost:5174/admin`)
2. **Initial Admin Credentials**:
   - **Role**: Restaurant Owner / Manager
   - **Login**: `manager@royalspiceheritage.com`
3. **Table QR Code Stands**:
   - Printable table tent cards generated via `/admin/tables`.
4. **Kitchen Tablet Setup**:
   - Mount a tablet in the kitchen and open `/admin/kds` in Fullscreen mode.

