# Grafana API Notes

Cel: notatki o API Grafany używanym przez plugin.

## App plugin metadata

`plugin.json` definiuje `type: app`, `backend: true`, `executable`, `includes` i `roles`.

## Annotations API

Tworzenie annotation używa:

```http
POST /api/annotations
Content-Type: application/json
```

Payload używa `time`, `timeEnd`, `tags`, `text`.

## Backend resources

Backend app plugin udostępnia zasoby pod `/api/plugins/greg00r-maintenance-app/resources`.

## DO WERYFIKACJI

- Token backendu do wywołań `/api/annotations`.
- Zakres permissions wymagany do `annotations:create`, `annotations:read`, `annotations:write`, `annotations:delete`.
