# Tax Return Tracker

## Overview
A web application for an accounting practice to track tax returns for clients. Employees log in with their name and manage client records, track workflow progress through checkboxes, and monitor deadlines.

## Recent Changes
- 2026-02-22: Added batch delete with row selection, column visibility picker with localStorage persistence
- 2026-02-22: Added inline editing for Office/Assignee, pagination controls, dynamic offices, updated CSV import format
- 2026-02-20: Initial MVP built with full CRUD, CSV import, comprehensive filtering, access logging

## Project Architecture
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui components
- **Backend**: Express.js with RESTful API
- **Database**: PostgreSQL with Drizzle ORM
- **Routing**: wouter (frontend)
- **State**: @tanstack/react-query for server state, React context for auth

## Key Files
- `shared/schema.ts` - Database schema (clients, accessLogs, users tables)
- `server/routes.ts` - API endpoints (auth, CRUD, CSV import, access logs)
- `server/storage.ts` - Database storage layer
- `server/seed.ts` - Seed data (5 sample clients)
- `client/src/pages/login.tsx` - Login page
- `client/src/pages/dashboard.tsx` - Main dashboard with client table, inline editing, pagination
- `client/src/components/inline-edit-cell.tsx` - Reusable inline edit component with dropdown
- `client/src/components/client-form-dialog.tsx` - Add/edit client form (dynamic offices)
- `client/src/components/csv-import-dialog.tsx` - CSV import dialog
- `client/src/components/filter-panel.tsx` - Comprehensive filter panel (dynamic offices/assignees)
- `client/src/components/delete-confirm-dialog.tsx` - Delete confirmation
- `client/src/lib/auth.tsx` - Auth context (session-based, name only)

## API Routes
- POST /api/auth/login - Log in with assignee name
- GET /api/clients - List all clients
- POST /api/clients - Create client
- PATCH /api/clients/:id - Update client
- DELETE /api/clients/:id - Delete client
- POST /api/clients/import - CSV import (multipart form)
- GET /api/access-logs - Get login history

## CSV Format
Headers: Code, Client, Email, Office, NI Number, Assignee, Dealine (note typo in header)
Dates: DD/MM/YYYY format, converted to YYYY-MM-DD internally
Placeholders: #N/A and 0 values treated as empty strings

## Offices
Dynamic - extracted from existing client data (no hardcoded list)
