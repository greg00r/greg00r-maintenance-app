# Permissions and Roles

Cel: opisać role, statusy i zasady autoryzacji.

## Role

- View: może wyświetlać maintenance.
- Edit: może tworzyć i edytować maintenance.
- Admin/Approver: może zatwierdzać, odrzucać, usuwać i zarządzać ustawieniami.

## Enterprise/Cloud RBAC

W Grafana Enterprise i Grafana Cloud plugin używa fine-grained RBAC dla app pluginów. Role są zdefiniowane w `plugin.json` i przypięte do podstawowych ról przez `grants`:

- `Viewer` dostaje Maintenance Viewer.
- `Editor` dostaje Maintenance Editor.
- `Admin` dostaje Maintenance Approver.

Administrator Grafany może później zmieniać te przypisania bardziej granularnie.

## OSS fallback

W Grafana OSS nie zakładamy dostępności Enterprise RBAC. Fallback mapuje podstawowe role organizacji:

- Viewer: tylko podgląd.
- Editor: tworzenie i edycja, bez zatwierdzania.
- Admin: zatwierdzanie, odrzucanie, usuwanie i ustawienia.

Ograniczenie: OSS nie pozwala natywnie zrobić osobnej roli `Approver` niezależnej od `Admin` bez dodatkowej warstwy autoryzacji w backendzie pluginu.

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
- Backend powinien dodatkowo egzekwować fallback OSS przez podstawową rolę organizacyjną użytkownika, jeśli docelowa wersja SDK udostępnia ją w kontekście requestu.
