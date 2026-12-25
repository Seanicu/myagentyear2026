// Use the same plan and SVG renderers as export. Only change the fictional example.
const { options } = require('../src/cli.cjs');
const { demo } = require('../src/demo.cjs');
const { merge } = require('../src/merge.cjs');
const { summarize } = require('../src/metrics.cjs');
const { plan } = require('../src/report/plan.cjs');
const { story } = require('../src/report/story.cjs');
const { artwork } = require('../src/report/art.cjs');
const { translator } = require('../src/report/presets.cjs');
const fixtures = new Map();

function preview({ presets, theme, lang, page, field }) {
  const en = lang === 'en';
  if (!['cosmos', 'proof', 'mint'].includes(theme) || !Object.hasOwn(presets, page))
    throw Error('未知模板或卡片');
  const opts = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai', '--lang', lang, '--theme', theme]);
  const cacheKey = theme + lang;
  if (!fixtures.has(cacheKey)) fixtures.set(cacheKey, summarize(merge([demo(opts)]), opts));
  const s = fixtures.get(cacheKey);
  const posterPlan = plan(s, en, theme, presets);
  const d = story(
    { ...s, posterPlan },
    {
      ...opts,
      presets,
      ...(page === 'closing' && field?.[1] === 'firstWords' ? { opening: en ? 'Hello!' : '你好！' } : {}),
      ...(page === 'phrases' && field?.[1] === 'quote'
        ? { quote: { text: en ? 'Continue' : '继续', count: 15, sessions: 7 } }
        : {}),
    },
  );
  const item = d.plan.find((x) => x.id === page);
  const [group, key, side] = field || [];
  const copy = translator(d);
  let note = '';
  if (group) {
    if (!Object.hasOwn(presets[page], group) || !Object.hasOwn(presets[page][group], key))
      throw Error('未知字段');
    const value = presets[page][group][key][+en];
    const lead = (row) => [row, ...item.rows.filter((x) => x.id !== key)].slice(0, item.rows.length);
    switch (group) {
      case 'labels':
      case 'reminders':
        item.reminder = presets.direction.reminders[key][+en];
        item.rows = lead({
          id: key,
          sessions: item.rows[0].sessions + 1,
          label: presets.direction.labels[key][+en],
        });
        break;
      case 'cosmosPoles':
        item.rows = item.rows.map((x) => ({ ...x, hits: x.id === key ? x.n : 0 }));
        break;
      case 'poles':
        item.rows = item.rows.map((x) => ({ ...x, n: 100, hits: x.id === key ? (side ? 95 : 5) : 50 }));
        break;
      case 'impressions':
      case 'scenes':
        item.impression = value;
        break;
      case 'keywords':
        d.keywords = [value, ...d.keywords.filter((x) => x !== value)].slice(0, 5);
        break;
      case 'letters':
        d.letter = value;
        break;
      case 'tasks':
        item.rows = lead({ ...item.rows[0], id: key, label: value });
        break;
      case 'tools':
        item.rows[0] = [value, item.rows[0][1]];
        break;
      case 'actions':
        d.dialects = [];
        d.actions = [[value, 226], ...d.actions.filter(([x]) => x !== value)].slice(0, 4);
        break;
      case 'prompts':
        d.dialects = d.dialects.map(([x, n]) => [x, x === value ? 128 : n]);
        break;
      case 'evidence':
        d.letter = presets.letter.letters[key][+en];
        note = copy(key === 'scope' ? 'letter.scope' : 'letter.habit', { sessions: 12, habit: value });
        break;
      case 'text':
        if (page === 'direction') {
          if (['aFewThings', 'tiedCaption'].includes(key)) item.rows[1].sessions = item.rows[0].sessions;
          if (key === 'caption') note = item.caption;
          if (key === 'tiedCaption') note = value;
        }
        if (page === 'style') {
          if (key === 'aCloseSplit') item.rows = item.rows.map((x) => ({ ...x, n: 100, hits: 50 }));
          if (key === 'caption') note = value;
        }
        if (page === 'impression') {
          if (['yourYearInWords', 'whatYouWorkedOn', 'inYourMessages'].includes(key)) delete item.impression;
          if (['whatYouWorkedOn', 'together', 'yourProjects'].includes(key))
            item.use = presets.uses.tasks.design[+en];
          if (['yourProjects', 'yourFirstChat', 'firstMessage'].includes(key)) d.keywords = [];
        }
        if (page === 'letter' && !['toTheNextAgent', 'thePreviousAgent'].includes(key)) {
          const id = key === 'habit' ? 'verify' : key;
          d.letter = presets.letter.letters[id][+en];
          note = copy('letter.' + key, {
            sessions: 12,
            habit: presets.letter.evidence[id]?.[+en],
            finish: 8,
            returns: 6,
            revisits: 19,
            late: 72,
            users: 350,
          });
        }
        if (page === 'phrases') {
          item.thanks = 13;
          if (['thankYou', 'youGaveThanksInMessages', 'yourProgrammingLanguage'].includes(key))
            d.dialects = d.actions = [];
          if (['yourFrequentCommands', 'codeInPlainEnglish', 'msgs', 'youAlsoGaveThanksIn'].includes(key))
            d.dialects = [];
          if (['yourConversationStyle', 'messagesInThreads'].includes(key)) d.quote = true;
        }
        if (
          page === 'courtesy' &&
          ['thanksTrend', 'politeTrend', 'fewThanks', 'noThanks', 'please', 'thanks', 'sorry'].includes(key)
        ) {
          note = copy('courtesy.' + key, { first: '5%', last: '19%', n: 100, thanks: 1, messages: 11 });
        } else if (
          page === 'courtesy' && theme !== 'cosmos' &&
          ![
            'proofMessages',
            'proofThanks',
            'heading',
            'prefix',
            'youReWelcome',
            'ofYourMessagesUsedPolite',
          ].includes(key)
        ) {
          item.mode = 'warm';
          item.annual = { hits: 32, n: 100 };
          if (['ofAnalyzedMessagesIncludedA', 'youSaidThanksInOf'].includes(key))
            note = copy('courtesy.' + key, { hits: 32, n: 100, thanks: 26 });
          else if (key !== 'ofYourMessagesIncludedA') item.title = value;
          if (/Lately|PoliteOver|Less$/.test(key)) {
            const rise = /more|PoliteOver/.test(key);
            item.windows = ['01', '12'].map((m, i) => ({
              start: '2026-' + m + '-01',
              end: '2026-' + m + '-28',
              n: 100,
              hits: i === +rise ? 32 : 5,
            }));
          }
        }
        if (page === 'typing') {
          const samples = ['cosmosBrief', 'cosmosConcise', 'cosmosDetailed', 'cosmosEssay'];
          const winner = samples.indexOf(key);
          if (winner >= 0) {
            item.bins = [10, 10, 10, 10];
            item.bins[winner] = 70;
            item.n = item.bins.reduce((a, b) => a + b);
            const lengths = [6, 42, 160, 480];
            item.max = lengths[3];
            item.characters = item.bins.reduce((sum, n, i) => sum + n * lengths[i], 0);
          }
        }
        if (page === 'usage') {
          if (key === 'cosmosVolumes')
            d.billing.books = copy('usage.cosmosVolumes', { amount: copy('usage.approx', { copies: 2 }), book: en ? 'Encyclopaedia Britannica' : '永乐大典' });
          if (key === 'tiny')
            d.billing.books = copy('usage.books', { amount: value, book: en ? 'Hamlet' : '红楼梦' });
          if (key === 'confirmedPaid') d.billing.paid = '¥320';
          if (key === 'channels' || key === 'usageUnavailable')
            Object.assign(d.billing, { tokens: null, audit: key === 'channels' ? 3 : 0 });
        }
        if (page === 'work') {
          if (/subagents|RecordedRole|shareOf/i.test(key))
            Object.assign(item, {
              unit: 'tokens',
              tokens: 2500,
              known: 10000,
              title: copy('work.aLittleHelpFromSubagents'),
            });
          if (/recordedTool|shareOf/.test(key)) note = value;
        }
        if (page === 'days') {
          if (key === 'daysTied') item.peaks = [item.peaks[0], { ...item.peaks[0], day: '2026-01-10' }];
          if (key === 'fewerToMore') item.peaks = [];
        }
        if (page === 'rhythm') {
          if (key === 'daysTied') d.weekdays = Array(7).fill(120);
          if (key.startsWith('aPeakHour') || key === 'tiedBusiest')
            d.hourly = d.hourly.map((n, i) => (i === 8 || i === 20 ? 1000 : n));
        }
        if (page === 'models') {
          if (/^(models|yourFavorite|yourMost|thisMonth)/.test(key)) item.title = value;
          if (key.startsWith('cosmos')) item.lead = key === 'cosmosOther' ? 'Qwen' : key.slice(6);
          if (key === 'geminiFamily') item.lead = 'Gemini';
          if (['aTie', 'modelMix', 'monthByMonth', 'modelsThisYear', 'modelsThisMonth'].includes(key))
            delete item.lead;
          if (key === 'aTie') d.models = { ...d.models, annual: { ...d.models.annual, status: 'tie' } };
          if (key === 'tokens') item.unit = 'tokens';
          if (
            ['modelMix', 'unit', 'tokens', 'yourMessages', 'modelsThisMonth', 'thisMonthSLeader'].includes(
              key,
            )
          )
            d.models = { ...d.models, months: [d.models.months.find((m) => m.known)] };
        }
        if (page === 'thread' && key === 'cosmosSeason')
          d.thread = { ...d.thread, span: 78, first: '2026-06-01', last: '2026-08-17' };
        if (page === 'thread' && key === 'cosmosAcross')
          d.thread = { ...d.thread, span: 185, first: '2026-03-01', last: '2026-09-01' };
        if (page === 'thread' && ['yourThreadWithTheMost', 'messages', 'fromTheFirstMessageTo'].includes(key))
          d.thread = { ...d.thread, span: 1 };
        break;
    }
  }
  const svg = artwork({ ...d, editorBase: true }, [page]).cards[0].replace(/xlink:href="optics:(\d+)"/, 'xlink:href="/optics/$1.jpg"');
  if (page === 'rhythm' && theme === 'cosmos') {
    // One preview can be mounted with different pinned variants or in the player.
    const ridge = require('../src/report/light.cjs').clock(d.hourly, true);
    return { svg, ridge, note };
  }
  return { svg, note };
}
module.exports = { preview };
