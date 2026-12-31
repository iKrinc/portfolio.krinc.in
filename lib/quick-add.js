// A JavaScript port of the quick-add parser in Tracks
// (lib/features/capture/domain/quick_add_parser.dart). Money is integer paise.

const ACCOUNTS = new Set([
  'cash', 'card', 'credit', 'debit', 'upi', 'gpay', 'phonepe', 'paytm', 'bhim', 'amazonpay',
  'hdfc', 'sbi', 'icici', 'axis', 'kotak', 'yes', 'idfc', 'pnb', 'bob',
]);
const INCOME = new Set(['salary', 'refund', 'cashback', 'interest', 'bonus']);
const CURRENCY = new Set(['rs', 'rs.', 'inr', '₹', 'rupee', 'rupees']);
const DAYS = { sun: 0, mon: 1, tue: 2, tues: 2, wed: 3, thu: 4, thur: 4, thurs: 4, fri: 5, sat: 6 };
const FULL_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function parseRupees(input) {
  let s = input.trim().replace(/^(?:₹|rs\.?|inr)\s*/i, '').trim();
  if (s.endsWith('/-')) s = s.slice(0, -2).trim();
  s = s.replaceAll(',', '');
  const m = /^(\d*)(?:\.(\d{0,2}))?$/.exec(s);
  if (!m || (!m[1] && !m[2])) return null;
  if (m[1].replace(/^0+/, '').length > 12) return null;
  return Number(m[1] || 0) * 100 + Number((m[2] || '').padEnd(2, '0'));
}

export function formatPaise(paise) {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  const whole = new Intl.NumberFormat('en-IN').format(rupees);
  return `₹${whole}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}

function parseAmount(token) {
  let t = token.toLowerCase();
  const suffix = /(?:rs\.?|inr|₹|rupees?)$/.exec(t);
  if (suffix && suffix.index > 0) t = t.slice(0, suffix.index);
  if (t.endsWith('k') && t.length > 1) {
    const base = parseRupees(t.slice(0, -1));
    return base === null ? null : base * 1000;
  }
  return parseRupees(t);
}

function validDate(y, m, d) {
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

function parseDate(token, today) {
  const back = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n);
  if (token === 'today') return today;
  if (token === 'yesterday' || token === 'yday') return back(1);
  const day = Object.hasOwn(DAYS, token) ? DAYS[token] : FULL_DAYS.indexOf(token);
  if (day >= 0) return back((today.getDay() - day + 7) % 7);
  const m = /^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?$/.exec(token);
  if (!m) return null;
  const year = m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : today.getFullYear();
  const date = validDate(year, Number(m[2]), Number(m[1]));
  return date && !m[3] && date > today ? validDate(year - 1, Number(m[2]), Number(m[1])) : date;
}

export function parseQuickAdd(input, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const result = { kind: 'expense', date: today, account: null, toAccount: null, person: null };

  const words = [];
  for (const token of input.trim().split(/\s+/).filter(Boolean)) {
    const t = token.toLowerCase();
    if (t === 'lent' || t === 'borrowed') result.kind = t;
    else if (t === 'transfer' || t === 'trf') result.kind = 'transfer';
    else if (t === 'atm') { result.kind = 'transfer'; result.toAccount = 'cash'; }
    else if (t === 'income' || t === 'received') result.kind = 'income';
    else {
      if (INCOME.has(t)) result.kind = 'income';
      words.push(token);
    }
  }

  const unlinked = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i].toLowerCase();
    if ((w === 'to' || w === 'from') && i + 1 < words.length) {
      const target = words[++i];
      if (!ACCOUNTS.has(target.toLowerCase())) result.person = target;
      else if (w === 'to') result.toAccount = target.toLowerCase();
      else result.account = target.toLowerCase();
    } else unlinked.push(words[i]);
  }

  const left = [];
  let dated = false;
  for (const token of unlinked) {
    const t = token.toLowerCase();
    const date = dated ? null : parseDate(t, today);
    if (date) { result.date = date; dated = true; }
    else if (ACCOUNTS.has(t) && !result.account) result.account = t;
    else if (ACCOUNTS.has(t) && result.kind === 'transfer' && !result.toAccount) result.toAccount = t;
    else left.push(token);
  }

  for (let i = left.length - 1; i >= 0; i--) {
    const amount = parseAmount(left[i]);
    if (amount === null) continue;
    if (amount <= 0) return null;
    left.splice(i, 1);
    if (CURRENCY.has(left[i]?.toLowerCase())) left.splice(i, 1);
    if (CURRENCY.has(left[i - 1]?.toLowerCase())) left.splice(i - 1, 1);
    return { ...result, paise: amount, description: left.join(' ') };
  }
  return null;
}
