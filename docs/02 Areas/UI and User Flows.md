# UI and User Flows

Cel: opisać widoki i przepływy użytkownika.

## Widoki

- Lista: filtrowanie po serwisie, środowisku, lokalizacji, Jira, statusie i zakresie dat.
- Kalendarz: przechodzenie miesiąc w przód i w tył, domyślnie tylko approved.
- Formularz: tworzenie i edycja.

## Tworzenie

1. Użytkownik klika `Nowy maintenance`.
2. Wypełnia pola i contact pointy.
3. Frontend waliduje dane.
4. Backend powtarza walidację.
5. Annotation powstaje ze statusem `pending_approval`.

## Zatwierdzanie

Approver używa akcji zatwierdź albo odrzuć na liście. Status i audyt są aktualizowane w annotation.
