# SmartHR — Smart HR System

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20SmartHR-F26B21?style=for-the-badge)](https://ahmedeltohamy1.github.io/SmartHR/)

A browser-based Human Resources platform that unifies people, time, leave, payroll and reporting in one workspace. Built with **plain HTML, CSS and ES2020 JavaScript** — no build step, no bundler, no framework.


> **Developer: Ahmed Eltohamy**  
> **Instructor: Dr. Ahmad Nagm**

---

## Highlights

- **6 capability areas** — employee records, attendance, leave & requests, payroll, talent and reports.
- **3 roles, one permission model** — Employee (self-service), HR Staff and Company Manager (privileged routes + oversight).
- **GPS & Face ID attendance** — two independent clock-in methods writing to the same attendance record.
- **Leave, service requests & overtime** — one tracked approval queue with a full audit trail.
- **Payroll runs & payslips** — allowances, overtime, insurance and tax with printable A4 payslips.
- **Bilingual & responsive** — Arabic RTL and English LTR, light/dark themes, from 360 px to 1920 px.
- **Optional SQLite backend** — a small Node.js 22 server can sync the same JSON document to a real database.

## Screenshots

| Dashboard | Attendance |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.jpg) | ![Attendance](docs/screenshots/attendance.jpg) |

| Payroll | Reports |
| --- | --- |
| ![Payroll](docs/screenshots/payroll.jpg) | ![Reports](docs/screenshots/reports.jpg) |

> The application UI is shown in Arabic (RTL). The same views are available in English.

## Try the demo

Open `index.html` in a browser, or double-click **`start.bat`**.  
You can also use the **[live demo on GitHub Pages](https://ahmedeltohamy1.github.io/SmartHR/)** directly.

| Role | Email | Password |
| --- | --- | --- |
| Company Manager | `manager@smarthr.co` | `demo1234` |
| HR Staff | `menna@smarthr.co` | `demo1234` |
| Employee | `ahmed.sayed@smarthr.co` | `demo1234` |

The demo opens with a seeded dataset: **28 employees, 9 departments, 4 branches, 4 shifts, 5 accounts, 8 leave requests and 11 service requests**.

## Run locally

**Static mode (default):** just open `index.html`. Data is stored in the browser's `localStorage`.

**With the optional API (Node.js 22+):**

```bash
node server/server.js
# Website : http://127.0.0.1:8787/
# API     : http://127.0.0.1:8787/api/db
```

The server exposes `GET /api/health`, `GET /api/db` and `PUT /api/db`, and persists the same JSON document to SQLite (`server/data/smarthr.db`). When the API is not reachable the client falls back to `localStorage` automatically.

## Deploy to GitHub Pages

The workflow in [`.github/workflows/pages.yml`](.github/workflows/pages.yml) publishes this folder to GitHub Pages on every push to `main`.

1. Create an empty repository on GitHub (for example `SmartHR`).
2. Push this project to the `main` branch.
3. In **Settings → Pages**, if prompted, set **Source** to **GitHub Actions**.
4. The site goes live at **https://ahmedeltohamy1.github.io/SmartHR/** (this project).

On GitHub Pages the optional Node API is not available, so the application runs fully in static mode with `localStorage`.

## Project structure

```text
.
├── index.html              # Single-page application shell
├── css/app.css             # Design system, themes and responsive layout
├── js/
│   ├── core.js             # Utilities, forms, modals and the /api/db sync layer
│   ├── data.js             # Seeded demo dataset
│   ├── auth.js             # Sessions, salted SHA-256 hashing and route guards
│   ├── charts.js           # Lightweight SVG charts
│   ├── app.js              # Router and shell
│   └── pages/              # Feature pages (employees, attendance, leaves, payroll, ...)
├── assets/fonts/           # Bundled Cairo font
├── server/                 # Optional Node.js 22 + SQLite API
├── docs/                   # Proposal, reports, documentation, SRS, presentation and screenshots
├── start.bat               # Convenience launcher
└── .github/workflows/      # GitHub Pages deployment
```

## Documentation

- [Smart HR System – Proposal](docs/Smart_HR_System_Proposal.pdf), 14-page project proposal.
- [Detailed Project Report – Web](docs/Detailed_Project_Report_Web.pdf), full project report for the web application.
- [Project Documentation](docs/Project_Documentation.pdf), 7-page project documentation.
- [Software Requirements Specification (SRS)](docs/SmartHR_SRS.pdf) — 34 functional requirements, 14 non-functional requirements and six system models (context, level-1 DFD, use case, class, sequence, collaboration).
- [Presentation](docs/SmartHR_Presentation_CF311.pdf) — 12-slide project overview.

## License

Developed for academic coursework at Innovation University. All rights reserved by the author.
