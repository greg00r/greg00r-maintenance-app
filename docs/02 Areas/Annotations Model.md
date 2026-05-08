# Annotations Model

Cel: opisać, jak maintenance jest mapowany na Grafana annotations.

## Annotation fields

- `time`: start jako epoch milliseconds.
- `timeEnd`: koniec jako epoch milliseconds.
- `tags`: tagi filtrowalne.
- `text`: JSON z metadanymi.

## Tagi

- `maintenance`
- `service:<slug-serwisu>`
- `env:<slug-srodowiska>`
- `location:<slug-lokalizacji>`
- `jira:<TICKET>`

Przykład: `maintenance`, `service:payments-api`, `env:prod`, `location:eu-west`, `jira:PAY-123`.

## Text JSON

```json
{
  "schema": "maintenance.greg00r/v1",
  "title": "payments-api maintenance (prod/eu-west)",
  "description": "Database upgrade",
  "maintenance": {
    "serviceName": "payments-api",
    "environment": "prod",
    "location": "eu-west",
    "jiraTicket": "PAY-123",
    "status": "pending_approval"
  }
}
```
