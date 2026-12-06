/**
 * app.js — interfaccia del convertitore.
 *
 * Legge gli input, chiama le funzioni pure di js/ascii.js e disegna i risultati.
 * Qui vive solo il DOM: nessuna regola di codifica, così la logica resta testabile.
 */

import {
  ASCII_CONTROL,
  ASCII_PRINTABLE,
  displayChar,
  encodeText,
  nameForCode,
  parseBinary,
  parseDecimals,
} from "./ascii.js";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

/* ------------------------------------------------------------------ *
 * Aiutanti per costruire celle e righe senza innerHTML
 * ------------------------------------------------------------------ */

function cell(text, className) {
  const td = document.createElement("td");
  td.textContent = text;
  if (className) td.className = className;
  return td;
}

function badgeCell(text) {
  const td = document.createElement("td");
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = text;
  td.append(badge);
  return td;
}

/* ------------------------------------------------------------------ *
 * Schede (Testo / Decimale / Binario)
 * ------------------------------------------------------------------ */

const tabs = $$('[role="tab"]');

function activateTab(mode, { focus = false } = {}) {
  for (const tab of tabs) {
    const active = tab.dataset.mode === mode;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    if (panel) panel.hidden = !active;
    if (active && focus) tab.focus();
  }
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => activateTab(tab.dataset.mode));
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(index + direction + tabs.length) % tabs.length];
    activateTab(next.dataset.mode, { focus: true });
  });
});

/* ------------------------------------------------------------------ *
 * Modalità 1: testo → binario
 * ------------------------------------------------------------------ */

const textInput = $("#text-input");
const bitWidth = $("#bit-width");
const textOutput = $("#text-output");
const textStats = $("#text-stats");
const textRows = $("#text-rows");

function buildTextRow(record) {
  const tr = document.createElement("tr");
  const glyphCell = document.createElement("td");
  const glyph = document.createElement("span");
  glyph.className = "glyph";
  glyph.textContent = displayChar(record);
  glyphCell.append(glyph);

  tr.append(
    glyphCell,
    cell(String(record.decimal), "mono"),
    cell(record.hex, "mono"),
    cell(record.binary, "bits-cell"),
    cell(record.note || record.name, "name"),
  );
  if (!record.isAscii) tr.classList.add("is-nonascii");
  return tr;
}

function renderText() {
  const records = encodeText(textInput.value, bitWidth.value);
  const bits = records.map((record) => record.binary).join(" ").trim();
  const stats = records.reduce(
    (total, record) => ({
      chars: total.chars + 1,
      bytes: total.bytes + record.utf8.length,
      bits: total.bits + record.binary.replace(/[^01]/g, "").length,
      nonAscii: total.nonAscii + (record.isAscii ? 0 : 1),
    }),
    { chars: 0, bytes: 0, bits: 0, nonAscii: 0 },
  );

  textOutput.textContent = bits || "I bit compariranno qui mentre scrivi.";
  textOutput.classList.toggle("is-empty", bits.length === 0);
  textStats.textContent =
    stats.chars === 0
      ? "Nessun carattere."
      : `${stats.chars} ${stats.chars === 1 ? "carattere" : "caratteri"} · ${stats.bytes} byte · ${stats.bits} bit` +
        (stats.nonAscii > 0 ? ` · ${stats.nonAscii} non ASCII (UTF-8)` : "");

  textRows.replaceChildren(...records.map(buildTextRow));
}

textInput.addEventListener("input", renderText);
bitWidth.addEventListener("change", renderText);
$("#clear-text").addEventListener("click", () => {
  textInput.value = "";
  renderText();
  textInput.focus();
});

/* ------------------------------------------------------------------ *
 * Modalità 2: decimale → binario
 * ------------------------------------------------------------------ */

const decimalInput = $("#decimal-input");
const decimalWidth = $("#decimal-width");
const decimalOutput = $("#decimal-output");
const decimalStats = $("#decimal-stats");
const decimalRows = $("#decimal-rows");

function binaryForValue(value, width) {
  if (width === "min") return value.toString(2);
  const bits = value.toString(2);
  return bits.length >= Number(width) ? bits : bits.padStart(Number(width), "0");
}

