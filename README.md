# Hybrid Industrial Automation Platform

**ForgeFlow** is a tenant-aware workspace for industrial lead generation and factory-service sales operations.

## Implemented application foundation

- React 19 + TypeScript + Vite frontend.
- Supabase email/password authentication.
- Company workspace creation and company switching.
- Industrial prospect CRM: create, list, search and pipeline status updates.
- Customer enquiries: create, list and status updates.
- Follow-up schedule: create, list and completion status updates.
- Industrial asset register: create, list and status tracking.
- Maintenance work orders: create, schedule, prioritize and track completion.
- Workspace overview with pipeline and follow-up metrics.
- Responsive UI and PWA manifest.
- GitHub Actions CI workflow for TypeScript and production build checks.

## Local development

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure the dedicated Supabase project in `.env.local`:

```env
VITE_SUPABASE_URL=https://rbpaafqzcuvrrkngjkft.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Use the publishable key only. Never place a service-role key or secret key in a VITE_ variable or browser bundle.

## Database

The dedicated Supabase project already has its tenant-aware CRM schema and seven recorded migrations, including a creator-read policy fix needed during initial workspace setup. The live schema includes profiles, companies, company_members, branches, leads, lead_contacts, enquiries, followups, activities, industrial_assets and maintenance_work_orders. All eleven public application tables were reported with RLS enabled.

The canonical database migration history is currently maintained in the connected Supabase project. Do not run the removed early bootstrap SQL against this project; it did not match the provisioned industrial schema. Keep future schema changes in timestamped Supabase CLI migrations and commit each migration to this repository.

See [supabase/README.md](supabase/README.md) for current database reference and [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) for verification status.

## Security principles

- Tenant data is protected by PostgreSQL RLS and membership checks.
- Browser code uses only Supabase URL and publishable key.
- No demo customer records or hardcoded leads.
- PLC/SCADA credentials and machine-control actions must remain in server-side services with explicit authorization and audit trails.
- Do not claim integrations as operational until tested against the actual factory equipment.

## Deployment status

Vercel project creation was attempted against the connected Hobby team, but Vercel returned HTTP 402 `resource_creation_blocked` because the team exceeded its fair-use limits. No deployment URL is claimed. The team owner must resolve the Vercel restriction before a Vercel project can be created.

No live PLC/SCADA, telemetry, alerting or machine-control integration is included in this initial CRM foundation.
