# Testing Checklist

Cel: lista testów funkcjonalnych i technicznych.

## Frontend

- Formularz blokuje pusty serwis, środowisko i lokalizację.
- Jira akceptuje `PROJ-123`, odrzuca URL.
- Koniec musi być po starcie.
- Contact point webhook wymaga HTTPS.
- Lista filtruje po statusie, Jira, środowisku i lokalizacji.
- Kalendarz przechodzi miesiąc w przód i w tył.

## Backend

- `POST /maintenance` tworzy annotation z tagiem `maintenance`.
- `PUT /maintenance/:id` aktualizuje annotation.
- `POST /maintenance/:id/approve` ustawia `approved` i audyt.
- `POST /maintenance/:id/reject` zapisuje powód odrzucenia.
- `DELETE /maintenance/:id` usuwa annotation.
