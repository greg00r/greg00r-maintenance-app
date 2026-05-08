# Data Model Reference

Cel: referencja pól modelu maintenance.

## MaintenanceWindow

- `id`: id annotation.
- `serviceName`: nazwa serwisu.
- `environment`: środowisko.
- `location`: lokalizacja.
- `jiraTicket`: symbol Jira, np. `PROJ-123`.
- `startTime`: ISO/RFC3339.
- `endTime`: ISO/RFC3339.
- `description`: opcjonalny opis.
- `status`: status workflow.
- `contactPoints`: lista referencji.
- `notificationMethod`: preferowany typ powiadomienia.
- `notificationRules`: reguły terminów wysyłki.
- `audit`: historia operacji.

## AuditEvent

- `action`: typ zdarzenia.
- `at`: czas ISO/RFC3339.
- `by`: login użytkownika albo `backend-scheduler`.
- `note`: opcjonalny komentarz.
