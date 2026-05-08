# Grafana Maintenance App

App plugin for managing maintenance windows as Grafana annotations tagged with `maintenance`.

## Architecture

- Grafana App Plugin, React + TypeScript frontend.
- Go backend resource handler under `/api/plugins/greg00r-maintenance-app/resources`.
- Maintenance data is persisted as Grafana annotations with `time`, `timeEnd`, `tags`, and JSON metadata in `text`.
- Backend scheduler scans approved maintenance windows and sends due notifications. The frontend is never used as a scheduler.

## Local Development

Prerequisites: Node.js 18+, Go 1.22+, Mage, Docker.

```bash
npm install
npm run dev
mage -v build:linux
docker compose up --build
```

Open Grafana at `http://localhost:3000`, sign in with `admin/admin`, enable unsigned plugin loading, and open Apps > Maintenance.

## Important Verification Items

- `GF_PLUGIN_APP_CLIENT_SECRET` service account flow requires Grafana app plugin IAM/external service accounts and must be verified for the target Grafana edition/version.
- App plugin RBAC roles in this scaffold follow the current Grafana 11.6+ plugin tools shape; exact enforcement for backend resources should be verified in the deployment edition.
- Grafana OSS fallback should use basic org roles: Viewer = read, Editor = write, Admin = approve/admin. This is less granular than Enterprise/Cloud RBAC and must be enforced in backend code before production.
- Direct sending through Grafana Alerting contact points is marked `DO WERYFIKACJI`; this plugin uses backend webhooks/env-based contact references by default.
