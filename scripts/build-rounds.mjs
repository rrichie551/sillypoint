// Builds functions/_lib/bank.json from content/questions-*.json.
// Each day gets one easy, one easy-or-medium, two medium and one hard question,
// with no country twice in a day. Order is seeded, so rebuilding is stable.
// Hosts: content/hosts.json maps round numbers to guest hosts.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

const files = readdirSync('content').filter((f) => /^questions-.*\.json$/.test(f)).sort();
const questions = files.flatMap((f) => JSON.parse(readFileSync(`content/${f}`, 'utf8')));
const fail = (m) => { console.error('build-rounds:', m); process.exit(1); };

const ids = new Set();
const banned = ['stadium', 'ground', 'cricket', 'national', 'oval', 'park', 'club', 'international', 'sports', 'county'];
for (const q of questions) {
  for (const k of ['id', 'clue', 'answer', 'venue', 'city', 'country', 'fact', 'source']) if (!q[k] || typeof q[k] !== 'string') fail(`${q.id}: missing ${k}`);
  if (ids.has(q.id)) fail(`duplicate id ${q.id}`);
  ids.add(q.id);
  if (!(q.lat >= -90 && q.lat <= 90 && q.lon >= -180 && q.lon <= 180)) fail(`${q.id}: bad coordinates`);
  if (![1, 2, 3].includes(q.difficulty)) fail(`${q.id}: bad difficulty`);
  const clue = q.clue.toLowerCase();
  for (const word of [q.city, ...q.venue.split(/[\s,]+/)].map((w) => w.toLowerCase().replace(/'s$/, ''))) {
    if (word.length > 4 && !banned.includes(word) && clue.includes(word)) fail(`${q.id}: clue gives away "${word}"`);
  }
}

// Try seeds until every day has five different countries.
function schedule(seed) {
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pool = { 1: shuffle(questions.filter((q) => q.difficulty === 1)), 2: shuffle(questions.filter((q) => q.difficulty === 2)), 3: shuffle(questions.filter((q) => q.difficulty === 3)) };
  const take = (levels, used) => {
    for (const lv of levels) { const i = pool[lv].findIndex((q) => !used.has(q.country)); if (i >= 0) return pool[lv].splice(i, 1)[0]; }
    return null;
  };
  const days = [];
  while (pool[1].length + pool[2].length + pool[3].length >= 5) {
    const used = new Set();
    const slots = [[1, 2, 3], pool[1].length > pool[3].length ? [1, 2, 3] : [2, 1, 3], [2, 1, 3], [2, 3, 1], [3, 2, 1]];
    const day = [];
    for (const s of slots) { const q = take(s, used); if (!q) return null; used.add(q.country); day.push(q.id); }
    days.push(day);
  }
  return days;
}
let days = null;
for (let seed = 20261221; !days && seed < 20261221 + 5000; seed++) days = schedule(seed);
if (!days) fail('could not build a schedule with five countries a day');
const hosts = existsSync('content/hosts.json') ? JSON.parse(readFileSync('content/hosts.json', 'utf8')) : {};
const byId = Object.fromEntries(questions.map((q) => [q.id, q]));
writeFileSync('functions/_lib/bank.json', JSON.stringify({ questions: byId, days, hosts }));
console.log(`build-rounds: ${questions.length} questions, ${days.length} days`);
