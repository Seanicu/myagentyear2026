// Local review records only. No template or preset writes.
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const root = path.resolve(__dirname, '../.studio');
function directory(base, id) {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id) || typeof id !== 'string')
    throw Error('工作区编号无效');
  const dir = path.join(base, id);
  for (const p of [base, dir])
    if (fs.existsSync(p) && !fs.lstatSync(p).isDirectory()) throw Error('工作区路径无效');
  return dir;
}
function read(dir, file, fallback) {
  const p = path.join(dir, file);
  if (!fs.existsSync(p)) return fallback;
  if (!fs.lstatSync(p).isFile()) throw Error('工作区文件无效');
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}
function write(dir, name, value) {
  const tmp = path.join(dir, randomUUID() + '.tmp');
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  fs.renameSync(tmp, path.join(dir, name));
}
function journal(base = root, { id, revision, records }) {
  const dir = directory(base, id);
  const old = read(dir, 'current.json', { revision: 0, records: {} });
  const receipts = read(dir, 'integrated.json', []);
  if (records === undefined) return { revision: old.revision, receipts };
  if (
    !records ||
    Array.isArray(records) ||
    typeof records !== 'object' ||
    Object.keys(records).some((k) => !/^([a-f0-9-]{36}|transitions|templates)$/.test(k))
  )
    throw Error('记录格式无效');
  if (JSON.stringify(records) === JSON.stringify(old.records)) return { revision: old.revision };
  if (revision !== old.revision) return { conflict: true, error: '另一窗口已更新记录，请刷新后继续' };
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const changed = {};
  for (const k of new Set([...Object.keys(old.records), ...Object.keys(records)])) {
    if (JSON.stringify(old.records[k]) !== JSON.stringify(records[k])) changed[k] = records[k] ?? null;
  }
  const date = new Date().toISOString();
  const next = old.revision + 1;
  // One immutable delta per revision. current.json is the commit point.
  write(dir, 'revision-' + String(next).padStart(6, '0') + '.json', { revision: next, date, changed });
  write(dir, 'current.json', { revision: next, date, records });
  return { revision: next };
}
// Run only after porting the exact reviewed properties to source. The client
// consumes receipts once and leaves any more recent edits in place.
function accept(base, id, revision, variant, fields) {
  const dir = directory(base, id),
    current = read(dir, 'current.json', null);
  if (!current || current.revision !== revision || !fields.length) throw Error('请核对当前记录版本与字段');
  const record = current.records[variant];
  const changes = fields.map((field) => {
    const item = record?.changes?.find((x) => x.field === field);
    if (!item) throw Error('未知字段 ' + field);
    return item;
  });
  const receipts = read(dir, 'integrated.json', []);
  receipts.push({ id: randomUUID(), revision, variant, changes });
  write(dir, 'integrated.json', receipts);
}
if (require.main === module) {
  const [cmd, id, rev, v, ...fields] = process.argv.slice(2);
  if (cmd !== 'accept') throw Error('accept <workspace> <revision> <variant> <fields...>');
  accept(root, id, Number(rev), v, fields);
}
module.exports = { journal, accept };
