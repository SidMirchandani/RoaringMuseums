// Regenerates docs/CONTENT.md from js/content.js - the full history content of the museum in one readable file.
//   node tools/content-md.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { ROOMS, TOUR, EXHIBITS, TOKENS, ITEMS, EQ, BIBLIOGRAPHY, MEDIA_CREDITS, SWBATS, EFFACTS, TESTS } from '../js/content.js';

const order = [];
for (const k of TOUR) { order.push(k); if (k === 'w2') order.push('nook'); if (k === 'w5') order.push('speak'); }
const L = ['# The Roaring Society - Museum Content', '',
  'Everything the museum teaches, room by room: every exhibit\'s text, quotes, data and sources, the Game mode questions, and the bibliography.',
  'Generated from `js/content.js` (the source of truth) by `node tools/content-md.mjs` - rerun it after changing content.', '',
  '**Topic:** 1920s American society (Team C, "The Roaring Society"; Savvas 12.6 / AP Henretta ch. 21) - the Great Migration and racial violence, the Red Scare and immigration restriction, the birth of the ACLU, *Gitlow v. New York*, and the intended and unintended effects of Prohibition.', '',
  '## Essential Questions', ''];
for (const [k, q] of Object.entries(EQ)) L.push(`- **${k}** - ${q}`);
L.push('', '## SWBATs (Team C objectives)', '', "Each room's entry banner names the SWBAT it covers.", '');
SWBATS.forEach((s, i) => L.push(`${i + 1}. ${s} - ${order.filter((k) => ROOMS[k].swbat === i + 1).map((k) => ROOMS[k].name).join(', ')}`));
L.push('', '## Contents', '');
for (const k of order) L.push(`- [${ROOMS[k].num === 'Secret' ? 'Secret · ' : ROOMS[k].num + ' · '}${ROOMS[k].name}](#${slug(ROOMS[k].name)})`);
L.push('- [WWI Effacts](#wwi-effacts)', '- [Room Tests and the Final Test](#room-tests-and-the-final-test)', '- [Game Mode Questions](#game-mode-questions)', '- [Bibliography](#bibliography)', '');

function slug(s) { return s.toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/ +/g, '-'); }
const where = (ex) => ex.station ? `Final Room station: ${{ bib: 'Bib', test: 'Test', eqs: 'EQs', final: 'Final', download: 'Download' }[ex.station]}` : ex.centerpiece ? 'Centerpiece (3D object)' : ex.sign ? 'Sign' : ex.at ? `${{ N: 'North', S: 'South', E: 'East', W: 'West' }[ex.at[2]]} wall` : '';

