# Grafana Maintenance App - Technical Design

## 1. Podsumowanie architektury

Plugin `greg00r-maintenance-app` jest Grafana App Pluginem dla Grafana `11.6+`. Frontend React/TypeScript renderuje zakładkę `Maintenance`, listę, kalendarz i formularz. Backend Go udostępnia resource endpoints pod `/api/plugins/greg00r-maintenance-app/resources/*`, waliduje dane, zapisuje maintenance jako Grafana annotations z tagiem `maintenance` i uruchamia scheduler powiadomień.

Źródłem prawdy dla maintenance jest Grafana annotation:

- `time`: start w epoch milliseconds.
- `timeEnd`: koniec w epoch milliseconds.
- `tags`: `maintenance`, `service:*`, `env:*`, `location:*`, `jira:*`.
- `text`: JSON z pełnymi metadanymi maintenance.

## 2. Struktura katalogów pluginu

```text
greg00r-maintenance-app/
  plugin.json
  package.json
  tsconfig.json
  docker-compose.yml
  Magefile.go
  go.mod
  main.go
  README.md
  TECHNICAL_DESIGN.md
  img/logo.svg
  src/
    module.ts
    constants.ts
    components/
      MaintenanceCalendar.tsx
      MaintenanceForm.tsx
      MaintenanceList.tsx
    pages/
      MaintenanceApp.tsx
    services/
      maintenanceApi.ts
    types/
      maintenance.ts
    utils/
      maintenance.ts
  pkg/plugin/
    annotations.go
    models.go
    notifications.go
    plugin.go
    validation.go
  docs/
    00 MOC/Maintenance Plugin MOC.md
    01 Projects/Grafana Maintenance Plugin.md
    02 Areas/Architecture.md
    02 Areas/Permissions and Roles.md
    02 Areas/Annotations Model.md
    02 Areas/Notifications.md
    02 Areas/Contact Points.md
    02 Areas/UI and User Flows.md
    03 Resources/Grafana API Notes.md
    03 Resources/Data Model Reference.md
    03 Resources/Development Setup.md
    03 Resources/Testing Checklist.md
    04 Archives/Decisions Log.md
```

## 3. Model danych Maintenance

Model frontendowy jest w `src/types/maintenance.ts`, model backendowy w `pkg/plugin/models.go`.

Statusy:

- `draft`
- `pending_approval`
- `approved`
- `rejected`
- `completed`

Powiadomienia:

- `P1D`: 1 dzień przed.
- `PT1H`: 1 godzinę przed.
- `PT10M`: 10 minut przed.
- `END`: po zakończeniu.

## 4. Format annotation

Przykład payloadu do Grafana annotations API:

```json
{
  "time": 1767186000000,
  "timeEnd": 1767193200000,
  "tags": [
    "maintenance",
    "service:payments-api",
    "env:prod",
    "location:eu-west",
    "jira:PAY-123"
  ],
  "text": "{\"schema\":\"maintenance.greg00r/v1\",\"title\":\"payments-api maintenance (prod/eu-west)\",\"description\":\"Database upgrade\",\"maintenance\":{\"serviceName\":\"payments-api\",\"environment\":\"prod\",\"location\":\"eu-west\",\"jiraTicket\":\"PAY-123\",\"startTime\":\"2025-12-31T10:00:00Z\",\"endTime\":\"2025-12-31T12:00:00Z\",\"status\":\"pending_approval\",\"contactPoints\":[{\"id\":\"ops-slack\",\"name\":\"Ops Slack\",\"type\":\"slack\",\"target\":\"env:OPS_SLACK_WEBHOOK\"}],\"notificationMethod\":\"slack\",\"notificationRules\":[{\"offset\":\"P1D\",\"enabled\":true},{\"offset\":\"PT1H\",\"enabled\":true},{\"offset\":\"PT10M\",\"enabled\":true},{\"offset\":\"END\",\"enabled\":true}],\"audit\":[]}}"
}
```

## 5. Uprawnienia i statusy

`plugin.json` definiuje role:

- Maintenance Viewer: `greg00r-maintenance-app.maintenance:read`.
- Maintenance Editor: `read`, `write`.
- Maintenance Approver: `read`, `write`, `approve`, `admin`.

### Enterprise/Cloud RBAC i fallback OSS

W Grafana Enterprise i Grafana Cloud plugin powinien używać fine-grained RBAC dla app pluginów. Role z `plugin.json` są przypięte przez `grants` do podstawowych ról:

- `Viewer` -> Maintenance Viewer.
- `Editor` -> Maintenance Editor.
- `Admin` -> Maintenance Approver.

W Grafana OSS nie należy zakładać dostępności Enterprise RBAC. Fallback powinien mapować podstawowe role organizacyjne Grafany:

- Viewer: tylko podgląd.
- Editor: tworzenie i edycja, nowy maintenance trafia do `pending_approval`.
- Admin: approve/reject/delete/settings.

Ograniczenie fallbacku: podstawowe role OSS są mniej granularne niż RBAC Enterprise/Cloud. To znaczy, że nie da się w samym OSS nadać np. jednej osobie roli Approver bez zrobienia jej Adminem organizacji albo bez własnej, backendowej warstwy autoryzacji.

