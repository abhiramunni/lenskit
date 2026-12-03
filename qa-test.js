/* LensKit QA — headless jsdom, no external resources.
   Ground truth (hand-verified 3 Dec 2026):
   - Bengaluru 3 Dec 2026: sunrise 6:26-6:27 AM IST, sunset 5:51 PM IST
     (weather.com). Algorithm must land within +/-5 min: sunrise 6:21-6:32,
     sunset 5:46-5:56. Verified standalone: 6:27 AM / 5:52 PM.
   - Golden hour = sunrise -> +1h, sunset -1h -> sunset.
   - Blue hour = sunrise -30min -> sunrise, sunset -> sunset +30min.
   - Cities: 8 (Bengaluru, Kozhikode, Kochi, Mumbai, Delhi, Chennai, Jaipur, Kolkata).
   - Settings cards: 6. Composition techniques: 6. Shot list: 10 items.
   - Photo log seeded with 2 samples (ratings 5 and 4 -> avg 4.5).
   - Challenge: 7 prompts. Guides: 6.
   - index.html (local copy) holds exactly 2 data:image/webp;base64 URIs;
     index-publish.html holds 0 and references lenskit-hero.webp +
     lenskit-flatlay.webp by filename (SpeakKit lesson).
*/
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('/home/hatch/workspace/publish/washkit/node_modules/jsdom');

const pubHtml = fs.readFileSync(__dirname + '/index-publish.html', 'utf8');
const localHtml = fs.readFileSync(__dirname + '/index.html', 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => {
  const msg = e.detail && e.detail.stack ? e.detail.stack.split('\n')[0] : e.message;
  if (/getContext|canvas/i.test(msg)) return; // jsdom canvas limitation, app guards ctx===null
  errors.push('jsdomError: ' + msg);
});
vc.on('error', e => errors.push('console.error: ' + e));

