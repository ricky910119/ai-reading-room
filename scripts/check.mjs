import { randomUUID } from 'node:crypto';
import { readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../docs/', import.meta.url));
const archive = join(dist, 'days');
const index = join(dist, 'dates.json');
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const list = value => Array.isArray(value) && value.length > 0;
const normalize = value => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const han = /\p{Script=Han}/u;

function check(ok, message) {
  if (!ok) throw new Error(message);
}

function readJSON(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`${path}: ${error.message}`);
  }
}

// Comparing the normalized date also rejects impossible dates such as February 30.
function utcDay(value, at) {
  const ms = Date.parse(value);
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value,
  `${at}: expected a real calendar date in YYYY-MM-DD format`);
  return ms / 86_400_000;
}

function canonicalURL(raw, at) {
  check(nonempty(raw) && /^https:\/\//i.test(raw) && URL.canParse(raw),
    `${at}: expected an HTTPS source URL`);
  const url = new URL(raw);
  check(!url.username && !url.password, `${at}: source URL contains credentials`);
  url.hash = '';
  url.pathname = url.pathname.replace(/\/+$/, '');
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_.*|fbclid|gclid|msclkid|trk)$/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return url.href;
}

function unique(map, value, at) {
  check(!map.has(value), `${at}: duplicate of ${map.get(value)}`);
  map.set(value, at);
}

function validateText(paragraphs, at) {
  check(list(paragraphs), `${at}: missing paragraphs`);
  const sentences = [];
  for (const [i, paragraph] of paragraphs.entries()) {
    const label = `${at}, paragraph ${i + 1}`;
    check(list(paragraph), `${label}: empty paragraph`);
    for (const [j, pair] of paragraph.entries()) {
      check(Array.isArray(pair) && pair.length === 2 && pair.every(nonempty)
        && /[a-z]/i.test(pair[0]) && han.test(pair[1]),
      `${label}, sentence ${j + 1}: expected an English sentence and a Chinese translation`);
      sentences.push(pair[0].trim());
    }
  }
  const body = sentences.join(' ');
  const count = body.split(/\s+/).length;
  check(count >= 150 && count <= 250, `${at}: ${count} English words, expected 150–250`);
  return body.toLowerCase();
}

function validateArchive() {
  const files = readdirSync(archive).filter(name => /\.json$/i.test(name)).sort().reverse();
  check(files.length, 'No editions found in docs/days');
  const urls = new Map();
  const titles = new Map();
  const dates = [];
  let count = 0;
  for (const name of files) {
    const day = readJSON(join(archive, name));
    const issued = utcDay(day?.date, name);
    check(name === day.date + '.json', `${name}: filename does not match ${day.date}`);
    check(list(day.articles) && day.articles.length <= 5, `${name}: expected 1–5 articles`);
    if (day.articles.length < 5) {
      check(nonempty(day.shortfall) && /[a-z]/i.test(day.shortfall) && !han.test(day.shortfall),
        `${name}: explain the shortfall in English in day.shortfall`);
    }
    const terms = new Map();
    for (const [i, article] of day.articles.entries()) {
      const at = `${name}, article ${i + 1}`;
      for (const key of ['title', 'zhTitle', 'source', 'topic']) {
        check(nonempty(article?.[key]), `${at}: missing ${key}`);
      }
      check(han.test(article.zhTitle), `${at}: expected a Chinese title`);
      unique(titles, normalize(article.title).replace(/[‘’]/g, "'"), `${at} title`);
      unique(urls, canonicalURL(article.url, at), `${at} URL`);
      const age = issued - utcDay(article.published, at + ' published');
      // Keep the original MathLens reading with its real submission date.
      const legacyPaper = day.date === '2026-12-13' && article.url === 'https://arxiv.org/abs/2510.01719'
        && article.published === '2025-10-02' && nonempty(article.archiveNote);
      check(legacyPaper || (age >= 0 && age <= 30), `${at}: source must be 0–30 days old on the issue date`);
      check(!/[?&](utm_\w+|fbclid|gclid|trk)=/i.test(article.url), `${at}: remove tracking parameters`);
      const body = validateText(article.paragraphs, at);
      check(Array.isArray(article.words) && article.words.length === 5, `${at}: expected five terms`);
      for (const [j, entry] of article.words.entries()) {
        const termAt = `${at}, term ${j + 1}`;
        check(Array.isArray(entry) && entry.length === 4 && entry.every(nonempty),
          `${termAt}: expected [term, part of speech, definition, translation]`);
        unique(terms, normalize(entry[0]), termAt);
        check(body.includes(entry[0].toLowerCase()) && article.paragraphs.flat().some(
          ([en]) => en.toLowerCase().includes(entry[0].toLowerCase())
        ), `${termAt}: "${entry[0]}" missing from article`);
        check(han.test(entry[3]), `${termAt}: missing Chinese meaning`);
      }
      count++;
    }
    dates.push(day.date);
  }
  return { dates, count };
}

function writeIndex(dates) {
  const temp = index + '.' + randomUUID() + '.tmp';
  try {
    writeFileSync(temp, JSON.stringify(dates, null, 2) + '\n', { flag: 'wx' });
    renameSync(temp, index);
  } finally {
    rmSync(temp, { force: true });
  }
}

try {
  const args = process.argv.slice(2);
  check(!args.length || (args.length === 1 && args[0] === '--write'), 'Usage: node scripts/check.mjs [--write]');
  const { dates, count } = validateArchive();
  if (args.length) {
    writeIndex(dates);
  } else {
    check(JSON.stringify(readJSON(index)) === JSON.stringify(dates),
      'docs/dates.json is out of date. Run node scripts/check.mjs --write');
  }
  console.log(`Validated ${dates.length} editions, ${count} articles and ${count * 5} terms. Index ${args.length ? 'updated' : 'verified'}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
