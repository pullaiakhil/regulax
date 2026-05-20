# RegulaX AI

An autonomous compliance command center for Indian banking — manage RBI circulars, AML rules, KYC updates, audit tasks, branch risk, proofs, and AI-powered reporting from a single premium dashboard.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/regulax run dev` — run the frontend (port 20923)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, Framer Motion, Recharts, wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all contracts)
- `lib/db/src/schema/` — Drizzle table definitions (regulations, branches, tasks, proofs, reports, ai_messages)
- `artifacts/api-server/src/routes/` — Express route handlers (dashboard, regulations, tasks, branches, proofs, reports, ai)
- `artifacts/regulax/src/pages/` — Frontend pages (login, dashboard, regulations, tasks, branches, proofs, reports, ai, settings)
- `artifacts/regulax/src/components/layout/` — AppLayout, Sidebar, TopNav
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — Generated Zod validation schemas (do not edit)

## Architecture decisions

- OpenAPI-first: all API contracts defined in `openapi.yaml`, client hooks and Zod schemas are auto-generated via Orval
- Route handlers are split by domain (dashboard, regulations, tasks, branches, proofs, reports, ai)
- Dashboard metrics are computed on-the-fly from DB aggregates — no separate metrics table
- AI assistant uses rule-based compliance responses (RBI/AML/KYC context-aware) — ready for Gemini/OpenAI integration
- Affected teams on regulations stored as `text[]` in PostgreSQL

## Product

- Login landing page with animated background and RegulaX AI branding
- Main dashboard with compliance score, trend chart (Recharts), AI suggestions, and activity feed
- Regulations management with RBI/AML/KYC source tags, risk levels, and deadline tracking
- Kanban task board with 5 columns (Pending, In Progress, Waiting Proof, Completed, Escalated)
- Branch risk map with color-coded risk cards (safe/pending/critical) and compliance scores
- Proof center for uploading and managing compliance evidence
- Report generation (Audit Pack, Branch Report, Monthly Report, Executive Report)
- AI Assistant chat interface with context-aware compliance guidance
- Settings panel

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `/regulations/summary` and `/tasks/kanban` are fixed-path routes — must be registered BEFORE `/:id` param routes in Express to avoid shadowing
- Run `pnpm --filter @workspace/api-spec run codegen` after any spec change before touching frontend or backend
- Seed data is idempotent (uses `ON CONFLICT DO NOTHING`)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
