# Testovací prostředí Church Member App

Testovací provoz používá samostatný projekt Compose `church-member-staging`, vlastní PostgreSQL a vlastní datový svazek. Databáze nemá port dostupný z hostitelského systému. Web naslouchá pouze na místním rozhraní VPS. Pozvaní lidé mají používat zkušební údaje.

## Spuštění

1. V samostatném adresáři s kopií repozitáře zkopírujte `deploy/staging.env.example` do `.env.staging`. Soubor zpřístupněte jen vlastníkovi a nastavte `STAGING_DB_PASSWORD` na výstup `openssl rand -hex 24`.
2. Nastavte volný `STAGING_PORT` (výchozí 3301) a `STAGING_ORIGIN` na veřejnou HTTPS adresu ukázky. Nastavte údaje SMTP poskytovatele a ověřeného odesílatele. Bez SMTP se obnova hesla e-mailem nezpřístupní.
3. Spusťte testovací projekt. Migrace se provedou proti jeho vlastní databázi.

   ```sh
   docker compose --env-file .env.staging -f compose.staging.yaml up -d --build
   ```

4. Přidejte v existující reverzní proxy samostatný HTTPS virtuální host pro doménu ukázky. Směrujte ho jen na `127.0.0.1` a zvolený port. Proxy předává původní hlavičku `Host` a informaci o HTTPS a omezuje četnost požadavků na přihlášení a obnovu hesla.
5. Vytvořte **jednou** ukázkový sbor a první pozvánku správce. Použijte vlastní e-mail místo ukázkové adresy.

   ```sh
   docker compose --env-file .env.staging -f compose.staging.yaml exec app \
     npm run bootstrap -- "Ukázkový sbor" tester@example.org
   ```

6. Správce si založí účet na stránce registrace s vygenerovaným kódem. Další pozvánky vytvoří v sekci **Správa**. Tester si pak přes **Zapomněli jste heslo?** vyžádá jednorázový odkaz s platností 30 minut. Po změně hesla se předchozí relace odhlásí.

U existujícího testovacího prostředí používejte stejný název projektu a svazek. Zastavení pomocí `docker compose --env-file .env.staging -f compose.staging.yaml down` svazek s účty a výsledky zachová.

## Souběh s existujícím webem a PostgreSQL

Existující web může zůstat na své adrese. Pro aplikaci použijte samostatnou
subdoménu a v reverzní proxy ji směrujte na port aplikace, například 3301.
Před spuštěním ověřte, že port není obsazený.

Hostitelská PostgreSQL 14 a PostgreSQL 17 ve stagingu mohou běžet souběžně.
Compose neposílá databázový port na hostitele. Pokud provozujete obě verze
přímo na hostiteli, použijte oddělené datové adresáře a porty, například
5432 a 5433. Pro stávající databázi PostgreSQL 14 vyžaduje přímé nasazení
vlastní databázi a roli pro aplikaci a ověřenou migraci nad testovací kopií.

Před použitím reálných údajů nastavte HTTPS, SMTP, zálohování s ověřenou
obnovou a omezení přístupu k databázi. Po prvním sestavení zkontrolujte
volné místo a spotřebu paměti při souběhu s ostatními službami.
