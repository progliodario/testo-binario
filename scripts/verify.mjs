#!/usr/bin/env node
/**
 * Controlli minimi su tabella ASCII e conversioni.
 * Uso: node scripts/verify.mjs — esce con codice 1 se qualcosa non torna.
 *
 * Quando aggiungi una funzione a js/ascii.js, aggiungi qui un caso minimo.
 */

import assert from "node:assert/strict";

import {
  ASCII_CONTROL,
  ASCII_PRINTABLE,
  encodeText,
  formatBinary,
  nameForCode,
  parseBinary,
  parseDecimals,
  toBinary,
} from "../js/ascii.js";

let checks = 0;
function check(label, fn) {
  fn();
  checks += 1;
  console.log(`  ok  ${label}`);
}

console.log("Tabella ASCII");

check("95 caratteri stampabili, da 32 a 126", () => {
  assert.equal(ASCII_PRINTABLE.length, 95);
  assert.equal(ASCII_PRINTABLE[0].code, 32);
  assert.equal(ASCII_PRINTABLE.at(-1).code, 126);
  assert.equal(ASCII_PRINTABLE.at(-1).char, "~");
});

check("ogni riga ha binario a 8 bit coerente con il decimale", () => {
  for (const row of ASCII_PRINTABLE) {
    assert.match(row.binary, /^[01]{8}$/);
    assert.equal(Number.parseInt(row.binary, 2), row.code);
    assert.equal(row.binary, toBinary(row.code, 8));
    assert.ok(row.name.length > 0);
    assert.ok(row.hex.length === 2);
    assert.ok(row.octal.length === 3);
    assert.equal(row.char.length, 1);
  }
});

check("i nomi dei caratteri chiave sono quelli attesi", () => {
  assert.equal(nameForCode(32), "spazio");
  assert.equal(nameForCode(65), "A maiuscola");
  assert.equal(nameForCode(97), "a minuscola");
  assert.equal(nameForCode(64), "chiocciola");
  assert.equal(ASCII_PRINTABLE.find((row) => row.char === "&").name, "e commerciale");
});

check("33 caratteri di controllo (0–31 e 127)", () => {
  assert.equal(ASCII_CONTROL.length, 33);
  assert.equal(ASCII_CONTROL[0].abbr, "NUL");
  assert.equal(ASCII_CONTROL.at(-1).code, 127);
  assert.equal(ASCII_CONTROL.at(-1).abbr, "DEL");
});

console.log("Conversioni");

check("toBinary riempie a sinistra", () => {
  assert.equal(toBinary(65, 8), "01000001");
  assert.equal(toBinary(65, 7), "1000001");
  assert.equal(toBinary(0, 8), "00000000");
});

check("encodeText su ASCII", () => {
  const records = encodeText("A", 8);
  assert.equal(records.length, 1);
  assert.equal(records[0].decimal, 65);
  assert.equal(records[0].hex, "0x41");
  assert.equal(records[0].binary, "01000001");
  assert.equal(records[0].isAscii, true);
  assert.equal(records[0].utf8.length, 1);
});

check("encodeText su più caratteri e spazi", () => {
  const records = encodeText("Ciao", 8);
  assert.deepEqual(
    records.map((record) => record.binary),
    ["01000011", "01101001", "01100001", "01101111"],
  );
  assert.equal(encodeText(" ", 8)[0].binary, "00100000");
});

check("encodeText segnala i caratteri non ASCII come UTF-8", () => {
  const [record] = encodeText("è", 8);
  assert.equal(record.isAscii, false);
  assert.equal(record.codePoint, 232);
  assert.deepEqual(record.utf8, [0xc3, 0xa8]);
  assert.equal(record.binary, "11000011 10101000");
  assert.match(record.note, /UTF-8/);
});

check("formatBinary rispetta la larghezza richiesta", () => {
  const [record] = encodeText("A");
  assert.equal(formatBinary(record, 8), "01000001");
  assert.equal(formatBinary(record, 7), "1000001");
  assert.equal(formatBinary(record, "min"), "1000001");
});

check("parseDecimals legge separatori e segnala i non validi", () => {
  const entries = parseDecimals("72, 101 108;111");
  assert.equal(entries.length, 4);
  assert.deepEqual(
    entries.map((entry) => entry.value),
    [72, 101, 108, 111],
  );
  assert.equal(entries[0].char, "H");
  assert.equal(parseDecimals("").length, 0);
});

check("parseBinary decodifica gruppi da 8 bit", () => {
  const result = parseBinary("01001000 01100101 01101100 01101100 01101111");
  assert.equal(result.text, "Hello");
  assert.equal(result.bytes.length, 5);
  assert.equal(result.hasNonBinary, false);
});

check("parseBinary accetta testo continuo e gruppi corti", () => {
  assert.equal(parseBinary("0100000101000010").text, "AB");
  assert.equal(parseBinary("1000001").text, "A");
  assert.equal(parseBinary("1000001").incomplete, true);
});

check("parseBinary segnala caratteri non binari", () => {
  const result = parseBinary("0100x1000");
  assert.equal(result.hasNonBinary, true);
  assert.deepEqual(result.bytes, [4, 8]);
  assert.deepEqual(parseBinary("010000010 1").bytes, [65, 1]);
  assert.equal(parseBinary("").text, "");
});

console.log(`\n${checks} controlli superati.`);
