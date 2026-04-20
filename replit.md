# Workspace

## Overview

PharmaCare — a full pharmacy management system. pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5 + express-session (session-based auth)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec → React Query hooks)
- **Frontend**: React + Vite + Tailwind CSS v4 + Recharts + Wouter
- **Build**: esbuild (CJS bundle for API server)

## Architecture

```
artifacts/
  api-server/     — Express API (port 8080), session auth, all routes
  pharmacy/       — React frontend (port varies, proxies /api to 8080)
lib/
  api-spec/       — openapi.yaml (source of truth)
  api-zod/        — generated Zod schemas from openapi.yaml
  api-client-react/ — generated React Query hooks from openapi.yaml
  db/             — Drizzle schema + migrations
```

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/db run seed` — seed demo data

## Features Implemented

- **Auth**: Session-based login/logout, roles: admin/manager/cashier
- **Dashboard**: KPI cards, 30-day sales trend chart, category breakdown pie, top products, alerts
- **POS**: Cart system, barcode scanning, item + order discounts, cash/card/mobile payment, receipt dialog
- **Sales History**: List with date filters, detail view, void sale with inventory restoration
- **Products**: Full CRUD, categories, barcode, cost/selling price, stock levels, expiry dates, prescription flag
- **Inventory Movements**: Track stock_in/out/adjustment/return/sale, with before/after quantities
- **Alerts**: Expiry alerts (expired/critical/warning), low stock alerts
- **Suppliers**: Full CRUD with contact info
- **Branches**: Full CRUD, multi-branch support
- **Users**: Full CRUD, role assignment, branch assignment
- **Role-Based Access**: Admin sees all; manager sees ops; cashier sees POS/sales/dashboard

## Demo Credentials

- admin / admin123
- manager / manager123
- cashier / cashier123

## API Client Pattern

Query hooks use `useQuery(getXQueryOptions(params))` pattern.
Mutation hooks use `useCreateX()`, `useUpdateX()`, `useDeleteX()` pattern.
Session cookies auto-sent via `credentials: "include"` in custom-fetch.
