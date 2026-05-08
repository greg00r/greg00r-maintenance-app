# Maintenance Plugin MOC

Cel: główna mapa dokumentacji pluginu Grafana Maintenance App.

## Sugerowana kolejność czytania

1. [[Grafana Maintenance Plugin]]
2. [[Architecture]]
3. [[Annotations Model]]
4. [[Permissions and Roles]]
5. [[UI and User Flows]]
6. [[Notifications]]
7. [[Contact Points]]
8. [[Development Setup]]
9. [[Testing Checklist]]
10. [[Decisions Log]]

## Najważniejsze obszary

- Projekt: [[Grafana Maintenance Plugin]]
- Architektura: [[Architecture]]
- Model annotation: [[Annotations Model]]
- Role i statusy: [[Permissions and Roles]]
- Powiadomienia: [[Notifications]]
- Contact pointy: [[Contact Points]]
- Notatki API Grafany: [[Grafana API Notes]]
- Referencja modelu danych: [[Data Model Reference]]

## DO WERYFIKACJI

- Docelowa wersja Grafany: scaffold zakłada Grafana `11.6+`.
- Backend service account przez `GF_PLUGIN_APP_CLIENT_SECRET` wymaga potwierdzenia w docelowej instalacji.
- Bezpośrednia wysyłka przez Grafana Alerting Contact Points nie jest traktowana jako stabilne API pluginowe w MVP.
