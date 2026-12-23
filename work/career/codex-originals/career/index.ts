import './career.css';
import * as S from './state';
import { Heat, Road } from './sim';
import { drive, compounds, snapshot, time, type Checkpoint } from './drive';
const { classes, teams, tracks, calendars, colors, me, venue, place, goals, seasonEnd, levelOf, nameOf } = S;
const root = document.getElementById('app')!;
const button = (id: string, label: string, disabled = false, primary = false) =>
  `<button data-do="${id}" class="${primary ? 'go' : ''}" ${disabled ? 'disabled' : ''}>${label}</button>`;
const format = (x: number) => x.toLocaleString('en-US');
const plus = (x: number) => (x > 0 ? '+' : '') + x;
const teamName = (i: number) => `<i style="background:${colors[i]}"></i>${teams[i]}`;
const key = 'apex.career.1';
const options = (items: string[], i: number) =>
  items.map((name, j) => `<option value="${j}" ${i === j ? 'selected' : ''}>${name}</option>`).join('');
const countries = new Intl.DisplayNames(['en'], { type: 'region' });
const list =
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW HK PR'
    .split(' ')
    .map((x) => countries.of(x)!)
    .sort();
type Save = { c: S.Career; checkpoint?: Checkpoint };
let c: S.Career,
  checkpoint: Checkpoint | undefined,
  tab = 'Weekend',
  message = '',
  busy = false;
let routes: Record<string, { length: number; points: number[][] }>;
const save = () => {
  try {
    localStorage.setItem(key, JSON.stringify({ c, checkpoint }));
  } catch {
    alert('Save failed. Free up browser storage before leaving.');
  }
};
const standings = () =>
  `<table><thead><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Wins</th><th>Pts</th></tr></thead><tbody>${S.order(
    c,
  )
    .map(
      (i, j) =>
        `<tr class="${i === me(c) ? 'you' : ''}"><td>${j + 1}</td><td>${nameOf(c, i)}${i === me(c) + 1 ? ' · teammate' : ''}</td><td>${teamName(i >> 1)}</td><td>${c.wins[i]}</td><td>${c.stats[i]}</td></tr>`,
    )
    .join('')}</tbody></table>`;