function glyphForValue(value) {
  if (value === 32) return "␠";
  if (value === 9) return "⇥";
  if (value === 10) return "↵";
  if (value === 13) return "␍";
  if (value < 32 || value === 127) return "·";
  if (value > 0x10ffff) return "—";
  return String.fromCodePoint(value);
}

function buildDecimalRow(entry) {
  const tr = document.createElement("tr");
  if (!entry.valid) {
    tr.append(cell(entry.raw, "mono"), cell("—", "bits-cell"), cell("—", "mono"), cell("—"), badgeCell("non valido"));
    return tr;
  }

  const binary = binaryForValue(entry.value, decimalWidth.value);
  const hex = `0x${entry.value.toString(16).toUpperCase().padStart(2, "0")}`;

  let note = "fuori ASCII (UTF-8)";
  if (entry.value >= 32 && entry.value <= 126) note = nameForCode(entry.value);
  else if (entry.value < 32 || entry.value === 127) note = `controllo ASCII ${entry.value}`;
  else if (entry.value <= 255) note = "byte esteso, non ASCII";

  tr.append(
    cell(String(entry.value), "mono"),
    cell(binary, "bits-cell"),
    cell(hex, "mono"),
    cell(glyphForValue(entry.value), "glyph"),
    cell(note, "name"),
  );
  if (entry.value > 127) tr.classList.add("is-nonascii");
  return tr;
}

function renderDecimals() {
  const entries = parseDecimals(decimalInput.value);
  const valid = entries.filter((entry) => entry.valid);
  const groups = valid.map((entry) => binaryForValue(entry.value, decimalWidth.value));
  const bits = groups.reduce((total, group) => total + group.length, 0);

  decimalOutput.textContent = groups.join(" ") || "Inserisci uno o più numeri, ad esempio 72 101 108 108 111.";
  decimalOutput.classList.toggle("is-empty", groups.length === 0);
  decimalStats.textContent =
    entries.length === 0
      ? "Nessun numero."
      : `${entries.length} ${entries.length === 1 ? "numero letto" : "numeri letti"} · ${valid.length} validi · ${bits} bit`;

  decimalRows.replaceChildren(...entries.map(buildDecimalRow));
}

decimalInput.addEventListener("input", renderDecimals);
decimalWidth.addEventListener("change", renderDecimals);
$("#clear-decimal").addEventListener("click", () => {
  decimalInput.value = "";
  renderDecimals();
  decimalInput.focus();
});

/* ------------------------------------------------------------------ *
 * Modalità 3: binario → testo
 * ------------------------------------------------------------------ */

const binaryInput = $("#binary-input");
const binaryOutput = $("#binary-output");
const binaryStats = $("#binary-stats");
const binaryRows = $("#binary-rows");
const binaryNotice = $("#binary-notice");

function buildBinaryRow(byte, group, index) {
  const tr = document.createElement("tr");
  let note = "byte non ASCII (UTF-8)";
  if (byte === 32) note = "spazio";
  else if (byte < 32 || byte === 127) note = `controllo ASCII ${byte}`;
  else if (byte <= 126) note = nameForCode(byte);

  tr.append(
    cell(String(index + 1), "mono"),
    cell(group, "bits-cell"),
    cell(String(byte), "mono"),
    cell(glyphForValue(byte), "glyph"),
    cell(note, "name"),
  );
  if (byte > 127) tr.classList.add("is-nonascii");
  return tr;
}

function renderBinary() {
  const result = parseBinary(binaryInput.value);
  const bits = result.groups.reduce((total, group) => total + group.length, 0);

  binaryOutput.textContent = result.text || "Il testo decodificato comparirà qui.";
  binaryOutput.classList.toggle("is-empty", result.text.length === 0);
  binaryStats.textContent =
    result.bytes.length === 0
      ? "Nessun byte."
      : `${result.bytes.length} ${result.bytes.length === 1 ? "byte" : "byte"} · ${bits} bit letti`;

  const warnings = [];
  if (result.hasNonBinary) warnings.push("Ho ignorato i caratteri che non sono 0 o 1.");
  if (result.incomplete) warnings.push("Alcuni gruppi non sono da 8 bit: sono stati letti comunque.");
  binaryNotice.textContent = warnings.join(" ");
  binaryNotice.classList.toggle("is-visible", warnings.length > 0);

  binaryRows.replaceChildren(...result.bytes.map((byte, index) => buildBinaryRow(byte, result.groups[index], index)));
}

