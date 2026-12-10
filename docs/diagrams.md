# UML a datový model

## UML sekvenční diagram registrace

Pozvánka už existuje a člen má její kód. Registrace používá e-mail a roli z procesu pozvání. Úspěšné vytvoření účtu spotřebuje pozvánku.

```mermaid
sequenceDiagram
    actor Member as Pozvaný člen
    participant App as Next.js
    participant DB as PostgreSQL

    Member->>App: Odešle jméno, e-mail, kód a heslo
    App->>DB: Vyhledá platnou pozvánku podle otisku kódu a e-mailu
    alt Pozvánka chybí nebo vypršela
        App-->>Member: Zobrazí chybu
    else Pozvánka je platná
        App->>App: Vytvoří hash hesla
        App->>DB: V jedné transakci spotřebuje pozvánku a založí účet s její rolí
        alt Transakce uspěla
            App->>DB: Uloží otisk tokenu relace
            App-->>Member: Nastaví cookie a přesměruje na přehled
        else Pozvánka už byla použita nebo účet existuje
            App-->>Member: Zobrazí chybu
        end
    end
```

[Implementace registrace](../src/app/actions.ts)

## Vztahy v databázi

```mermaid
erDiagram
    Church ||--o{ Member : sdruzuje
    Church ||--o{ Invitation : ma
    Member ||--o{ Session : ma
    Member ||--o| PasswordReset : ma
    Member ||--o{ Attempt : vyplnuje
    InstrumentVersion ||--o{ Attempt : urcuje
    Church ||--o{ Campaign : porada
    InstrumentVersion ||--o{ Campaign : urcuje
    Campaign ||--o{ SurveyResponse : sbira
```

- `Attempt` ukládá odpovědi a výsledek člena. Odkazuje na konkrétní verzi dotazníku.
- `SurveyResponse` patří ke starším anonymním kampaním. Nemá vazbu na člena.
- `LoginThrottle` eviduje omezení přihlášení samostatně, bez vazby na ostatní tabulky.

[Přesná pole, indexy a omezení v Prisma schématu](../prisma/schema.prisma)
