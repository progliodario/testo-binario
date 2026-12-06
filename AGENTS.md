# AGENTS.md — guida per agenti e sviluppatori

Questo file spiega come è fatto il progetto e cosa non rompere. Vale per una persona che apre il repository e per un agente automatico che lo modifica. Leggilo prima di toccare il codice.

## Obiettivo

Un sito statico che converte il testo digitato dall'utente nel corrispondente codice decimale ASCII e poi in binario, con la tabella completa dei caratteri ASCII stampabili. Deve restare semplice, senza dipendenze e senza build.

## Mappa dei file

| File | Responsabilità |
|------|----------------|
| `index.html` | Struttura della pagina: hero, convertitore a tre schede, tabella ASCII, note, footer. |
| `css/styles.css` | Tutto lo stile. I colori e i font sono token in `:root`. |
| `js/ascii.js` | **Unica fonte di verità**: dati ASCII e funzioni di conversione pure. Non tocca il DOM. |
| `js/app.js` | Interfaccia: eventi, rendering delle tabelle, copia negli appunti. Nessuna regola di codifica. |
| `scripts/generate-docs.mjs` | Genera `docs/ASCII-TABLE.md` da `js/ascii.js`. |
| `scripts/verify.mjs` | Controlli automatici su tabella e conversioni. |
| `docs/ASCII-TABLE.md` | Tabella Markdown **generata**: non modificarla a mano. |
| `.github/workflows/verify.yml` | Esegue `verify` e controlla che la documentazione sia aggiornata. |

## Contratto dei dati (`js/ascii.js`)

Esportazioni principali:

- `ASCII_PRINTABLE` — 95 righe, codici 32–126. Ogni riga: `{ code, char, decimal, hex, octal, binary, html, name, kind }`.
  `kind` vale `spazio`, `cifra`, `maiuscola`, `minuscola`, `punteggiatura`.
- `ASCII_CONTROL` — 33 righe: 0–31 e 127. Ogni riga: `{ code, abbr, name, decimal, hex, binary, kind }`.
- `encodeText(text, width)` — un record per carattere (per punto di codice, quindi le emoji restano intere): `{ char, codePoint, isAscii, isPrintable, decimal, hex, name, kind, utf8, binary, note }`.
- `parseDecimals(input)` — numeri separati da qualsiasi cosa non numerica; ogni voce ha `{ raw, value, valid, isByte, char }`.
- `parseBinary(input)` — gruppi fino a 8 bit = un byte; gruppi più lunghi = testo continuo spezzato ogni 8 bit. Restituisce `{ groups, bytes, text, hasNonBinary, incomplete }`.
- `toBinary(value, width)`, `formatBinary(record, width)`, `displayChar(record)`, `nameForCode(code)`, `kindForCode(code)`, `textStats(records)`.

`width` può essere `8`, `7` o `"min"`. I caratteri non ASCII mostrano sempre i byte UTF-8 a 8 bit, indipendentemente da `width`.

## Regole da non rompere

1. `js/ascii.js` non importa nulla e non usa il DOM: deve poter girare in Node e nel browser.
2. I caratteri stampabili sono esattamente 95, codici 32–126, in ordine. `verify.mjs` lo controlla.
3. Il default è 8 bit per carattere ASCII; i non ASCII sono UTF-8 e vanno segnalati, mai convertiti come se fossero ASCII.
4. Nessuna dipendenza, nessun build step, nessuna chiamata di rete, nessun dato inviato.
5. Interfaccia in italiano, codice leggibile con nomi inglesi coerenti. Commenti solo dove spiegano il perché.
6. `docs/ASCII-TABLE.md` è generato: dopo aver cambiato i dati lancia `node scripts/generate-docs.mjs`.
7. Ogni nuova funzione in `js/ascii.js` va coperta da almeno un controllo in `scripts/verify.mjs`.
8. Accessibilità: ogni input ha una label, i risultati usano `aria-live`, la tabella ASCII è usabile da tastiera (i caratteri sono pulsanti).

## Come estendere

### Aggiungere una modalità di conversione

1. Aggiungi una funzione pura in `js/ascii.js` (es. `parseHex(input)`).
2. Aggiungi un caso in `scripts/verify.mjs`.
3. In `index.html`, aggiungi un pulsante con `role="tab"`, `data-mode="..."` e `aria-controls="panel-..."`, più il pannello `role="tabpanel"` con `hidden`.
4. In `js/app.js`, collega input e rendering con lo stesso schema degli altri pannelli; `activateTab` gestisce già cambio scheda e frecce direzionali.
5. Aggiorna README e questo file.

### Correggere o aggiungere un nome nella tabella

Modifica `PUNCTUATION_NAMES` (o `nameForCode`) in `js/ascii.js`, lancia `verify` e `generate-docs`. Non editare `docs/ASCII-TABLE.md`.

### Cambiare l'aspetto

Tocca i token in `:root` di `css/styles.css`. Non introdurre font o script esterni: il sito deve funzionare offline.

## Verifica prima di consegnare

```bash
node scripts/verify.mjs
node scripts/generate-docs.mjs
git diff --exit-code docs/ASCII-TABLE.md
```

Se il terzo comando esce con un diff, la documentazione non era aggiornata: committa il file rigenerato.

Per una verifica manuale: apri la pagina con un server statico, scrivi `Ciao!` e controlla che `C` dia 67 e `01000011`; prova una lettera accentata e verifica che compaia come UTF-8 a due byte; prova `A` nella ricerca della tabella.
