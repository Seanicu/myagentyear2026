// Only the editor supplies a draft. Never put unpublished alternatives into a report.
function catalog(theme, draft) {
  if (theme === 'paper') return require('./paper-frozen.json');
  return draft || require('./presets.json');
}

function translator({ theme, presets, en }) {
  const data = catalog(theme, presets);
  return (path, values = {}) => {
    const [page, key] = path.split('.');
    return data[page].text[key][en ? 1 : 0].replace(/\{(\w+)\}/g, (_, name) => values[name]);
  };
}

module.exports = { catalog, translator };
