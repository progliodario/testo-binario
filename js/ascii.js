/**
 * ascii.js — unica fonte di verità per la tabella ASCII e per le conversioni.
 *
 * Regole del modulo:
 *  - nessuna dipendenza esterna e nessun accesso al DOM;
 *  - le funzioni esportate sono pure: stesso input, stesso output;
 *  - i codici ASCII vanno da 0 a 127; i caratteri stampabili da 32 (spazio) a 126 (~).
 *
 * Se cambi un nome o un codice qui, lancia `node scripts/generate-docs.mjs`
 * per rigenerare docs/ASCII-TABLE.md e `node scripts/verify.mjs` per i controlli.
 */

export const ASCII_MAX = 127;
export const PRINTABLE_MIN = 32;
export const PRINTABLE_MAX = 126;

/** Nomi italiani dei 33 caratteri di controllo (0–31 e 127). */
const CONTROL_NAMES = [
  "nullo",
  "inizio intestazione",
  "inizio testo",
  "fine testo",
  "fine trasmissione",
  "richiesta",
  "conferma",
  "campanella",
  "cancella indietro",
  "tabulazione orizzontale",
  "avanzamento riga",
  "tabulazione verticale",
  "avanzamento pagina",
  "ritorno carrello",
  "uscita",
  "ingresso",
  "escape collegamento dati",
  "controllo dispositivo 1",
  "controllo dispositivo 2",
  "controllo dispositivo 3",
  "controllo dispositivo 4",
  "conferma negativa",
  "inattività sincrona",
  "fine blocco trasmissione",
  "annulla",
  "fine supporto",
  "sostituto",
  "escape",
  "separatore di file",
  "separatore di gruppo",
  "separatore di record",
  "separatore di unità",
];

/** Abbreviazioni standard dei caratteri di controllo, usate anche in docs/. */
const CONTROL_ABBRS = [
  "NUL", "SOH", "STX", "ETX", "EOT", "ENQ", "ACK", "BEL",
  "BS", "HT", "LF", "VT", "FF", "CR", "SO", "SI",
  "DLE", "DC1", "DC2", "DC3", "DC4", "NAK", "SYN", "ETB",
  "CAN", "EM", "SUB", "ESC", "FS", "GS", "RS", "US",
];

/** Nomi italiani dei segni di punteggiatura stampabili. */
const PUNCTUATION_NAMES = {
  32: "spazio",
  33: "punto esclamativo",
  34: "virgolette doppie",
  35: "cancelletto",
  36: "dollaro",
  37: "percento",
  38: "e commerciale",
  39: "apostrofo",
  40: "parentesi tonda aperta",
  41: "parentesi tonda chiusa",
  42: "asterisco",
  43: "segno più",
  44: "virgola",
  45: "trattino",
  46: "punto",
  47: "barra",
  58: "due punti",
  59: "punto e virgola",
  60: "minore",
  61: "uguale",
  62: "maggiore",
  63: "punto interrogativo",
  64: "chiocciola",
  91: "parentesi quadra aperta",
  92: "barra rovesciata",
  93: "parentesi quadra chiusa",
  94: "accento circonflesso",
  95: "trattino basso",
  96: "accento grave",
  123: "parentesi graffa aperta",
  124: "barra verticale",
  125: "parentesi graffa chiusa",
  126: "tilde",
};

