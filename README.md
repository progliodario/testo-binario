# Testo → Binario

Convertitore che trasforma il testo scritto con la tastiera nel suo **codice decimale ASCII** e poi in **binario**. Include la tabella completa dei 95 caratteri ASCII stampabili (32–126), consultabile e cliccabile.

Sito statico: solo HTML, CSS e JavaScript, zero dipendenze, zero build.

**Demo:** https://progliodario.github.io/testo-binario/

## Cosa fa

- **Testo → Binario** — ogni carattere diventa 8 bit (`A` → `65` → `01000001`), con tabella carattere per carattere: decimale, esadecimale e binario. Larghezza scelta tra 8 bit, 7 bit ASCII puro e bit minimi.
- **Decimale → Binario** — numeri separati da spazi o virgole, con il carattere ASCII corrispondente; i numeri non validi vengono segnalati.
- **Binario → Testo** — gruppi di 8 bit, oppure testo continuo spezzato automaticamente, con i byte decodificati uno per uno.
- **Tabella ASCII** — 95 caratteri stampabili, ricerca per carattere, nome, categoria, decimale, esadecimale, ottale o binario; un clic aggiunge il carattere al convertitore.
- **Caratteri non ASCII** — lettere accentate ed emoji vengono codificate in UTF-8 (più byte) e segnalate riga per riga, così il risultato resta corretto.
- **Caratteri di controllo** — 0–31 e 127, con abbreviazione e nome, in una sezione richiudibile.

Tutto avviene nel browser: nessun dato viene inviato, nessuna chiamata di rete.

## Struttura del progetto

```
index.html                 pagina unica (hero, convertitore, tabella, note)
css/styles.css             stile, palette e token in cima al file
js/ascii.js                tabella ASCII + conversioni: unica fonte di verità, senza DOM
js/app.js                  interfaccia: legge gli input e disegna i risultati
scripts/generate-docs.mjs  rigenera docs/ASCII-TABLE.md da js/ascii.js
scripts/verify.mjs         controlli automatici su tabella e conversioni
docs/ASCII-TABLE.md        tabella ASCII in Markdown (generata)
AGENTS.md                  guida per chi modifica il progetto (umano o IA)
.github/workflows/verify.yml  esegue i controlli a ogni push
```

## Avvio locale

Nessuna installazione. Serve solo un server statico, perché i moduli ES non funzionano da `file://`:

```bash
python3 -m http.server 8080
# oppure
npx serve .
```

Poi apri <http://localhost:8080>.

## Comandi

```bash
node scripts/verify.mjs          # controlla tabella e conversioni
node scripts/generate-docs.mjs   # rigenera docs/ASCII-TABLE.md
```

`package.json` esiste solo per questi due comandi (`npm run verify`, `npm run docs`): non ci sono dipendenze da installare.

## Come contribuire

1. I dati ASCII stanno tutti in `js/ascii.js`: nomi, codici, categorie.
2. L'interfaccia è in `js/app.js`; lo stile in `css/styles.css`.
3. Dopo una modifica: `node scripts/verify.mjs` e, se hai toccato i dati, `node scripts/generate-docs.mjs`.
4. I testi visibili sono in italiano; il codice usa nomi inglesi coerenti con il resto del progetto.
5. `AGENTS.md` spiega architettura, regole e punti di estensione: leggilo prima di cambiare qualcosa di sostanziale.

## Licenza

MIT — vedi [LICENSE](LICENSE).
