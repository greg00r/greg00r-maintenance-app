# Architecture

Cel: techniczny opis architektury pluginu.

## Komponenty

- Frontend: React + TypeScript, Grafana UI.
- Backend: Go app plugin backend z `CallResource`.
- Storage: Grafana annotations API.
- Scheduler: pętla backendowa uruchamiana co minutę.
- Contact points: referencje w maintenance, sekrety po stronie backendu.

## Przepływ danych

1. Użytkownik zapisuje formularz w UI.
2. Frontend woła `/api/plugins/greg00r-maintenance-app/resources/maintenance`.
3. Backend waliduje payload.
4. Backend zapisuje annotation w Grafanie przez `/api/annotations`.
5. Lista i kalendarz pobierają annotations z tagiem `maintenance`.

## Dlaczego backend jest wymagany

Frontend nie może być schedulerem, bo działa tylko w aktywnej sesji użytkownika. Backend działa po stronie serwera Grafany, może wykonywać cykliczne zadania, ukrywać sekrety i centralizować walidację.

## DO WERYFIKACJI

- Czy docelowa Grafana ma włączone app plugin service accounts.
- Czy backend może dostać token z `GF_PLUGIN_APP_CLIENT_SECRET`, czy potrzebny będzie `MAINTENANCE_GRAFANA_TOKEN`.
