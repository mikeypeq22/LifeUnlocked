// usage (needs: npm i playwright): node run.mjs index.html <hours> <secondsBetweenCheckIns> <label> [retireAtMasteries] [peopleEverySec]
import { chromium } from 'playwright';
import fs from 'fs';
const [file = 'index.html', hours = '10', every = '30', label = 'sim', retireAt = '0', hangEvery = '0'] = process.argv.slice(2);
const b = await chromium.launch();
const ctx = await b.newContext(); await ctx.route('**/fonts.g*/**', r => r.abort());
await ctx.addInitScript(() => { let a = 2654435761 >>> 0; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; window.setInterval = () => 0; localStorage.clear(); });
const p = await ctx.newPage(); p.on('pageerror', e => console.error('ERR', e.message));
await p.goto(new URL(file, import.meta.url).href); await p.waitForTimeout(500);
await p.evaluate(() => { s.tut = -1; });
await p.addScriptTag({ content: fs.readFileSync(new URL('bot.js', import.meta.url), 'utf8') });
const r = await p.evaluate(a => runBot(a), { hours: +hours, every: +every, label, retireAt: +retireAt, hangEvery: +hangEvery });
fs.writeFileSync(`res-${label}.json`, JSON.stringify(r));
const h = x => x < 3600 ? (x / 60).toFixed(1) + 'm' : (x / 3600).toFixed(2) + 'h';
for (const [k, v] of Object.entries(r.M).sort((a, b) => (a[0].startsWith('g') - b[0].startsWith('g')) || a[1] - b[1])) console.log(label.padEnd(6), k.padEnd(32), k.includes('legacy points') ? v : h(v));
console.log(label, 'final', JSON.stringify(r.final));
await b.close();
