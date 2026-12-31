import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuickAdd, formatPaise } from '../lib/quick-add.js';
import { checkUrl } from '../lib/url-checks.js';
import { splitPolygon, area, touches } from '../lib/cut.js';

const now = new Date(2026, 11, 31);

test('quick add reads amount, account and description', () => {
  const r = parseQuickAdd('chai 20 gpay', now);
  assert.equal(r.paise, 2000);
  assert.equal(r.account, 'gpay');
  assert.equal(r.description, 'chai');
  assert.equal(r.kind, 'expense');
});

test('quick add reads people, dates, k and rupee words', () => {
  assert.equal(parseQuickAdd('lent 2000 to ravi', now).person, 'ravi');
  assert.equal(parseQuickAdd('rent 12000 hdfc yesterday', now).date.getDate(), 30);
  assert.equal(parseQuickAdd('salary 50k', now).kind, 'income');
  assert.equal(parseQuickAdd('salary 50k', now).paise, 5000000);
  assert.equal(parseQuickAdd('chai 20 rs', now).description, 'chai');
  assert.equal(parseQuickAdd('chai rs 20', now).description, 'chai');
  assert.equal(parseQuickAdd('atm 500 sbi', now).toAccount, 'cash');
});

test('quick add rejects lines without a positive amount', () => {
  for (const s of ['', 'chai', 'chai 0', 'constructor', '.']) assert.equal(parseQuickAdd(s, now), null);
});

test('money uses Indian grouping', () => {
  assert.equal(formatPaise(12345678), '₹1,23,456.78');
  assert.equal(formatPaise(2000), '₹20');
});

test('url checks', () => {
  assert.deepEqual([checkUrl('github.com').score, checkUrl('github.com').level], [100, 'safe']);
  assert.equal(checkUrl('http://paypal-login.verify-account.tk').level, 'dangerous');
  assert.equal(checkUrl('accounts.google.com').level, 'safe');
  assert.match(checkUrl('https://google.com@evil.com').checks[1].message, /decoy/);
  assert.equal(checkUrl('not a url'), null);
  assert.equal(checkUrl(''), null);
});

test('splitting keeps the whole area', () => {
  const sheet = [[0, 0], [100, 0], [100, 50], [0, 50]];
  const [a, b] = splitPolygon(sheet, [30, -5], [60, 70]);
  assert.ok(Math.abs(area(a) + area(b) - 5000) < 1e-6);
  assert.equal(splitPolygon(sheet, [0, 80], [100, 90]), null);
  assert.equal(touches(sheet, [-20, 25], [120, 25]), true);
  assert.equal(touches(sheet, [-20, 90], [120, 90]), false);
});
