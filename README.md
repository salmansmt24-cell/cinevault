# CineVault

Next.js + Neon PostgreSQL foundation for a role-managed movie/drama catalog.

## Roles
- `super_admin`: full access; sole role allowed to manage team accounts and permissions.
- `admin`: content and category operations.
- `editor`: create/edit draft content and stream metadata.
- `manager`: review/publish/feature content and view reports.

## Required environment
- `DATABASE_URL`: Neon connection string (already configured in Vercel).
- `SUPER_ADMIN_EMAIL`: bootstrap owner email.
- `SESSION_SECRET`: random secret with at least 32 characters.
- `ADMIN_SETUP_KEY`: one-time initial setup secret.

## Database
Review and apply `db/migrations/001_initial_schema.sql` to the CineVault Neon production branch before running the app.

## Initial owner setup
After migration and environment variables are configured, send a POST request to `/api/auth/setup` with JSON `{ "email": "...", "name": "...", "password": "..." }` and header `x-admin-setup-key: <ADMIN_SETUP_KEY>`. This endpoint only works while the users table is empty and only for the configured Super Admin email. Never put the setup key or passwords in Git.
