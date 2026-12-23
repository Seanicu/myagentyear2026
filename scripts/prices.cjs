// Maintainer-only. Pass a downloaded LiteLLM model_prices_and_context_window.json.
// Only fixed public text model IDs and standard token prices enter the runtime.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const input = fs.readFileSync(process.argv[2]);
const rows = JSON.parse(input);
const keep =
  /^(?:gpt-(?:4o|4\.1|[56](?:\.\d+)?)(?:-(?:mini|nano|codex|pro|sol|luna|terra|astra|max))*|o[134](?:-mini)?|claude-(?:opus|sonnet|haiku|fable)-\d(?:-\d)?|gemini-\d\.\d-(?:pro|flash)(?:-lite)?(?:-preview)?|deepseek-(?:chat|reasoner|v4-(?:flash|pro)))$/;
const rates = {};
for (const id of Object.keys(rows).sort()) {
  const r = rows[id];
  if (!keep.test(id)) continue;
  const values = [
    r.input_cost_per_token,
    r.output_cost_per_token,
    r.cache_read_input_token_cost,
    r.cache_creation_input_token_cost,
  ];
  if (!values.slice(0, 2).every((n) => n > 0)) continue;
  rates[id] = values.map((v) => (v == null ? null : +(v * 1e6).toFixed(6)));
}
if (!rates['gpt-5.4'] || !rates['claude-sonnet-4-6']) throw Error('Incomplete price map');
const header =
  '// LiteLLM | https://github.com/BerriAI/litellm/blob/main/model_prices_and_context_window.json\n' +
  '// Retrieved ' +
  new Date().toISOString().slice(0, 10) +
  ' | SHA256 ' +
  createHash('sha256').update(input).digest('hex') +
  '\n' +
  '// Standard USD / 1M tokens: input, output, cache read, cache write (5 min).\n';
fs.writeFileSync(
  'src/rates.cjs',
  header +
    'module.exports = {\n' +
    Object.entries(rates)
      .map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v) + ',')
      .join('\n') +
    '\n};\n',
);