function shell(html: string) {
  root.innerHTML = `<div class="career-wrap"><header><strong>APEX <em>//</em> CIRCUIT <span>Career</span></strong><a href="./">Exit to game ↗</a></header>${html}
 <footer>Local career · Saves in this browser · <a href="https://sketchfab.com/3d-models/f48f8e66bba6492eadc000d2585b6a32" target="_blank" rel="noopener">Kart · scailman (CC BY)</a> &nbsp; / &nbsp; <a href="./career/Kenney.txt" target="_blank">Kenney · Car Kit</a> &nbsp; / &nbsp; <a href="./career/Circuits.txt" target="_blank">T. Bacinger · Circuit data</a></footer></div>`;
}
function create() {
  root.dataset.tier = '0';
  root.scrollTop = 0;
  shell(`<div class="intro"><div class="cover"><small>5 championships &nbsp; / &nbsp; 48 race weekends</small><h1>Road to <em>F1</em></h1>
 <p>Karting &nbsp; / &nbsp; F4 &nbsp; / &nbsp; F3 &nbsp; / &nbsp; F2 &nbsp; / &nbsp; World Championship</p></div>
 <form><section><h3><em>01</em> Driver licence</h3><label>Driver name<input name="driver" required maxlength="22" placeholder="Your name" autocomplete="off"></label>
 <label>Nationality<select name="nation">${options(list, list.indexOf('United States'))}</select></label>
 <label>AI competition<select name="level">${options(S.levels, 1)}</select></label>
 <p>Change pace and steering assistance between weekends.</p></section>
 <section><h3><em>02</em> Choose your kart team</h3>${teams
   .slice(0, 4)
   .map(
     (_, i) =>
       `<label class="seat"><input type="radio" name="team" value="${i}" ${i === 0 ? 'checked' : ''}><span>${teamName(i)}</span><small>Target P${S.target(i)} · ${S.pay(i)} cr · +${(S.power(i) * 100).toFixed(1)}% power</small></label>`,
   )
   .join('')}
 <button class="go">Sign first contract →</button></section></form></div>`);
  root.querySelector('form')!.onsubmit = (e) => {
    e.preventDefault();
    const form = new FormData(root.querySelector('form')!);
    const name = String(form.get('driver'))
      .replace(/[^\p{L}\p{M}\d ._’-]/gu, '')
      .trim();
    if (name.length < 2) {
      alert('Enter at least two letters or numbers.');
      return;
    }
    c = S.start(name, list[Number(form.get('nation'))], Number(form.get('team')), Number(form.get('level')));
    tab = 'Weekend';
    checkpoint = undefined;
    message = '';
    save();
    show();
  };
}
function map(id: string) {
  const road = new Road(id, routes);
  const xs = road.path.map((p) => p.x),
    zs = road.path.map((p) => p.z);
  const x = Math.min(...xs),
    z = Math.min(...zs),
    width = Math.max(...xs) - x,
    height = Math.max(...zs) - z;
  const pad = Math.max(width, height) * 0.08;
  return `<svg role="img" aria-label="Track outline" viewBox="${x - pad} ${z - pad} ${width + pad * 2} ${height + pad * 2}"><path pathLength="1" d="M${road.path
    .filter((_, i) => !(i % 3))
    .map((p) => Math.round(p.x) + ',' + Math.round(p.z))
    .join(
      ' ',
    )}Z" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="4" stroke-linejoin="round"/><circle cx="${xs[0]}" cy="${zs[0]}" r="${pad * 0.36}" fill="var(--acid)" stroke="#111" vector-effect="non-scaling-stroke" stroke-width="2"/></svg>`;
}
function weekend() {
  if (seasonEnd(c)) {
    const up = S.promoted(c);
    return `<section class="hero"><small>SEASON ${c.season} · FINAL CLASSIFICATION</small><h1>${c.champion ? 'F1 World Champion' : up ? 'Promotion earned' : classes[c.tier] + ' · P' + place(c)}</h1>
   <p>${c.champion ? 'You won the drivers’ title. Your results and season history are saved.' : up ? 'You earned a seat in ' + classes[S.nextTier(c)] + '. New regulations reset car parts and wear.' : 'Run another season. Earn points and finish in the top ' + goals[c.tier] + ' with 30+ trust and fewer than 10 licence points.'}</p>
   <h3>${c.stats[me(c)]} pts · ${c.wins[me(c)]} wins · ${c.podiums[me(c)]} podiums</h3>
   ${
     !c.champion
       ? '<h3>Contract offers · ' +
         classes[S.nextTier(c)] +
         '</h3>' +
         S.offers(c)
           .map((i) =>
             button(
               'sign:' + i,
               teamName(i) +
                 ' · P' +
                 S.target(i) +
                 ' · ' +
                 S.pay(i) +
                 ' cr · +' +
                 (S.power(i) * 100).toFixed(1) +
                 '%',
             ),
           )
           .join('')
       : button('tab:History', 'View career history')
   }</section>`;
  }
  const id = venue(c),
    event = S.incidents[S.eventId(c)],
    grid = c.grid;
  const road = new Road(id, routes);
  const objective = S.challenge(c);
  return `<section class="hero circuit"><small>ROUND ${c.round + 1} / ${calendars[c.tier].length} &nbsp; · &nbsp; ${S.rain(c) ? 'RAIN' : 'DRY'} &nbsp; · &nbsp; ${S.laps(c)} LAPS</small>
 <h1>${tracks[id]}</h1>${map(id)}
 <div class="between"><b>${(road.L / 1000).toFixed(2)} km</b><b>${S.count(c)} drivers</b><b>Target P${S.target(c.team)}</b></div>
 <p>${c.tier >= 3 && !S.rain(c) ? 'One stop required. Missing it costs 25s.' : 'No mandatory stop.'} ${c.drop ? 'Grid drop · ' + c.drop + ' places.' : ''}</p></section>
 <section><small>${teamName(c.team)} &nbsp; / &nbsp; ${c.active ? 'IN PROGRESS' : grid ? 'STARTING P' + grid : 'BRIEFING'}</small>
 ${
   c.active
     ? `<h2>Race paused</h2>${button('race', 'Resume race →', false, true)}`
     : c.decision < 0
       ? `<h3>${event[0]}</h3>
 ${event
   .slice(1)
   .map((text, i) =>
     button(
       'decide:' + i,
       text,
       !i && ((S.eventId(c) === 0 && c.cash < 250) || (S.eventId(c) === 6 && c.cash < 350)),
     ),
   )
   .join('')}`
       : `<p>${c.brief}</p><label>Start tyres · ${S.rain(c) ? 'Wet' : c.tier === 2 ? 'Hard' : 'Soft'} recommended<select id="tyre">${options(compounds, c.tyre)}</select></label>
 ${grid ? button('race', 'Race from P' + grid + ' →', false, true) : button('qualify', 'Qualify · one lap →', false, true) + button('skip', 'Skip qualifying · start last')}`
 }
 <div class="challenge"><small>Race bonus &nbsp; / &nbsp; +${objective.bonus} cr</small><p>${objective.goal}.</p>
 <span>${objective.streak ? objective.streak + ' in a row · ' : ''}${objective.streak >= 3 ? 'Maximum bonus' : 'Each success adds 50 cr to the next bonus, up to +150.'}</span></div>
 <details><summary>Driving controls</summary><p>W / S accelerate and brake. A / D steer. ${c.assist ? 'Steer through each bend. Brake before turning, then ease back on the throttle. The assist steadies your steering.' : 'Manual steering. Hold into bends and countersteer to settle the car.'}</p>
 <p>B cycles pit requests at the next lap line. C changes camera. R recovers with a penalty. Esc pauses.</p></details></section>`;
}
function panel() {
  if (tab === 'Weekend') return weekend();
  if (tab === 'Standings')
    return `<section class="wide"><h2>Drivers</h2>${standings()}<h3>Teams</h3>${teams
      .slice(0, S.count(c) / 2)
      .map((_, i) => ({ i, pts: c.stats[2 * i] + c.stats[2 * i + 1] }))
      .sort((a, b) => b.pts - a.pts)
      .map((t) => `<p class="between">${teamName(t.i)}<b>${t.pts} pts</b></p>`)
      .join('')}</section>`;
  if (tab === 'Calendar')
    return `<section class="wide"><h2>${classes[c.tier]} calendar</h2>${calendars[c.tier]
      .map((id, i) => {
        const r = c.history.find((r) => r.season === c.season && r.track === id);
        return `<p class="between ${c.round === i ? 'you' : ''}">${String(i + 1).padStart(2, '0')} &nbsp; ${tracks[id]} <b>${r ? (r.dnf ? 'DNF' : 'P' + r.place + ' · ' + r.points + ' pts') : c.round === i ? 'Next up' : S.laps(c) + ' laps'}</b></p>`;
      })
      .join('')}</section>`;
  if (tab === 'Workshop')
    return `<section class="wide"><h2>Workshop</h2><p>Available before qualifying. Development resets on promotion. Driver level unlocks higher specifications. Wear reduces power until repaired.</p>
 ${S.parts.map((name, i) => `<h3>${name} · ${c.parts[i]} / 4</h3>${button('part:' + i, ['+1.2% power', '+1.5% grip', '+4.6% braking', 'Less impact damage and wear'][i] + ' · ' + (c.parts[i] >= 4 ? 'Max' : levelOf(c) <= c.parts[i] ? 'Requires LV ' + (c.parts[i] + 1) : format(Math.round(S.cost(c, i))) + ' cr'), !!c.grid || c.parts[i] >= 4 || levelOf(c) <= c.parts[i] || c.cash < S.cost(c, i))}`).join('')}
 <h3>Wear · ${c.wear}%</h3>${button('repair', 'Restore power · ' + S.repairCost(c) + ' cr', !!c.grid || !c.wear || S.repairCost(c) > c.cash)}</section>`;
  if (tab === 'History')
    return `<section class="wide"><h2>Career record</h2><p>${c.history.length} starts · ${c.history.filter((r) => r.place === 1 && !r.dnf).length} wins · ${c.history.filter((r) => r.dnf).length} DNFs · ${c.history.reduce((a, r) => a + r.hits, 0)} contacts · ${c.history.reduce((a, r) => a + r.penalty, 0)}s penalties</p>
 ${c.archive.map((r) => `<p>Season ${r.year} · ${classes[r.tier]} · ${teams[r.team]} · P${r.place} / ${r.points} pts</p>`).join('')}
 ${c.history
   .slice()
   .reverse()
   .map((r, i) =>
     button(
       'report:' + (c.history.length - i - 1),
       classes[r.tier] +
         ' · ' +
         tracks[r.track] +
         ' · ' +
         (r.dnf ? 'DNF' : 'P' + r.place) +
         ' / ' +
         r.points +
         ' pts',
     ),
   )
   .join('')}</section>`;
  if (tab === 'Report') {
    const r = c.history[Number(message)];
    return `<section class="wide"><small>${tracks[r.track]} · FROM P${r.grid}</small><h2>${r.dnf ? 'Retired' : 'P' + r.place + ' · ' + r.points + ' points'}</h2>
  <p>${r.note} · ${plus(r.trust)} trust · +${r.cash} cr</p>
  ${r.bonus !== undefined ? `<p><small>${r.bonus ? 'Bonus included · +' + r.bonus + ' cr' : 'Bonus missed'}</small> &nbsp; ${S.objectives[r.tier]}</p>` : ''}
  ${button('tab:Weekend', 'Continue →', false, true)}
  <p>Final order includes penalties and projected times for cars still running.</p>
  <table><tr><th>Pos</th><th>Driver</th><th>Time</th><th>Penalty</th><th>Best</th></tr>
  ${r.results.map((a, i) => `<tr class="${a.id === r.team * 2 ? 'you' : ''}"><td>${i + 1}</td><td>${a.id === r.team * 2 ? c.name : S.drivers[(a.id + r.tier * 3) % 20]}</td><td>${a.dnf ? 'DNF' : time(a.time)}</td><td>${a.penalty ? '+' + a.penalty + 's' : '—'}</td><td>${a.best ? time(a.best) : '—'}</td></tr>`).join('')}</table></section>`;
  }
  return `<section class="wide"><h2>Race settings</h2><label>Competition<select id="ai" ${c.active ? 'disabled' : ''}>${options(S.levels, c.level)}</select></label>
 ${button('assist', 'Stability & braking assist · ' + (c.assist ? 'On' : 'Off'), c.active)}
 <p>The top ten score 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1. Ties use wins, podiums and best result. Team offers reflect reputation, trust, teammate bond and licence points.</p>
 <p>DRS opens automatically from lap two in F3, F2 and F1 on dry straights within a second of a rival. Every third track violation, rear-end fault or recovery costs five seconds. Six licence points cost three grid spots. Twelve send you to the back. Clean races remove two points.</p>
 <p>Fictional teams, shortened races and a simplified competition model. Career progress is separate from online GT3 records.</p>
 ${button('new', 'Erase save and start over')}</section>`;
}
function show() {
  busy = false;
  root.dataset.tier = String(c.tier);
  shell(`<div class="between profile"><h2>${c.name}</h2><span>${c.nation} &nbsp; / &nbsp; LV ${levelOf(c)} · ${format(c.xp)} XP &nbsp; / &nbsp; ${format(c.cash)} cr</span></div>
 <nav>${['Weekend', 'Calendar', 'Standings', 'Workshop', 'History', 'Settings'].map((x) => button('tab:' + x, x, false, x === tab)).join('')}</nav>
 <main><div class="panels">${panel()}</div>
 <aside><small>${S.series[c.tier]}</small><h2>${c.round ? 'P' + place(c) : '—'} <em>/</em> ${c.stats[me(c)]} pts</h2>
 <span>Season ${c.season} · ${S.levels[c.level]}</span>
 <p>${c.tier === 4 ? 'Win the drivers’ title' : 'Promotion · top ' + goals[c.tier] + ' with points, 30+ trust and under 10 licence points'}</p>
 <div class="steps">${classes.map((l, i) => `<b class="${i === c.tier ? 'you' : ''}">${i < c.tier ? '✓ ' : ''}${l}</b>`).join('')}</div>
 <h3>${teamName(c.team)}</h3>
 ${['Trust', 'Reputation', nameOf(c, me(c) + 1) + ' · bond', 'Wear', 'Licence points']
   .map((x, i) => {
     const v = [c.trust, c.rep, c.bond, c.wear, c.licence][i];
     return `<div class="between">${x}<b>${v}${i === 4 ? '/12' : '%'}</b></div><meter aria-label="${x}" class="${i >= 3 ? 'risk' : ''}" min="0" max="${i === 4 ? 12 : 100}" value="${v}"></meter>`;
   })
   .join('')}</aside></main>`);
  root.scrollTop = 0;
}
async function launch(quali: boolean) {
  busy = true;
  const h = new Heat(c, new Road(venue(c), routes), quali);
  const resume = !quali && !!checkpoint;
  if (resume) {
    Object.assign(h, checkpoint);
    h.you = h.field.find((r) => r.id === me(c))!;
  }
  const record = () => {
    if (!quali) {
      checkpoint = snapshot(h);
      c.active = true;
      save();
    }
  };
  record();
  try {
    await drive(
      root,
      h,
      record,
      () => {
        checkpoint = undefined;
        if (quali) {
          c.grid = h.qualifyingGrid();
          c.brief = (h.invalid ? 'Invalid lap · back of grid' : time(h.clock) + ' · P' + c.grid) + ' / ' + c.brief;
        } else {
          S.classify(c, h.results(), h.hits, h.damage);
          message = String(c.history.length - 1);
          tab = 'Report';
        }
        save();
        show();
      },
      show,
      resume,
    );
  } catch (err) {
    console.error(err);
    show();
    alert('Could not load the grid. Check WebGL and retry.');
  }
}
export async function career() {
  document.title = 'Apex Circuit · Road to F1';
  root.className = 'career';
  root.textContent = 'Opening career…';
  routes = await (await fetch('./career/routes.json')).json();
  const saved = localStorage.getItem(key);
  if (saved) {
    const data = JSON.parse(saved) as Save;
    c = data.c;
    checkpoint = data.checkpoint;
    show();
  } else create();
  root.onchange = (e) => {
    const el = e.target as HTMLSelectElement;
    if (el.id === 'tyre') c.tyre = Number(el.value);
    else if (el.id === 'ai') {
      c.level = Number(el.value);
      show();
    } else return;
    save();
  };
  root.onclick = (e) => {
    const action = (e.target as HTMLElement).closest('button')?.dataset.do;
    if (!action || busy) return;
    const [op, arg] = action.split(':'),
      i = Number(arg);
    switch (op) {
      case 'tab':
        tab = arg;
        break;
      case 'report':
        tab = 'Report';
        message = arg;
        break;
      case 'decide':
        S.decide(c, i);
        break;
      case 'sign':
        S.contract(c, i);
        break;
      case 'part':
        c.cash -= Math.round(S.cost(c, i));
        c.parts[i]++;
        break;
      case 'repair':
        c.cash -= S.repairCost(c);
        c.wear = 0;
        break;
      case 'assist':
        c.assist = !c.assist;
        break;
      case 'skip':
        c.grid = S.count(c);
        break;
      case 'qualify':
      case 'race':
        void launch(op === 'qualify');
        return;
      case 'new':
        if (confirm('Erase your entire local career?')) {
          localStorage.removeItem(key);
          create();
        }
        return;
    }
    save();
    show();
  };
}
