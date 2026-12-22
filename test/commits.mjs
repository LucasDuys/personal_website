// node test/commits.mjs: the live calendar still parses, adds up to GitHub's own total, and carries nothing but counts.
import assert from 'node:assert/strict'; import { GET, parse } from '../api/commits.mjs';
const html = await (await fetch('https://github.com/users/LucasDuys/contributions')).text(), { total, days } = parse(html);
assert.equal(total, +html.match(/([\d,]+)\s+contributions?\s+in the last year/)[1].replaceAll(',', ''));
assert.ok(days.every(([d, n], i) => Number.isInteger(n) && (!i || Date.parse(d) - Date.parse(days[i - 1][0]) === 864e5)), 'every day once, in order');
assert.throws(() => parse('<html></html>'));
const real = globalThis.fetch; globalThis.fetch = async () => new Response('', { status: 503 }); console.error = () => {}; assert.equal((await GET()).status, 502); globalThis.fetch = real;
console.log('ok', total, days.length, days.at(-1));
