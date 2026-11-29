# Hybrid Industrial Automation Platform

A fresh, tenant-aware platform for lead generation, CRM operations, and factory automation workflows. The initial application is branded **ForgeFlow**.

## Current foundation

- React + TypeScript + Vite frontend.
- Supabase email/password authentication.
- Company workspace creation.
- CRM lead creation, listing, search, and pipeline status updates.
- Tenant-scoped PostgreSQL schema and Row Level Security bootstrap SQL.
- Vercel-compatible static frontend structure and PWA manifest.

## Local development

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set the following in `.env.local` using a dedicated Supabase project:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Never put a Supabase service-role key or secret key in a VITE_ variable or browser bundle.

## Database setup

Review `supabase/schema.sql` first. It is a bootstrap SQL source, not yet a CLI-generated migration. With the Supabase CLI installed and linked to the intended dedicated project:

```bash
supabase migration new initial_crm
```

Copy the reviewed SQL from `supabase/schema.sql` into the timestamped migration file created by the CLI, then review and apply it to the dedicated project. Do not apply it to another project. Verify RLS and tenant isolation before using real customer data.

## Security and implementation principles

- Free-tier-first; no paid resources without explicit approval.
- RLS enabled on each application table in the exposed public schema.
- Policies check authenticated identity and tenant membership; authenticated role alone is not authorization.
- No hardcoded demo records.
- No secrets in the browser.
- Features are reported as complete only after implementation and verification.

## Project status

See [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

The GitHub repository contains the initial source foundation. Dependency installation, production build, database migration application, end-to-end tests, and deployment have not yet been verified. No live PLC/SCADA, factory telemetry, alerting, or production automation integration is claimed.
