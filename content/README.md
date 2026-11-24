# Úpravy textů a dotazníků

Tuto složku může spravovat překladatel nebo redaktor v běžném textovém editoru. Každý jazyk má svou složku. Angličtina ve složce `en` je výchozí znění.

| Soubor | Co obsahuje |
| --- | --- |
| `interface.json` | Navigace, tlačítka, popisy a hlášení portálu |
| `spirituality.json` | Výroky, stupnice, názvy a výklad temperamentů |
| `gifts.json` | Výroky o duchovních darech, vysvětlení a návrhy služby |
| `church-health.json` | Oblasti a výroky standardního průzkumu zdraví sboru |

Jazyky jsou `en` (angličtina), `cs` (čeština), `es` (španělština), `pt` (portugalština), `de` (němčina) a `nb` (norština, Bokmål).

## Příklad úpravy

1. V `en/church-health.json` najděte například `health.welcome-and-belonging.item.1`. Upravte text v uvozovkách napravo od dvojtečky. Klíč vlevo ponechte.
2. Spusťte `npm run translations:check`. Příkaz vypíše, ve kterých jazycích je potřeba příslušný text zkontrolovat.
3. Stejný klíč vyhledejte například v `cs/church-health.json` a aktualizujte překlad. Značky jako `{name}` nebo `{count}` ponechte v textu.
4. Potvrďte konkrétní text příkazem `npm run translations:approve -- cs church-health health.welcome-and-belonging.item.1`. Po kontrole celého souboru lze poslední parametr vynechat.
5. Znovu spusťte kontrolu a předejte upravené soubory k novému sestavení aplikace.

Nezkontrolovaná nebo chybějící položka se po sestavení zobrazí anglicky. Složka `reference` a soubor `translation-approvals.json` evidují schválená výchozí znění. Příkaz pro potvrzení upravuje evidenci automaticky.

## Změny v dotaznících

Texty všech výroků lze upravit stejným postupem. Stabilní klíče určují pořadí, počet a přiřazení výroků ke skóre. Změna struktury osobních testů je změnou jejich metodiky. Standardní průzkum zdraví sboru má stejnou strukturu pro všechny sbory a je členům stále dostupný z přehledu.

Při změně anglického znění osobního testu dostanou nové pokusy novou verzi. Předchozí skóre zůstávají uložená. Nové pokusy průzkumu zdraví sboru používají aktuální standard. Uložené odpovědi si zachovávají text a jazyk z okamžiku odeslání. Vedoucí vidí souhrn posledních odpovědí na osm oblastí Natural Church Development. Skóre výroku se zobrazí jen tehdy, pokud měly zahrnuté odpovědi shodné znění.

## Přidání jazyka

Do `languages.json` přidejte jazykový kód a název zobrazovaný v nabídce. Například `"to": "Lea fakatonga"`. Spusťte `npm run translations:sync`, který založí čtyři překladové soubory a připraví aplikaci na nový jazyk. Kontrola překladů vypíše chybějící položky. Nové jazykové soubory a vygenerované změny předejte k sestavení společně.


## Pozdější jazykové priority

- Australské adventistické sbory: tongánština (Lea fakatonga), samojština (Gagana Sāmoa) a Tok Pisin pro komunity z Papuy-Nové Guineje.
- Širší dostupnost pro Sydney: mandarínština, arabština, kantonština a vietnamština. U arabštiny počítat i s rozhraním zprava doleva.
- Jazyky původních komunit: Yumplatok, Kriol nebo Djambarrpuyngu podle potřeb zapojené komunity. Vybrat a připravit konkrétní překlad se sborem a místními mluvčími.
