const rates = require('./rates.cjs');
const { validSplit } = require('./usage.cjs');

// Model families are lossy. Only a recognized public variant can be priced.
function sku(raw) {
  if (typeof raw !== 'string') return;
  const id = raw
    .toLowerCase()
    .split('/')
    .pop()
    .replace(/-20\d\d-?\d\d-?\d\d$/, '');
  if (Object.hasOwn(rates, id)) return id;
}
function display(e) {
  if (!e.sku) return e.model;
  return e.sku
    .replace(/^gpt-/, 'GPT-')
    .replace(
      /^claude-(\w+)-(\d+)-?(\d*)$/,
      (_, family, v, minor) =>
        'Claude ' + family[0].toUpperCase() + family.slice(1) + ' ' + v + (minor ? '.' + minor : ''),
    )
    .replace(/^gemini-/, 'Gemini ')
    .replace(/^deepseek-/, 'DeepSeek ')
    .replace(
      /-(mini|nano|codex|pro|flash|lite|preview|max|sol|luna|terra|astra)/g,
      (_, word) =>
        ' ' + (['mini', 'nano', 'preview'].includes(word) ? word : word[0].toUpperCase() + word.slice(1)),
    );
}
function estimate(rows) {
  let micros = 0,
    covered = 0;
  for (const { sku, parts: p, tokens } of rows) {
    if (!Object.hasOwn(rates, sku) || !validSplit(p, tokens)) continue;
    const [input, output, read, write] = rates[sku];
    const cached = p.cached ?? 0,
      created = p.created ?? 0;
    if ((cached && read == null) || (created && write == null)) continue;
    micros += (p.input - cached - created) * input + p.output * output + cached * read + created * write;
    covered += tokens;
  }
  return { usd: covered ? micros / 1e6 : null, covered };
}

// Project Gutenberg UTF-8 editions, including headings. See GUIDE.md for counting rules.
const books = {
  zh: [
    ['三国演义', 484872],
    ['西游记', 588721],
    ['红楼梦', 724620],
  ],
  en: [
    ['The Great Gatsby', 48443],
    ['Pride and Prejudice', 127508],
    ['Moby-Dick', 214053],
  ],
};
function equivalent(tokens, lang) {
  if (!tokens) return;
  const units = tokens * (lang === 'en' ? 0.75 : 1);
  const [book, length] = books[lang].findLast(([, n]) => units >= n) || books[lang][0];
  return { book, copies: units / length };
}
module.exports = { sku, display, estimate, equivalent };
