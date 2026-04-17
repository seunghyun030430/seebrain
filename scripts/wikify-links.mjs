#!/usr/bin/env node
/**
 * Convert markdown-style relative links to Obsidian [[wikilinks]] across the wiki.
 *
 * Rules:
 *   - [text](path/to/file.md)           → [[file|text]]  (if text differs from filename)
 *   - [text](path/to/file.md)           → [[file]]       (if text matches filename)
 *   - [text](path/to/file.md#section)   → [[file#section|text]]
 *   - External links (http(s)://) are left untouched
 *   - Links inside fenced code blocks are left untouched
 *
 * Obsidian resolves [[name]] against all markdown files in the vault by
 * basename, and our wiki has no duplicate basenames so this is unambiguous.
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WIKI_DIR = join(__dirname, '..', 'wiki');

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (name.endsWith('.md')) yield p;
  }
}

// Split content by fenced code blocks; only transform non-code segments.
function splitFencedCode(text) {
  const segs = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    const fenceIdx = text.indexOf('```', i);
    if (fenceIdx < 0) {
      segs.push({ code: false, text: text.slice(i) });
      break;
    }
    if (fenceIdx > i) segs.push({ code: false, text: text.slice(i, fenceIdx) });
    const closeIdx = text.indexOf('```', fenceIdx + 3);
    if (closeIdx < 0) {
      segs.push({ code: true, text: text.slice(fenceIdx) });
      break;
    }
    segs.push({ code: true, text: text.slice(fenceIdx, closeIdx + 3) });
    i = closeIdx + 3;
  }
  return segs;
}

const LINK_RE = /\[([^\]]+)\]\(([^)\s]+?)(#[^)\s]+)?\)/g;

function transform(text, filePath) {
  return text.replace(LINK_RE, (match, display, target, hash) => {
    // Skip external URLs
    if (/^https?:\/\//i.test(target)) return match;
    // Skip image-style links with protocol or file extensions we don't wikify
    if (!target.endsWith('.md')) return match;
    // Skip anchors only (same-page) — no target file
    if (target.startsWith('#')) return match;

    const name = basename(target, '.md');
    const h = hash || '';
    // Special-case: index / log / overview / hot / CLAUDE-WIKI keep their slugs
    if (display.trim() === name || display.trim().toLowerCase() === name.toLowerCase()) {
      return `[[${name}${h}]]`;
    }
    return `[[${name}${h}|${display}]]`;
  });
}

let changed = 0;
for (const file of walk(WIKI_DIR)) {
  const original = readFileSync(file, 'utf8');
  const segs = splitFencedCode(original);
  const rebuilt = segs
    .map((s) => (s.code ? s.text : transform(s.text, file)))
    .join('');
  if (rebuilt !== original) {
    writeFileSync(file, rebuilt);
    changed++;
    console.log('updated', file.replace(WIKI_DIR + '/', ''));
  }
}
console.log(`\n${changed} file(s) updated.`);
