# Bajaj Auto — Employee Vehicle Discount Portal

A full-stack internal web portal for Bajaj Auto employees to generate and download their vehicle purchase discount letters, with automatic SharePoint submission for the CDMS team.

---

## Project Structure

```
bajaj-vehicle-portal/
├── client/                  ← React + Vite frontend
│   ├── src/
│   │   ├── components/      ← Navbar, ProtectedRoute
│   │   ├── pages/           ← Login, Dashboard, History, Admin
│   │   ├── hooks/           ← useAuth (auth context)
│   │   ├── utils/           ← api.js (axios instance)
│   │   ├── App.jsx          ← Routes
│   │   ├── main.jsx         ← Entry point
│   │   └── index.css        ← Global styles
│   ├── index.html
│   └── vite.config.js       ← Dev proxy → localhost:4000
│
├── server/                  ← Node.js + Express backend
│   ├── routes/
│   │   ├── auth.js          ← POST /api/auth/login, GET /api/auth/me
│   │   ├── letters.js       ← GET/POST /api/letters/*
│   │   └── admin.js         ← GET /api/admin/* (admin only)
│   ├── middleware/
│   │   └── authMiddleware.js ← JWT + admin guards
│   ├── db/
│   │   ├── database.js      ← lowdb setup + seed
│   │   └── data.json        ← Auto-created JSON database
│   ├── services/
│   │   ├── pdfService.js    ← pdf-lib letter generation
│   │   └── sharepointService.js ← Microsoft Graph API upload
│   ├── index.js             ← Express app entry
│   └── .env                 ← Secrets (never commit this)
│
├── docs/
│   └── Bajaj_Vehicle_Portal_PRD.docx
└── README.md
```

---

## Quick Start

### Prerequisites
- Node.js 18+
- npm 9+

### 1. Start the backend server

```bash
cd server
npm install
node index.js
```

Server runs on **http://localhost:4000**

On first run it seeds these mock accounts:
| Role     | Employee ID | Password     |
|----------|-------------|--------------|
| Employee | 118687      | password123  |
| Employee | 102345      | password123  |
| Admin    | 100001      | admin123     |

### 2. Start the frontend

```bash
cd client
npm install
npm run dev
```

Frontend runs on **http://localhost:5173**
Vite proxies `/api/*` → `localhost:4000` automatically.

---

## API Endpoints

| Method | Endpoint                    | Auth         | Description                        |
|--------|-----------------------------|--------------|------------------------------------|
| POST   | /api/auth/login             | None         | Login → returns JWT                |
| GET    | /api/auth/me                | JWT          | Get current employee profile       |
| GET    | /api/letters/eligibility    | JWT          | Check if eligible this month       |
| GET    | /api/letters/history        | JWT          | This employee's letter history     |
| POST   | /api/letters/generate       | JWT          | Generate PDF + SharePoint upload   |
| GET    | /api/admin/letters          | JWT + Admin  | All letters across all employees   |
| GET    | /api/admin/letters/export   | JWT + Admin  | CSV export                         |
| GET    | /api/admin/employees        | JWT + Admin  | All employee records               |
| POST   | /api/admin/reset/:empId     | JWT + Admin  | Reset monthly count for employee   |

---

## Environment Variables (server/.env)

```env
PORT=4000
JWT_SECRET=change_this_to_something_long_and_random

# SharePoint — fill in Week 2 (see README below)
SHAREPOINT_TENANT_ID=your-tenant-id
SHAREPOINT_CLIENT_ID=your-client-id
SHAREPOINT_CLIENT_SECRET=your-client-secret
SHAREPOINT_SITE_ID=your-site-id
SHAREPOINT_FOLDER=DiscountLetters

# Set to 'true' once creds are configured
SHAREPOINT_ENABLED=false
```

---

## What To Do Next

### Week 1 — Verify everything works
1. Start server and client as above
2. Log in as employee `118687` / `password123`
3. Fill the form and click **Generate & download letter**
4. Verify the PDF downloads and opens correctly
5. Check `server/db/data.json` — the record should appear with `sharepoint_status: "mock_success"`
6. Log in as admin `100001` / `admin123` and verify the Admin dashboard shows the request

### Week 2 — Wire up SharePoint
1. **Ask IT** to create a SharePoint site:
   `https://yourcompany.sharepoint.com/sites/EmployeeVehicleLetters`
2. **Ask Azure admin** to register an app in Azure AD:
   - Name: `VehicleLetterPortal`
   - API Permissions: `Microsoft Graph → Application → Files.ReadWrite.All + Sites.ReadWrite.All`
   - Grant admin consent
   - Create a Client Secret → copy it immediately