`DO WERYFIKACJI`: aktualny kształt RBAC dla app pluginów w dokumentacji Grafany wymaga Grafana `11.6+`. Egzekwowanie uprawnień w backend resource endpoints wymaga włączenia `externalServiceAccounts` i wdrożenia kontroli przez `authlib/authz`; scaffold opisuje architekturę i zabezpiecza na poziomie nav/include, ale produkcja powinna dodać twardy backend authz check. W OSS fallback musi być egzekwowany przez backend na podstawie roli organizacyjnej użytkownika, jeśli ta informacja jest dostępna w kontekście requestu pluginu.

## 6. Projekt UI

- `MaintenanceApp.tsx`: strona główna, filtry, przełącznik lista/kalendarz, obsługa błędów.
- `MaintenanceList.tsx`: tabela z akcjami edit/approve/reject/delete.
- `MaintenanceCalendar.tsx`: miesięczny kalendarz z przyciskami poprzedni/następny.
- `MaintenanceForm.tsx`: formularz z walidacją pól i contact pointów.

## 7. Przepływy

Tworzenie:

1. UI waliduje formularz.
2. Backend waliduje ponownie.
3. Backend ustawia `pending_approval`.
4. Backend zapisuje annotation.

Edycja:

1. UI wysyła `PUT /maintenance/:id`.
2. Backend aktualizuje metadane, tagi, `time`, `timeEnd`.
3. Audyt dostaje `updated`.

Zatwierdzanie:

1. Approver wywołuje `POST /maintenance/:id/approve`.
2. Status zmienia się na `approved`.
3. Kalendarz domyślnie pokazuje approved.

Usuwanie:

1. Admin/Approver wywołuje `DELETE /maintenance/:id`.
2. Backend usuwa annotation.

## 8. Powiadomienia i contact pointy

Frontend nie jest schedulerem. Backend co minutę sprawdza zatwierdzone maintenance i wysyła due notifications. Webhook/Slack/Teams są wysyłane przez HTTPS POST. Email i Grafana Alerting Contact Points są oznaczone jako `DO WERYFIKACJI`, bo nie zakładamy nieudokumentowanego API do wysyłki przez contact pointy Alertingu.

Sekrety nie trafiają do frontendu. Zalecany format referencji:

```json
{
  "id": "ops-slack",
  "name": "Ops Slack",
  "type": "slack",
  "target": "env:OPS_SLACK_WEBHOOK"
}
```

## 9-11. Kod i konfiguracja

Kod został wygenerowany w plikach repozytorium. Kluczowe pliki:

- `plugin.json`: metadata pluginu, nav include, backend, RBAC roles.
- `src/pages/MaintenanceApp.tsx`: główny widok.
- `src/components/MaintenanceForm.tsx`: formularz i walidacja UI.
- `src/services/maintenanceApi.ts`: klient resource API.
- `pkg/plugin/plugin.go`: backend routes i scheduler.
- `pkg/plugin/annotations.go`: encode/decode annotations.
- `pkg/plugin/notifications.go`: wysyłka powiadomień.

## 12. Uruchomienie lokalne

```bash
npm install
npm run dev
mage -v build:linux
docker compose up --build
```

Grafana: `http://localhost:3000`, login `admin`, hasło `admin`.

## 13. Ograniczenia i DO WERYFIKACJI

- Brak Node.js i Go w lokalnym środowisku uniemożliwił uruchomienie buildów w tej sesji.
- RBAC backend resources wymaga docelowej weryfikacji z `externalServiceAccounts` i `authlib/authz`.
- OSS fallback do Viewer/Editor/Admin jest zaprojektowany, ale wymaga twardego backend checku przed produkcją.
- Service account token `GF_PLUGIN_APP_CLIENT_SECRET` wymaga konfiguracji Grafany; fallback to `MAINTENANCE_GRAFANA_TOKEN`.
- W HA scheduler wymaga rozproszonego locka albo zewnętrznego workera, aby uniknąć podwójnych wysyłek.
- Integracja z Jira linkiem jest przykładowa w UI i powinna dostać konfigurowalny base URL.

## 14. Kolejne kroki produkcyjne

1. Dodać backend authz checks dla read/write/approve/admin.
2. Dodać stronę konfiguracji pluginu i bezpieczne ustawienia contact pointów.
3. Dodać testy jednostkowe walidacji i encode/decode annotation.
4. Dodać e2e testy w Grafanie.
5. Dodać distributed lock dla schedulera.
6. Podpisać plugin przed instalacją produkcyjną.

## 15. Dokumentacja Obsidian

Vault dokumentacji znajduje się w `docs/`. Główny punkt wejścia to `docs/00 MOC/Maintenance Plugin MOC.md`.

Instrukcja użycia w Obsidian:

1. Otwórz Obsidian.
2. Wybierz `Open folder as vault`.
3. Wskaż folder `docs`.
4. Otwórz `00 MOC/Maintenance Plugin MOC.md`.
