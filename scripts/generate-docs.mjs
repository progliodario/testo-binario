#!/usr/bin/env node
/**
 * Rigenera docs/ASCII-TABLE.md a partire da js/ascii.js.
 *
 * Uso: node scripts/generate-docs.mjs
 * La tabella Markdown è derivata: non modificarla a mano, cambia i dati nel modulo.
 */

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { ASCII_CONTROL, ASCII_PRINTABLE } from "../js/ascii.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = resolve(root, "docs/ASCII-TABLE.md");

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\|/g, "&#124;");
}

function charCell(row) {
  if (row.kind === "spazio") return "<code>␠</code> spazio";
  return `<code>${escapeHtml(row.char)}</code>`;
}

const printableRows = ASCII_PRINTABLE.map(
  (row) =>
    `| ${row.decimal} | ${row.hex} | ${row.octal} | \`${row.binary}\` | ${charCell(row)} | \`${row.html}\` | ${row.name} |`,
).join("\n");

const controlRows = ASCII_CONTROL.map(
  (row) => `| ${row.decimal} | ${row.abbr} | ${row.name} | ${row.hex} | \`${row.binary}\` |`,
).join("\n");

const document = `# Tabella ASCII stampabile (32–126)

<!-- Generato da scripts/generate-docs.mjs a partire da js/ascii.js. Non modificare a mano. -->

ASCII (*American Standard Code for Information Interchange*) assegna un numero da 0 a 127 a 128 caratteri. I 95 caratteri stampabili sono quelli che puoi scrivere con la tastiera e vedere sullo schermo: dai codici 32 (spazio) a 126 (\`~\`).

Ogni carattere ASCII occupa 7 bit di informazione, ma nei computer viene conservato in un byte da 8 bit (il primo bit è 0): \`A\` = decimale 65 = binario \`01000001\`.

| Dec | Hex | Ott | Bin | Carattere | HTML | Nome |
|----:|----:|----:|-----|-----------|------|------|
${printableRows}

## Caratteri di controllo (0–31 e 127)

Non sono stampabili: comandano il testo (a capo, tabulazione, campanella) e non hanno un simbolo visibile.

| Dec | Abbr | Nome | Hex | Bin |
|----:|------|------|----:|-----|
${controlRows}

## Note utili

- I codici 48–57 sono le cifre da \`0\` a \`9\`, i 65–90 le lettere maiuscole, i 97–122 le minuscole: il codice delle maiuscole e quello delle minuscole differiscono di 32 (un solo bit).
- ASCII copre solo l'inglese di base. Lettere accentate, emoji e altri alfabeti stanno fuori: in UTF-8 occupano più byte.
- In questo sito la conversione parte sempre dal decimale: testo → codice decimale → binario a 8 bit.
`;

await mkdir(dirname(target), { recursive: true });
await writeFile(target, document, "utf8");
console.log(`Scritto ${target}`);