binaryInput.addEventListener("input", renderBinary);
$("#clear-binary").addEventListener("click", () => {
  binaryInput.value = "";
  renderBinary();
  binaryInput.focus();
});

/* ------------------------------------------------------------------ *
 * Copia negli appunti
 * ------------------------------------------------------------------ */

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

function flash(button, label) {
  if (!button.dataset.label) button.dataset.label = button.textContent;
  button.textContent = label;
  window.clearTimeout(Number(button.dataset.timer));
  button.dataset.timer = String(window.setTimeout(() => {
    button.textContent = button.dataset.label;
  }, 1400));
}

$$(".copy").forEach((button) => {
  button.addEventListener("click", async () => {
    const target = document.getElementById(button.dataset.copy);
    const text = target ? target.textContent.trim() : "";
    if (!text || text.startsWith("I bit") || text.startsWith("Inserisci") || text.startsWith("Il testo")) {
      flash(button, "Vuoto");
      return;
    }
    const ok = await copyText(text);
    flash(button, ok ? "Copiato" : "Errore");
  });
});

/* ------------------------------------------------------------------ *
 * Tabella ASCII stampabile (32–126)
 * ------------------------------------------------------------------ */

const asciiRows = $("#ascii-rows");
const asciiSearch = $("#ascii-search");
const asciiCount = $("#ascii-count");

function buildAsciiRow(row) {
  const tr = document.createElement("tr");
  tr.dataset.kind = row.kind;
  tr.dataset.search = [
    row.char,
    row.name,
    row.kind,
    row.code,
    row.hex,
    row.octal,
    row.binary,
    row.html,
  ]
    .join(" ")
    .toLowerCase();

  const charCell = document.createElement("td");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "glyph-button";
  button.dataset.char = row.char;
  button.title = `Aggiungi ${row.name}`;
  button.setAttribute("aria-label", `Aggiungi ${row.name} al testo`);
  button.textContent = row.kind === "spazio" ? "␠" : row.char;
  charCell.append(button);

  tr.append(
    charCell,
    cell(String(row.code), "mono"),
    cell(row.hex, "mono"),
    cell(row.octal, "mono"),
    cell(row.binary, "bits-cell"),
    cell(row.html, "mono"),
    cell(row.name, "name"),
  );
  return tr;
}

function filterAscii() {
  const query = asciiSearch.value.trim().toLowerCase();
  let visible = 0;
  for (const tr of asciiRows.children) {
    const match = query === "" || tr.dataset.search.includes(query);
    tr.hidden = !match;
    if (match) visible += 1;
  }
  asciiCount.textContent = `${visible} / ${ASCII_PRINTABLE.length} caratteri`;
}

function renderAsciiTable() {
  asciiRows.replaceChildren(...ASCII_PRINTABLE.map(buildAsciiRow));
  filterAscii();
}

asciiSearch.addEventListener("input", filterAscii);

function insertIntoText(char) {
  const start = textInput.selectionStart ?? textInput.value.length;
  const end = textInput.selectionEnd ?? textInput.value.length;
  textInput.value = `${textInput.value.slice(0, start)}${char}${textInput.value.slice(end)}`;
  const caret = start + char.length;

  activateTab("testo");
  textInput.focus();
  textInput.setSelectionRange(caret, caret);
  renderText();
  $("#convertitore").scrollIntoView({ behavior: "smooth", block: "start" });
}

asciiRows.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-char]");
  if (button) insertIntoText(button.dataset.char);
});

/* ------------------------------------------------------------------ *
 * Tabella dei caratteri di controllo (0–31 e 127)
 * ------------------------------------------------------------------ */

function renderControlTable() {
  const rows = ASCII_CONTROL.map((row) => {
    const tr = document.createElement("tr");
    tr.append(
      cell(String(row.code), "mono"),
      cell(row.abbr, "mono"),
      cell(row.name, "name"),
      cell(row.hex, "mono"),
      cell(row.binary, "bits-cell"),
    );
    return tr;
  });
  $("#control-rows").replaceChildren(...rows);
}

/* ------------------------------------------------------------------ *
 * Avvio
 * ------------------------------------------------------------------ */

renderText();
renderDecimals();
renderBinary();
renderAsciiTable();
renderControlTable();