const DIGIT_NAMES = ["zero", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove"];

/** Converte un intero non negativo in una stringa binaria di `width` bit. */
export function toBinary(value, width = 8) {
  return Number(value).toString(2).padStart(width, "0");
}

/** Categoria di un codice ASCII stampabile: serve per colori e filtri. */
export function kindForCode(code) {
  if (code === 32) return "spazio";
  if (code >= 48 && code <= 57) return "cifra";
  if (code >= 65 && code <= 90) return "maiuscola";
  if (code >= 97 && code <= 122) return "minuscola";
  if (code < 32 || code === 127) return "controllo";
  return "punteggiatura";
}

/** Nome italiano di un codice ASCII (0–127). */
export function nameForCode(code) {
  if (code < 32) return CONTROL_NAMES[code];
  if (code === 127) return "cancella";
  if (PUNCTUATION_NAMES[code]) return PUNCTUATION_NAMES[code];
  if (code >= 48 && code <= 57) return DIGIT_NAMES[code - 48];
  if (code >= 65 && code <= 90) return `${String.fromCharCode(code)} maiuscola`;
  if (code >= 97 && code <= 122) return `${String.fromCharCode(code)} minuscola`;
  return "carattere ASCII";
}

/** Entità HTML numerica: funziona per tutti i caratteri, anche i più ostici. */
function htmlEntity(code) {
  return `&#${code};`;
}

function buildPrintableTable() {
  const rows = [];
  for (let code = PRINTABLE_MIN; code <= PRINTABLE_MAX; code += 1) {
    rows.push({
      code,
      char: String.fromCharCode(code),
      decimal: code,
      hex: code.toString(16).toUpperCase().padStart(2, "0"),
      octal: code.toString(8).padStart(3, "0"),
      binary: toBinary(code, 8),
      html: htmlEntity(code),
      name: nameForCode(code),
      kind: kindForCode(code),
    });
  }
  return rows;
}

function buildControlTable() {
  const rows = [];
  for (let code = 0; code <= 31; code += 1) {
    rows.push({
      code,
      abbr: CONTROL_ABBRS[code],
      name: nameForCode(code),
      decimal: code,
      hex: code.toString(16).toUpperCase().padStart(2, "0"),
      binary: toBinary(code, 8),
      kind: "controllo",
    });
  }
  rows.push({
    code: 127,
    abbr: "DEL",
    name: nameForCode(127),
    decimal: 127,
    hex: "7F",
    binary: toBinary(127, 8),
    kind: "controllo",
  });
  return rows;
}

/** I 95 caratteri ASCII stampabili, in ordine di codice. */
export const ASCII_PRINTABLE = Object.freeze(buildPrintableTable());

/** I 33 caratteri di controllo ASCII: 0–31 e 127. */
export const ASCII_CONTROL = Object.freeze(buildControlTable());

/**
 * Formatta il binario di un carattere.
 * I caratteri ASCII usano la larghezza scelta (8, 7 o "min");
 * i caratteri non ASCII mostrano i byte UTF-8, sempre a 8 bit.
 */
export function formatBinary(record, width = 8) {
  if (record.isAscii) {
    const bits = width === "min" ? Math.max(1, record.codePoint.toString(2).length) : Number(width) || 8;
    return toBinary(record.codePoint, bits);
  }
  return record.utf8.map((byte) => toBinary(byte, 8)).join(" ");
}

function noteFor(record) {
  if (record.codePoint === 32) return "spazio";
  if (record.codePoint === 9) return "tabulazione";
  if (record.codePoint === 10) return "a capo";
  if (record.codePoint === 13) return "ritorno carrello";
  if (record.codePoint < 32 || record.codePoint === 127) return `controllo ASCII ${record.codePoint}`;
  if (!record.isAscii) return `${record.utf8.length} byte UTF-8 · non ASCII`;
  return "";
}

/**
 * Trasforma il testo in un record per ogni carattere (per punto di codice,
 * così le emoji restano intere).
 *
 * @param {string} text
 * @param {8|7|"min"} width larghezza binaria dei caratteri ASCII
 * @returns {Array<object>} record con char, codePoint, decimal, hex, binary, utf8, note...
 */
export function encodeText(text, width = 8) {
  const encoder = new TextEncoder();
  return Array.from(String(text)).map((char) => {
    const codePoint = char.codePointAt(0);
    const isAscii = codePoint <= ASCII_MAX;
    const isPrintable = codePoint >= PRINTABLE_MIN && codePoint <= PRINTABLE_MAX;
    const record = {
      char,
      codePoint,
      isAscii,
      isPrintable,
      decimal: codePoint,
      hex: `0x${codePoint.toString(16).toUpperCase().padStart(isAscii ? 2 : 4, "0")}`,
      name: isAscii ? nameForCode(codePoint) : "carattere non ASCII",
      kind: isAscii ? kindForCode(codePoint) : "unicode",
      utf8: Array.from(encoder.encode(char)),
      binary: "",
      note: "",
    };
    record.binary = formatBinary(record, width);
    record.note = noteFor(record);
    return record;
  });
}

/** Carattere leggibile per la tabella: i controlli diventano simboli visibili. */
export function displayChar(record) {
  const { codePoint } = record;
  if (codePoint === 32) return "␠";
  if (codePoint === 9) return "⇥";
  if (codePoint === 10) return "↵";
  if (codePoint === 13) return "␍";
  if (codePoint < 32 || codePoint === 127) return "·";
  return record.char;
}

/**
 * Legge numeri decimali separati da qualsiasi carattere non numerico.
 * Restituisce anche i token non validi, così l'interfaccia può segnalarli.
 */
export function parseDecimals(input) {
  const tokens = String(input).split(/[^0-9]+/).filter(Boolean);
  return tokens.map((raw) => {
    const value = Number(raw);
    const valid = Number.isInteger(value) && value >= 0 && value <= 0x10ffff && !(value >= 0xd800 && value <= 0xdfff);
    return {
      raw,
      value,
      valid,
      isByte: valid && value <= 255,
      char: valid ? String.fromCodePoint(value) : null,
    };
  });
}

/**
 * Legge gruppi di bit separati da spazi, virgole o altro.
 * - gruppi fino a 8 bit: uno per byte (quindi si accettano anche 7 bit ASCII);
 * - gruppi più lunghi: tutto viene riunito e spezzato ogni 8 bit.
 * I caratteri che non sono 0 o 1 vengono ignorati e segnalati.
 */
export function parseBinary(input) {
  const raw = String(input).trim();
  const tokens = raw.split(/[^01]+/).filter(Boolean);
  const hasNonBinary = /[^01\s,;|.:_-]/.test(raw);
  const incomplete = tokens.some((token) => token.length > 0 && token.length % 8 !== 0) && tokens.every((token) => token.length <= 8);

  let groups = [];
  if (tokens.some((token) => token.length > 8)) {
    const bits = tokens.join("");
    groups = bits.match(/.{1,8}/g) || [];
  } else {
    groups = tokens;
  }

  const bytes = groups.map((bits) => Number.parseInt(bits, 2));
  let text = "";
  try {
    text = new TextDecoder("utf-8").decode(new Uint8Array(bytes));
  } catch {
    text = "";
  }

  return { groups, bytes, text, hasNonBinary, incomplete };
}

/** Statistiche mostrate sotto il risultato: caratteri, byte e bit visualizzati. */
export function textStats(records) {
  return {
    chars: records.length,
    bytes: records.reduce((total, record) => total + record.utf8.length, 0),
    bits: records.reduce((total, record) => total + record.binary.replace(/[^01]/g, "").length, 0),
    nonAscii: records.filter((record) => !record.isAscii).length,
  };
}
