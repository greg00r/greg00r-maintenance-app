# Grafana Maintenance Plugin

Cel: opis projektu, zakresu MVP i kryteriów gotowości.

## Zakres

Plugin dodaje zakładkę `Maintenance` w Grafanie. Umożliwia tworzenie, listowanie, edycję, zatwierdzanie, odrzucanie i usuwanie okien serwisowych zapisanych jako annotations z tagiem `maintenance`.

## MVP

- Widok listy i kalendarza.
- Formularz z walidacją pól serwis, środowisko, lokalizacja, Jira, czas start/koniec, opis, contact pointy i reguły powiadomień.
- Statusy `draft`, `pending_approval`, `approved`, `rejected`, `completed`.
- Backend scheduler dla powiadomień.
- Audyt w metadanych annotation.

## Linki

- [[Architecture]]
- [[Testing Checklist]]
- [[Decisions Log]]
