# Development Setup

Cel: instrukcja lokalnego uruchomienia.

## Wymagania

- Node.js 18+
- Go 1.22+
- Mage
- Docker

## Komendy

```bash
npm install
npm run dev
mage -v build:linux
docker compose up --build
```

Grafana: `http://localhost:3000`, login `admin`, hasło `admin`.

## Zmienne środowiskowe

- `MAINTENANCE_GRAFANA_URL`
- `MAINTENANCE_GRAFANA_TOKEN`
- `MAINTENANCE_CONTACT_POINTS_JSON`
