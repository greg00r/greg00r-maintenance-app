# Permissions and Roles

Cel: opisać role, statusy i zasady autoryzacji.

## Role

- View: może wyświetlać maintenance.
- Edit: może tworzyć i edytować maintenance.
- Admin/Approver: może zatwierdzać, odrzucać, usuwać i zarządzać ustawieniami.

## RBAC actions

- `greg00r-maintenance-app.maintenance:read`
- `greg00r-maintenance-app.maintenance:write`
- `greg00r-maintenance-app.maintenance:approve`
- `greg00r-maintenance-app.maintenance:admin`

## Statusy

- `draft`: roboczy zapis.
- `pending_approval`: oczekuje na zatwierdzenie.
- `approved`: aktywny, domyślnie widoczny w kalendarzu.
- `rejected`: odrzucony.
- `completed`: zakończony.

## DO WERYFIKACJI

- `roles` w `plugin.json` w zastosowanym kształcie wymagają Grafana 11.6+.
- Egzekwowanie RBAC dla custom backend resource endpoints należy potwierdzić i uzupełnić przez `authlib/authz`.
