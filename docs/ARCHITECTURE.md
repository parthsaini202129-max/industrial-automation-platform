# Architecture

## Web application

- React 19 + TypeScript + Vite.
- Supabase JS client is initialized only when the public project URL and publishable key are configured.
- Email/password authentication uses Supabase Auth.
- UI pages: workspace overview, industrial leads, enquiries and follow-up schedule.
- CRM writes go directly to Supabase Data API and are constrained by PostgreSQL RLS.

## Tenant model

- A company is the tenant/workspace.
- `company_members` records user membership and role.
- Companies are created with `created_by = auth.uid()`; the initial owner membership is added under the database's initial-owner policy.
- Every lead, enquiry and follow-up record carries `company_id`.
- Client queries filter by selected company for usability; database RLS is the security boundary.

## Current database

Dedicated Supabase project: `industrial-automation-platform` (Mumbai / ap-south-1).

Existing tables:
- `profiles`
- `companies`
- `company_members`
- `branches`
- `leads`
- `lead_contacts`
- `enquiries`
- `followups`
- `activities`

Three migrations are recorded in the live database. The database advisor returned no security or health findings during the last inspection. The performance advisor returned informational unused-index findings; no index was dropped.

## Security boundaries

- RLS is enabled on the nine public application tables.
- Membership and role checks are enforced by policies and helper functions in a non-exposed `private` schema.
- The browser only receives the Supabase URL and publishable key.
- Never place service-role keys, machine credentials, vendor API secrets or industrial network credentials in frontend environment variables.
- PLC/SCADA communication, device command execution and third-party integrations must be implemented in authenticated server-side services with allowlists, audit logs, safety interlocks and explicit operator authorization.

## Deployment

Vite output is compatible with static hosting. Vercel project creation is currently blocked by the connected Hobby team's fair-use restriction (HTTP 402). No deployment is live yet.

## Next engineering stages

1. Commit canonical database migrations and automated RLS tests.
2. Run CI typecheck/build and resolve all failures.
3. Verify signup, login, workspace creation and CRM CRUD with real authenticated accounts.
4. Test cross-tenant isolation with two separate users.
5. Resume Vercel deployment after the team restriction is resolved.
6. Design the factory integration gateway and device-specific tests before enabling any machine-control capability.
