# Notifications

Cel: opisać architekturę powiadomień.

## Reguły

- `P1D`: 1 dzień przed startem.
- `PT1H`: 1 godzinę przed startem.
- `PT10M`: 10 minut przed startem.
- `END`: po zakończeniu maintenance.

## Scheduler

Backend co minutę pobiera approved maintenance i sprawdza, czy reguły są due. Po wysłaniu zapisuje `sentAt` w regule oraz event `notification_sent` w audycie.

## DO WERYFIKACJI

- Stabilne API do wysyłki przez Grafana Alerting Contact Points nie jest założone w MVP.
- Dla HA trzeba zastąpić prostą pętlę backendową blokadą rozproszoną albo zewnętrznym workerem.
