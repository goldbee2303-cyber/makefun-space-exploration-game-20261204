// Screenshot staging: four honest moments from a real contract —
// mid-flight with a course plotted, a discovery choice, docked
// at Port Lumen, and the debrief. Each is a state normal play
// reaches; staging only sets the clock and holds the physics.

import { CONTRACT } from './config.js';
import { siteById } from './sector.js';
import { addLog } from './state.js';
import { finishRun, plotCourse } from './actions.js';
import { burst } from './physics.js';

function setSol(state, sol) {
  state.solClock = (sol - 1) * CONTRACT.secondsPerSol + 8;
}

function seedLog(state, entries) {
  state.log = entries.map(([sol, kind, icon, html]) => ({ sol, kind, icon, html }));
}

function exhaustTrail(state, count = 34) {
  const ship = state.ship;
  for (let i = 0; i < count; i += 1) {
    const back = i * 7;
    state.particles.push({
      x: ship.x - Math.cos(ship.heading) * (22 + back) + (Math.random() - 0.5) * 14,
      y: ship.y - Math.sin(ship.heading) * (22 + back) + (Math.random() - 0.5) * 14,
      vx: -Math.cos(ship.heading) * 30,
      vy: -Math.sin(ship.heading) * 30,
      life: 1.4,
      age: i / count,
      size: 3.6 - i * 0.05,
      color: i % 3 ? '#ffb03a' : '#fff3c4',
    });
  }
}

const KNOWN_NEAR = [
  'port-lumen', 'pell-rusk', 'vesskar', 'cinder-star', 'ondara',
  'kites-rest', 'lirra', 'threnos', 'glass-reef', 'morvain',
  'pyrrha', 'aurelith', 'listening-arch', 'widows-lantern',
];

function coverState(state) {
  state.phase = 'flying';
  setSol(state, 7);
  state.fuel = 68;
  state.hull = 86;
  state.data = 545;
  state.credits = 87;
  state.samples = 3;
  state.known = new Set(KNOWN_NEAR);
  state.charted = new Set(['pell-rusk', 'vesskar', 'ondara', 'lirra']);
  Object.assign(state.ship, { x: 862, y: 488, vx: 96, vy: 30, heading: 0.3, thrusting: true });
  plotCourse(state, siteById('listening-arch'));
  state.autopilot = true;
  state.scanPulse = { x: state.ship.x, y: state.ship.y, age: 0.62, max: state.scanRange };
  exhaustTrail(state);
  seedLog(state, [
    [7, 'scan', '◎', '<b>The Listening Arch</b> resolved — a stone arch the size of a moon, facing nothing, listening to everything.'],
    [6, 'find', '◆', '<b>Lirra charted.</b> Trees three kilometres high hold lakes in their crowns. <b>+165 ◆</b> · +2 samples'],
    [5, 'find', '◆', '<b>Ondara charted.</b> Night-side plankton answer the Lantern\u2019s lamp in slow green waves. <b>+150 ◆</b>'],
    [4, 'scan', '◎', '<b>Morvain</b> resolved — ringed giant; skimming its upper air refills the tanks.'],
    [3, 'find', '◆', '<b>Vesskar charted.</b> Salt ghosts of an ocean in the old riverbeds. <b>+120 ◆</b>'],
    [2, 'good', '⚓', 'Undocked from <b>Port Lumen</b>. Contract: 8 sites, 900 ◆, home by Sol 24.'],
  ]);
  state.ticker = 'Course plotted to The Listening Arch — 340 ◆ if the radiation lets you stay. Morvain can refill the tanks on the way.';
}

