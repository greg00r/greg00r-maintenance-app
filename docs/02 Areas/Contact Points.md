# Contact Points

Cel: opisać contact pointy i przechowywanie sekretów.

## Model

```json
{
  "id": "ops-slack",
  "name": "Ops Slack",
  "type": "slack",
  "target": "env:OPS_SLACK_WEBHOOK"
}
```

## Walidacja

- Email musi mieć format adresu email.
- Webhook, Slack i Teams muszą używać HTTPS.
- Nazwa i typ są wymagane.

## Sekrety

Webhook URL i tokeny nie powinny być przechowywane jawnie w annotation ani w frontendzie. MVP wspiera referencje `env:SECRET_NAME`, które backend rozwiązuje po stronie serwera.