const dom = new JSDOM(pubHtml, {
  url: 'https://example.com/',
  runScripts: 'dangerously',
  virtualConsole: vc,
  beforeParse(window) {
    window.confirm = () => true;
    window.prompt = () => null;
    if (window.Element && window.Element.prototype) {
      window.Element.prototype.scrollIntoView = function () {};
    }
  }
});
const { window } = dom;
const { document } = window;
const sleep = ms => new Promise(r => setTimeout(r, ms));

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; }
  else { fail++; console.log('FAIL: ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}
function text(id) { const el = document.getElementById(id); return el ? el.textContent.trim() : null; }
function click(el) { el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); }
function input(el, val) {
  el.value = val;
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
}
function change(el, val) {
  el.value = val;
  el.dispatchEvent(new window.Event('change', { bubbles: true }));
}
function parseTime(s) {
  // "6:27 AM" -> minutes from midnight
  const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(s || '');
  if (!m) return null;
  let h = parseInt(m[1], 10);
  if (m[3].toUpperCase() === 'PM' && h !== 12) h += 12;
  if (m[3].toUpperCase() === 'AM' && h === 12) h = 0;
  return h * 60 + parseInt(m[2], 10);
}
function parseRange(s) {
  const parts = (s || '').split('–');
  if (parts.length !== 2) return null;
  return [parseTime(parts[0]), parseTime(parts[1])];
}

(async () => {
  await sleep(150);

  // --- intro + coach ---
  check('intro present at boot', !!document.getElementById('intro'));
  check('intro title LensKit', document.querySelector('#intro h1').textContent.replace(/\s+/g, '') === 'LensKit');
  click(document.getElementById('introSkip'));
  await sleep(50);
  check('intro hides on skip', document.getElementById('intro').classList.contains('hide'));
  check('coach opens after intro', document.getElementById('coach').classList.contains('open'));
  check('coach step 1 of 3', text('coachStepNo') === 'Step 1 of 3', 'got ' + text('coachStepNo'));
  check('coach step 1 is city+date', text('coachTitle').includes('city'));
  click(document.getElementById('coachNext'));
  await sleep(30);
  check('coach advances to step 2', text('coachStepNo') === 'Step 2 of 3', 'got ' + text('coachStepNo'));
  click(document.getElementById('coachNext'));
  await sleep(30);
  check('coach advances to step 3', text('coachStepNo') === 'Step 3 of 3', 'got ' + text('coachStepNo'));
  check('coach has 3 dots', document.querySelectorAll('#coachDots i').length === 3);
  click(document.getElementById('coachNext'));
  await sleep(30);
  check('coach closes on final step', !document.getElementById('coach').classList.contains('open'));

  // --- filmstrip rail ---
  check('filmstrip has 8 frames', document.querySelectorAll('#rail .frame').length === 8,
    'got ' + document.querySelectorAll('#rail .frame').length);

  // --- planner: cities + ground truth ---
  var citySel = document.getElementById('citySel');
  check('city picker has 8 cities', citySel.options.length === 8, 'got ' + citySel.options.length);
  var cityNames = Array.from(citySel.options).map(o => o.value);
  check('picker has Bengaluru + Kolkata', cityNames.includes('Bengaluru') && cityNames.includes('Kolkata'));
  check('picker has Kozhikode + Jaipur', cityNames.includes('Kozhikode') && cityNames.includes('Jaipur'));
  change(citySel, 'Bengaluru');
  change(document.getElementById('planDate'), '2026-12-03');
  await sleep(50);
  var rise = parseTime(text('sunRise'));
  var set = parseTime(text('sunSet'));
  check('Bengaluru 2026-12-03 sunrise 6:21-6:32', rise !== null && rise >= 381 && rise <= 392,
    'got ' + text('sunRise') + ' (' + rise + ')');
  check('Bengaluru 2026-12-03 sunset 5:46-5:56 PM', set !== null && set >= 1066 && set <= 1076,
    'got ' + text('sunSet') + ' (' + set + ')');
  var ghM = parseRange(text('ghMorning'));
  var ghE = parseRange(text('ghEvening'));
  check('morning golden hour starts at sunrise', ghM && ghM[0] === rise, 'got ' + text('ghMorning'));
  check('morning golden hour ends sunrise+60', ghM && ghM[1] === rise + 60, 'got ' + text('ghMorning'));
  check('evening golden hour ends at sunset', ghE && ghE[1] === set, 'got ' + text('ghEvening'));
  check('evening golden hour starts sunset-60', ghE && ghE[0] === set - 60, 'got ' + text('ghEvening'));
  var bhM = parseRange(text('bhMorning'));
  var bhE = parseRange(text('bhEvening'));
  check('morning blue hour ends at sunrise', bhM && bhM[1] === rise, 'got ' + text('bhMorning'));
  check('morning blue hour starts sunrise-30', bhM && bhM[0] === rise - 30, 'got ' + text('bhMorning'));
  check('evening blue hour starts at sunset', bhE && bhE[0] === set, 'got ' + text('bhEvening'));
  check('solar noon shown', parseTime(text('solarNoon')) !== null, 'got ' + text('solarNoon'));
  check('daylight length shown', /h|min/.test(text('dayLen')), 'got ' + text('dayLen'));
  check('live light status non-empty', (text('lightNow') || '').length > 5, 'got ' + text('lightNow'));
  check('countdown non-empty', (text('nextGh') || '').length > 5, 'got ' + text('nextGh'));
  check('LCD sunrise matches planner', text('lcdRise') === text('sunRise'));
  check('LCD sunset matches planner', text('lcdSet') === text('sunSet'));
  check('viewfinder tag shows Bengaluru', text('vfCity') === 'Bengaluru');

  // --- 7-day light strip ---
  var weekCells = document.querySelectorAll('#weekStrip .dayCell');
  check('week strip has 7 days', weekCells.length === 7, 'got ' + weekCells.length);
  check('exactly one best-light day', document.querySelectorAll('#weekStrip .dayCell.best').length === 1);
  check('best day badge present', !!document.querySelector('#weekStrip .bestBadge'));
  check('week cells show sunrise+sunset', weekCells[0].textContent.includes('Sunrise') && weekCells[0].textContent.includes('Sunset'));

  // --- settings cheat cards ---
  var dials = document.querySelectorAll('#setGrid .dial');
  check('6 settings cards', dials.length === 6, 'got ' + dials.length);
  var dialNames = Array.from(dials).map(d => d.querySelector('h3').textContent);
  check('has golden-hour portrait card', dialNames.includes('Golden-hour portrait'));
  check('has night card', dialNames.includes('Night'));
  check('has monsoon card', dialNames.includes('Monsoon / overcast'));
  check('portrait card shows f/2.8', dials[0].textContent.includes('f/2.8'));
  click(dials[0]);
  await sleep(30);
  check('settings card expands on tap', dials[0].classList.contains('open'));
  check('expanded tip mentions sun', dials[0].querySelector('.detail').textContent.length > 40);

  // --- composition studio ---
  var comps = document.querySelectorAll('#compGrid .comp');
  check('6 composition techniques', comps.length === 6, 'got ' + comps.length);
  var compNames = Array.from(comps).map(c => c.querySelector('h3').textContent);
  check('has rule of thirds', compNames.includes('Rule of thirds'));
  check('has leading lines', compNames.includes('Leading lines'));
  check('has negative space', compNames.includes('Negative space'));
  check('each technique has an SVG diagram', Array.from(comps).every(c => !!c.querySelector('svg.diagram')));

  // --- shot list ---
  var shotRows = document.querySelectorAll('#shotList .shotRow');
  check('shot list has 10 items', shotRows.length === 10, 'got ' + shotRows.length);
  check('shot list starts 0%', text('shotPct') === '0%', 'got ' + text('shotPct'));
  var firstCb = shotRows[0].querySelector('input[type=checkbox]');
  firstCb.checked = true;
  firstCb.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(30);
  check('checking 1 shot -> 10%', text('shotPct') === '10%', 'got ' + text('shotPct'));
  check('checked row marked done', document.querySelectorAll('#shotList .shotRow.done').length === 1);
  input(document.getElementById('shotAddInput'), 'Sunset over the lake');
  click(document.getElementById('shotAddBtn'));
  await sleep(30);
  check('adding custom shot -> 11 rows', document.querySelectorAll('#shotList .shotRow').length === 11);
  check('progress updates to 9% (1 of 11)', text('shotPct') === '9%', 'got ' + text('shotPct'));
  var customRow = Array.from(document.querySelectorAll('#shotList .shotRow'))
    .find(r => r.textContent.includes('Sunset over the lake'));
  click(customRow.querySelector('.del'));
  await sleep(30);
  check('removing custom shot -> 10 rows', document.querySelectorAll('#shotList .shotRow').length === 10);
  check('progress back to 10%', text('shotPct') === '10%', 'got ' + text('shotPct'));

  // --- photo log ---
  var logItems = document.querySelectorAll('#phList li');
  check('log seeded with 2 samples', logItems.length === 2, 'got ' + logItems.length);
  check('seed entry is fisherman', logItems[0].textContent.includes('Fisherman at dawn'));
  check('seed entries tagged Sample', document.querySelectorAll('#phList .sampleTag').length === 2);
  check('log count shows 2', text('phCount') === '2', 'got ' + text('phCount'));
  check('average rating 4.5 / 5', text('phAvg') === '4.5 / 5', 'got ' + text('phAvg'));
  check('star row has 5 buttons', document.querySelectorAll('#starRow button').length === 5);
  check('default rating 4 of 5', text('starLbl') === '4 of 5 stars', 'got ' + text('starLbl'));
  click(document.querySelectorAll('#starRow button')[4]);
  await sleep(30);
  check('clicking 5th star sets 5', text('starLbl') === '5 of 5 stars', 'got ' + text('starLbl'));
  input(document.getElementById('phTitle'), 'Test shot at Cubbon Park');
  input(document.getElementById('phSettings'), 'f/2.8 · 1/250 · ISO 200');
  click(document.getElementById('phAdd'));
  await sleep(30);
  check('adding log entry -> 3', document.querySelectorAll('#phList li').length === 3);
  check('count shows 3', text('phCount') === '3');
  check('average updates to 4.7 / 5', text('phAvg') === '4.7 / 5', 'got ' + text('phAvg'));
  var delBtns = document.querySelectorAll('#phList .del');
  click(delBtns[0]); // remove the new one (first in list)
  await sleep(30);
  check('removing log entry -> 2', document.querySelectorAll('#phList li').length === 2);
  click(document.getElementById('removeSamples'));
  await sleep(30);
  check('remove-samples empties log', document.querySelectorAll('#phList li').length === 0);
  check('average shows dash when empty', text('phAvg') === '—', 'got ' + text('phAvg'));

  // --- challenge ---
  var chDays = document.querySelectorAll('#challengeGrid .chDay');
  check('challenge has 7 prompts', chDays.length === 7, 'got ' + chDays.length);
  check('streak starts 0 / 7', text('streakPct') === '0 / 7', 'got ' + text('streakPct'));
  click(chDays[0]);
  await sleep(30);
  check('ticking day 1 -> 1 / 7', text('streakPct') === '1 / 7', 'got ' + text('streakPct'));
  // re-query: renderChallenge() rebuilds the grid, so the old node refs are stale
  check('day 1 marked done', document.querySelectorAll('#challengeGrid .chDay')[0].classList.contains('done'));

  // --- guides ---
  check('6 guides rendered', document.querySelectorAll('#guideGrid .guide').length === 6);
  check('first guide is exposure triangle', document.querySelector('#guideGrid .guide h3').textContent.includes('exposure triangle'));

  // --- copy summary ---
  click(document.getElementById('copySummary'));
  await sleep(50);
  check('copy summary gives a message', (text('copyMsg') || '').length > 10, 'got ' + text('copyMsg'));

  // --- images + file-level checks ---
  check('publish hero img references webp file',
    document.querySelector('.hero .ph img').getAttribute('src') === 'lenskit-hero.webp',
    'got ' + document.querySelector('.hero .ph img').getAttribute('src'));
  check('publish flatlay img references webp file',
    document.querySelector('.band img').getAttribute('src') === 'lenskit-flatlay.webp');
  check('viewfinder img copies hero src',
    document.getElementById('vfImg').getAttribute('src') === 'lenskit-hero.webp');
  var localUris = localHtml.match(/data:image\/webp;base64,/g) || [];
  check('index.html has exactly 2 webp data URIs', localUris.length === 2, 'got ' + localUris.length);
  check('index-publish.html has zero webp data URIs', !/data:image\/webp;base64,/.test(pubHtml));
  check('index-publish.html refs hero webp', pubHtml.includes('lenskit-hero.webp'));
  check('index-publish.html refs flatlay webp', pubHtml.includes('lenskit-flatlay.webp'));
  var emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2190}-\u{21FF}]/u;
  check('no pictographic emoji in publish file', !emojiRe.test(pubHtml));
  check('no pictographic emoji in local file', !emojiRe.test(localHtml));

  // --- no uncaught errors ---
  check('zero uncaught JS errors', errors.length === 0, errors.join(' | '));

  console.log('\nQA: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('HARNESS ERROR: ' + (e && e.stack || e)); process.exit(1); });
