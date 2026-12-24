const { catalog, translator } = require('./presets.cjs');
function voice(s, en, presets = catalog()) {
  const { impressions, scenes, keywords } = presets.impression;
  const { letters, evidence } = presets.letter;
  const { prompts, actions } = presets.phrases;
  const i = +en,
    r = s.rhythm;
  const habits = s.behaviors.filter((b) => b.sessions >= 3 && b.days >= 3);
  const callback = habits.some((b) => b.id === 'finish') && s.finish >= 3 && s.returns * 2 > s.finish;
  // A line about last edits needs a return, not just the word "last".
  const regular = habits.filter((b) => b.id !== 'finish');
  // Leave the leading request to the direction card when a second,
  // comparably frequent habit gives the handoff a different story.
  const controls = s.yearbook?.language.controls || [];
  const scope = controls.find((c) => c.id === 'scope' && c.sessions >= 5);
  const separate = scope && controls[0]?.id === regular[0]?.id && scope.sessions * 2 >= controls[0].sessions;
  const b = callback ? habits.find((x) => x.id === 'finish') : separate ? scope : regular[0];
  const pattern = r.revisits >= 3 ? 'revisit' : r.late >= 3 && r.late * 4 >= s.users ? 'night' : 'start';
  const id = b?.id || pattern;
  const topic = s.yearbook?.language.uses.find(
    (t) => t.sessions >= 3 && t.messages >= 5 && ['design', 'research', 'writing', 'code'].includes(t.id),
  );
  const other = regular.find((x) => x.id !== id);
  const focus = topic?.id || other?.id || (pattern !== 'start' ? pattern : id);

  const scene = s.yearbook?.language.paths.map((p) => scenes[p.from + '>' + p.to]).find(Boolean);
  const observed = !!scene || focus !== 'start';
  const copy = translator({ en, presets });
  const why = callback
    ? copy('letter.finish', s)
    : b
      ? copy(id === 'scope' ? 'letter.scope' : 'letter.habit', {
          sessions: b.sessions,
          habit: evidence[id][i],
        })
      : copy('letter.' + id, { revisits: r.revisits, late: r.late, users: s.users });
  return {
    observed,
    handoff: id !== 'start',
    dialects: s.language.prompts.map(([key, count]) => [prompts[key][i], count]),
    actions: s.language.verbs.map((v) => [actions[v.label]?.[i] ?? v.label, v.count]),
    keywords: s.keywords.map(([key]) => keywords[key][i]),
    impression: (scene || impressions[focus])[i],
    letter: letters[id][i],
    why,
  };
}
const { impressions } = catalog().impression;
const { letters, evidence } = catalog().letter;
const habitNames = {
  finish: 'One last edit',
  ...Object.fromEntries(Object.entries(evidence).map(([id, pair]) => [id, pair[1]])),
};
module.exports = { voice, habitNames, impressions, letters };
