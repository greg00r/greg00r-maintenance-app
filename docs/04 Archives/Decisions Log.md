# Decisions Log

Cel: zapis decyzji projektowych.

## 2026-05-08: Maintenance jako annotations

Decyzja: maintenance jest zapisywany jako Grafana annotation z tagiem `maintenance`.

Uzasadnienie: Grafana ma natywny model annotations z `time`, `timeEnd`, `tags` i wizualizacją na dashboardach.

## 2026-05-08: JSON metadata w `text`

Decyzja: pełny model maintenance trafia do pola `text` jako JSON ze schemą `maintenance.greg00r/v1`.

Uzasadnienie: annotations API nie zapewnia stabilnych custom fields dla takiego modelu.

## 2026-05-08: Backend plugin wymagany

Decyzja: plugin ma backend.

Uzasadnienie: scheduler, sekrety i centralna walidacja nie powinny działać po stronie frontendu.

## 2026-05-08: Contact pointy jako referencje

Decyzja: annotation przechowuje tylko referencje i typy contact pointów.

Uzasadnienie: webhook URL i tokeny nie mogą być jawne w frontendzie ani w metadanych annotation.
