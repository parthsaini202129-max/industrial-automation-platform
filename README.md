# Hybrid Industrial Automation Platform

A fresh, tenant-aware platform for lead generation, CRM operations, and factory automation workflows.

## Project status

- Repository initialized.
- Application scaffold and database migrations are the next implementation steps.
- No deployment, Supabase connection, PLC/SCADA integration, or production automation is claimed yet.

## Principles

- Free-tier-first; no paid resources without explicit approval.
- Tenant isolation enforced in PostgreSQL with Row Level Security (RLS).
- No hardcoded demo records or non-functional controls.
- Secrets stay server-side; browser code uses only public Supabase configuration.
- Features are reported as complete only after implementation and verification.

## Planned foundation

1. React + TypeScript + Vite application.
2. Supabase email authentication and company membership.
3. Working CRM lead creation, listing, editing, search, and status updates.
4. Tenant-scoped database schema and RLS policies.
5. PWA and Vercel-ready configuration.

See `docs/ARCHITECTURE.md` and `docs/IMPLEMENTATION_STATUS.md` as these are added.