3. Get your **Site ID**:
   Visit in browser (logged in as admin):
   `https://graph.microsoft.com/v1.0/sites/yourcompany.sharepoint.com:/sites/EmployeeVehicleLetters`
   Or use [Graph Explorer](https://developer.microsoft.com/graph/graph-explorer)
4. Update `server/.env` with all four values and set `SHAREPOINT_ENABLED=true`
5. Restart the server, generate a test letter, verify it appears in SharePoint under
   `DiscountLetters/2026/April/`

### Week 3 — Authentication upgrade
**Option A — Azure AD SSO** (employees with company email)
- Install `@azure/msal-browser` in client
- Replace mock login form with MSAL `loginPopup()`
- Validate Azure token server-side and issue your own JWT

**Option B — Aadhaar OTP** (universal, no company email needed)
- Integrate a UIDAI AUA/KUA licensed partner: Digio, Signzy, or Aadhaar Bridge
- Replace mock login with Aadhaar number + OTP flow
- Link Aadhaar to Employee ID in the employees table

**Option C — Hybrid** (recommended)
- Azure AD for employees who have company email
- Aadhaar OTP as fallback for field/factory employees

### Week 4 — QA & Deployment

## Vercel Deployment

This repo is configured for Vercel from the project root.

Vercel settings:
- Framework Preset: Other
- Install Command: `npm install && npm install --prefix client && npm install --prefix server`
- Build Command: `npm run build`
- Output Directory: `client/dist`

Required environment variables:

```env
JWT_SECRET=use_a_long_random_secret
SHAREPOINT_ENABLED=false
```

Optional environment variables:

```env
CLIENT_ORIGIN=https://your-production-domain.vercel.app
SHAREPOINT_TENANT_ID=your-tenant-id
SHAREPOINT_CLIENT_ID=your-client-id
SHAREPOINT_CLIENT_SECRET=your-client-secret
SHAREPOINT_SITE_ID=your-site-id
SHAREPOINT_FOLDER=DiscountLetters
```

Notes:
- The React app is served from `client/dist`.
- API requests under `/api/*` are routed to the Express app through `api/index.js`.
- The current lowdb JSON database uses `/tmp` on Vercel. That is fine for a demo, but it is ephemeral serverless storage. Use a hosted database before production if letter history, admin resets, and real employee records must persist.
- Add variables in Vercel Project Settings, not in `server/.env`.

**Backend deployment options:**
- Azure App Service (recommended — same tenant as SharePoint)
- Internal company server with Node.js

**Frontend deployment options:**
- Azure Static Web Apps
- Internal NGINX/Apache server
- Serve from the Express backend: `app.use(express.static('../client/dist'))`

**Pre-go-live checklist:**
- [ ] HTTPS enabled (mandatory)
- [ ] `JWT_SECRET` is a long random string (not the default)
- [ ] `server/db/data.json` seeded with real employee data from HRMS export
- [ ] SharePoint upload tested end-to-end
- [ ] Admin account password changed from `admin123`
- [ ] `.env` is in `.gitignore` and never committed
- [ ] UAT done with 5–10 pilot employees

---

## Adding Real Employees

To seed employees from an HRMS export, edit `server/db/database.js` and replace the hardcoded array with a loop over your CSV/JSON data. Use `bcryptjs.hashSync(password, 10)` for each password.

Or add a one-time migration script:

```js
// server/scripts/importEmployees.js
const bcrypt = require('bcryptjs');
const { initDB, getDB } = require('../db/database');
const employees = require('./employees_export.json'); // your HRMS export

initDB();
const db = getDB();
employees.forEach(emp => {
  db.get('employees').push({
    ...emp,
    password_hash: bcrypt.hashSync(emp.emp_id, 10), // default password = emp ID
    role: 'employee',
    created_at: new Date().toISOString()
  }).write();
});
console.log(`Imported ${employees.length} employees`);
```

---

## Key Contacts

| What                     | Who                                      |
|--------------------------|------------------------------------------|
| SharePoint site creation | SharePoint / IT Admin                    |
| Azure App Registration   | Azure / IT Admin                         |
| BACL loan queries        | bharatrahane@bajajautocredit.com         |
| Employee Helpdesk        | +91-7219821111                           |
| CDMS team alignment      | CDMS POC (confirm folder structure)      |

---

*Bajaj Auto Ltd — Confidential — Internal Use Only*