function discoveryState(state) {
  coverState(state);
  setSol(state, 9);
  state.fuel = 54;
  state.hull = 82;
  state.data = 775;
  state.credits = 101;
  state.samples = 4;
  state.charted = new Set(['pell-rusk', 'vesskar', 'ondara', 'lirra', 'threnos']);
  Object.assign(state.ship, { x: 1085, y: 398, vx: 18, vy: 10, heading: 0.55, thrusting: false });
  state.autopilot = false;
  state.waypoint = null;
  state.scanPulse = null;
  state.particles = [];
  const morvain = siteById('morvain');
  burst(state, morvain.x, morvain.y, morvain.accent, 60);
  for (const particle of state.particles) {
    particle.x += particle.vx * 0.45;
    particle.y += particle.vy * 0.45;
    particle.age = 0.45;
  }
  state.selectedId = 'morvain';
  state.phase = 'card';
  state.card = {
    kind: 'choice',
    kicker: 'Discovery · Morvain',
    title: 'The storm that watches',
    text: 'Morvain\u2019s great storm has a calm, clear eye — and in it, a perfect hexagon of still air. The upper atmosphere is mostly hydrogen. The scoops are ready.',
    options: [
      { label: 'Scoop fuel · +38 fuel', action: 'choice:morvain:scoop' },
      { label: 'Sample the storm · +230 ◆', action: 'choice:morvain:storm' },
    ],
  };
  seedLog(state, [
    [9, 'scan', '◎', '<b>Morvain</b> survey complete — the storm\u2019s eye is calm, clear, and hexagonal.'],
    [8, 'find', '◆', '<b>Threnos charted.</b> Something knocks from under the ice. It stops when you knock back. <b>+180 ◆</b>'],
    [6, 'find', '◆', '<b>Lirra charted.</b> Trees three kilometres high hold lakes in their crowns. <b>+165 ◆</b>'],
    [5, 'find', '◆', '<b>Ondara charted.</b> A sea that glows back. <b>+150 ◆</b>'],
  ]);
  state.ticker = 'Morvain surveyed. Fuel or data — the route east decides which you need.';
}

function depotState(state) {
  coverState(state);
  setSol(state, 13);
  state.fuel = 34;
  state.hull = 71;
  state.data = 690;
  state.credits = 132;
  state.samples = 4;
  state.charted = new Set(['pell-rusk', 'vesskar', 'ondara', 'lirra', 'threnos', 'kites-rest']);
  const port = siteById('port-lumen');
  Object.assign(state.ship, {
    x: port.x + 52, y: port.y - 44, vx: 0, vy: 0, heading: -0.7,
    thrusting: false, dockedAt: 'port-lumen',
  });
  state.autopilot = false;
  state.scanPulse = null;
  state.particles = [];
  plotCourse(state, siteById('pyrrha'));
  seedLog(state, [
    [13, 'good', '⚓', 'Docked at <b>Port Lumen</b>. Tanks low, hull scored, hold full of samples.'],
    [12, 'find', '◆', '<b>Kite\u2019s Rest charted.</b> The archive decoded: <b>+170 ◆</b>. Someone watered the hydroponics on the way out.'],
    [10, 'bad', '⚠', 'Hard arrival at the Glass Reef — hull −9. Brake earlier next time.'],
    [8, 'find', '◆', '<b>Threnos charted.</b> Sonar knocking from under the ice. <b>+180 ◆</b>'],
  ]);
  state.ticker = 'Docked. Sell samples, refuel, maybe fit bigger tanks before the long burn east.';
}

function debriefState(state) {
  coverState(state);
  setSol(state, 19);
  state.fuel = 41;
  state.hull = 78;
  state.data = 1240;
  state.credits = 96;
  state.samples = 2;
  state.known = new Set([...KNOWN_NEAR, 'hollow-choir', 'umbral-seed']);
  state.charted = new Set([
    'pell-rusk', 'vesskar', 'ondara', 'lirra', 'threnos',
    'kites-rest', 'morvain', 'aurelith', 'listening-arch',
  ]);
  const port = siteById('port-lumen');
  Object.assign(state.ship, {
    x: port.x + 52, y: port.y - 44, vx: 0, vy: 0, heading: -0.7,
    thrusting: false, dockedAt: 'port-lumen',
  });
  state.autopilot = false;
  state.scanPulse = null;
  state.particles = [];
  state.selectedId = 'listening-arch';
  state.waypoint = null;
  seedLog(state, [
    [19, 'good', '⚓', 'Home at <b>Port Lumen</b> with the data vault full. Contract filed.'],
    [17, 'rare', '✦', '<b>The Listening Arch charted.</b> Older than the star. <b>+340 ◆</b>'],
    [15, 'rare', '✦', '<b>Aurelith charted.</b> A world cut like a gem. <b>+300 ◆</b> · +60 ¢'],
    [13, 'find', '◆', '<b>Morvain charted.</b> Scooped the upper air: +38 fuel for the burn home.'],
  ]);
  state.ticker = 'Contract filed. Port Lumen pays in full — and asks where you are going next.';
  finishRun(state, 'filed');
}

export function applyShot(state, name) {
  if (!name) return false;
  const shots = {
    cover: coverState,
    discovery: discoveryState,
    depot: depotState,
    debrief: debriefState,
  };
  const build = shots[name];
  if (!build) return false;
  build(state);
  state.hold = true;
  return true;
}