for (const k of order) {
  const r = ROOMS[k];
  L.push(`## ${r.name}`, '', `*${r.num === 'Secret' ? 'Secret room' : r.num} - ${r.blurb}.*`, '');
  if (r.swbat) L.push(`**SWBAT ${r.swbat}:** ${SWBATS[r.swbat - 1]}`, '');
  if (r.narrator) L.push(`**Tour guide:** ${r.narrator}`, '');
  for (const it of ITEMS.filter((x) => x.room === k)) L.push(`**Hidden item:** ${it.name} - ${it.line}`, '');
  for (const ex of EXHIBITS.filter((e) => e.room === k)) {
    if (ex.bibliography) { L.push(`### ${ex.title}`, '', '*Final Room station: Bib.* Click the card catalog to open the full bibliography (below).', ''); continue; }
    L.push(`### ${ex.title}`, '');
    const meta = [ex.kind, ex.date, where(ex), ex.eq?.length ? 'EQ ' + ex.eq.join(', ') : ''].filter(Boolean).join(' · ');
    if (meta) L.push(`*${meta}*`, '');
    if (ex.sign && !ex.team) { L.push(`> **${ex.sign.heading}**${ex.sign.sub ? ' - ' + ex.sign.sub : ''}  `); for (const l of ex.sign.lines) if (l.trim()) L.push(`> ${l.trim()}  `); L.push(''); }
    if (ex.team) { const names = [...readFileSync(new URL('../js/config.js', import.meta.url), 'utf8').matchAll(/role: '([^']*)', name: '([^']+)'/g)].map((m) => (m[1] ? m[1] + ': ' : '') + m[2]); L.push('**Team C (11-2):** ' + names.join(' · '), ''); continue; }
    if (ex.img || ex.video) L.push(`**${ex.video ? 'Film' : 'Image'}:** ${ex.caption || ''}${ex.video ? ` (\`${ex.video}\`)` : ''}`, '');
    if (ex.body) { for (const p of ex.body) L.push(`- ${p}`); L.push(''); }
    if (ex.quote) L.push(`> "${ex.quote.text}"  `, `> - ${ex.quote.who}`, '');
    if (ex.chart) {
      const c = ex.chart; L.push(`**${c.title}** (${c.date}; ${c.unit})`, '', `| | ${c.groups.join(' | ')} |`, `|---|${c.groups.map(() => '---').join('|')}|`);
      for (const s of c.series) L.push(`| ${s.name || ''} | ${s.values.join(' | ')} |`); L.push('');
    }
    if (ex.list) { L.push(`**${ex.list.title}**`, ''); for (const i of ex.list.items) L.push(`- ${i}`); L.push(''); }
    if (ex.effects) { L.push('| Intended effects | Unintended effects |', '|---|---|'); const n = Math.max(ex.effects.intended.length, ex.effects.unintended.length); for (let i = 0; i < n; i++) L.push(`| ${ex.effects.intended[i] || ''} | ${ex.effects.unintended[i] || ''} |`); L.push(''); }
    if (ex.fx) { for (const n of ex.fx) L.push(`> **WWI Effact #${n}:** ${EFFACTS[n - 1]}  `); L.push(''); }
    if (ex.answers) for (const a of ex.answers) { L.push(`**EQ ${a.eq}** - ${EQ[a.eq]}`, '', `*${a.answer}*`, ''); for (const e of a.evidence) L.push(`- ${e}`); L.push(''); }
    if (ex.recap) { for (const [rk, t] of ex.recap) L.push(`- **${ROOMS[rk].num} · ${ROOMS[rk].name} (SWBAT ${ROOMS[rk].swbat}):** ${t}`); L.push(''); }
    if (ex.station === 'test') L.push('The questions are under [Room Tests and the Final Test](#room-tests-and-the-final-test).', '');
    if (ex.centerpiece && TESTS[ex.room]) L.push('This centerpiece also holds the room test (see [Room Tests and the Final Test](#room-tests-and-the-final-test)).', '');
    if (ex.source) L.push(`*Source: ${ex.source}*`, '');
  }
}

L.push('## WWI Effacts', '', `From the class handout "'Effacts' of WWI on America" (american-historama.org). Each exhibit's popup shows the Effacts it illustrates.`, '');
EFFACTS.forEach((e, i) => { const at = EXHIBITS.filter((x) => x.fx?.includes(i + 1)).map((x) => x.title); L.push(`${i + 1}. ${e}${at.length ? ` - *Exhibits:* ${at.join('; ')}` : ''}`); });
L.push('');
L.push('## Room Tests and the Final Test', '', 'Each centerpiece holds a 5-question room test; the Final Room\'s Test station holds the final test. The correct answer is in bold.', '');
for (const [k, qs] of Object.entries(TESTS)) {
  L.push(`### ${k === 'final' ? 'The Final Test (Final Room)' : `${ROOMS[k].num === 'Secret' ? ROOMS[k].name + ' (secret room)' : ROOMS[k].num + ' · ' + ROOMS[k].name} test`}`, '');
  qs.forEach((q, i) => { L.push(`${i + 1}. ${q.q}`, ''); q.options.forEach((o, j) => L.push(`   - ${'ABCD'[j]}. ${j === q.answer ? `**${o}**` : o}`)); L.push('', `   *Why:* ${q.why}`, ''); });
}
L.push('## Game Mode Questions', '', 'Press **G**: one token per room. Clicking a token asks its question; the correct answer is in bold.', '');
for (const t of TOKENS) {
  L.push(`### ${t.name} (${ROOMS[t.room].num} · ${ROOMS[t.room].short})`, '', t.q, '');
  t.options.forEach((o, i) => L.push(`- ${'ABCD'[i]}. ${i === t.answer ? `**${o}**` : o}`)); L.push('');
}
L.push('## Bibliography', '', 'Works Cited (MLA 9th ed.), as shown in the Final Room card catalog (the Bib station).', '');
for (const b of BIBLIOGRAPHY) L.push(`- ${b}`);
L.push('', '**Media**', '');
for (const b of MEDIA_CREDITS) L.push(`- ${b}`);
L.push('', 'Every image and film is also credited on its exhibit above. Media sources are in `assets/media-manifest.json`.', '');

writeFileSync(new URL('../docs/CONTENT.md', import.meta.url), L.join('\n'));
console.log('docs/CONTENT.md:', L.length, 'lines');
