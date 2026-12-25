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
// Public display identifiers are independent of the much smaller price table.
// Never retain an arbitrary provider suffix or user-defined alias in a pack.
function geminiVariant(raw) {
  if (typeof raw !== 'string') return;
  const id = raw.toLowerCase().split('/').pop().replace(/[ _]+/g, '-')
    .replace(/-\((?:low|medium|high|thinking)\)$/, '');
  // Antigravity reports model codenames with a separate reasoning level.
  const codename = id.match(/^gemini-(4-(?:carbon|hydrogen|neon)|helium)(?:-tiered)?(?:-(?:low|medium|high))?$/);
  if (codename) return 'gemini-' + codename[1];
  if (/^gemini-[1-9](?:\.\d{1,2})?-(?:pro|flash(?:-lite)?|ultra)(?:-preview)?$/.test(id)) return id;
}
function display(e) {
  const id = e.sku || e.variant;
  if (!id) return e.model;
  return id
    .replace(/^gpt-/, 'GPT-')
    .replace(
      /^claude-(\w+)-(\d+)-?(\d*)$/,
      (_, family, v, minor) =>
        'Claude ' + family[0].toUpperCase() + family.slice(1) + ' ' + v + (minor ? '.' + minor : ''),
    )
    .replace(/^gemini-helium$/, 'Gemini Helium')
    .replace(/^gemini-/, 'Gemini ')
    .replace(/^deepseek-/, 'DeepSeek ')
    .replace(
      /-(mini|nano|codex|pro|flash|lite|preview|max|carbon|hydrogen|neon|sol|luna|terra|astra)/g,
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
// Approximate full-set lengths. Sources and conversion assumptions are in GUIDE.md.
const cosmosBooks = {
  zh: [books.zh.at(-1), ['永乐大典', 370000000]],
  en: [books.en.at(-1), ['Encyclopaedia Britannica', 44000000]],
};
function equivalent(tokens, lang, theme) {
  if (!tokens) return;
  const units = tokens * (lang === 'en' ? 0.75 : 1);
  const choices = (theme === 'cosmos' ? cosmosBooks : books)[lang];
  const [book, length] = choices.findLast(([, n]) => units >= n) || choices[0];
  if (theme === 'cosmos' && length === choices[1][1]) return { book, copies: units / length, volumes: true };
  return { book, copies: units / length };
}
module.exports = { geminiVariant, sku, display, estimate, equivalent };
