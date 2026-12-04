// Pale Lantern — bootstrap and the main loop.
// One contract: chart the Quiet Reach, mind the fuel and the
// clock, and bring the little survey ship home.

import { siteById } from './sector.js';
import { addLog, newGame } from './state.js';
import { stepParticles, stepShip } from './physics.js';
import {
  applyChoice,
  applyDepot,
  beginSurvey,
  checkEndConditions,
  fireScan,
  finishRun,
  plotCourse,
  stepActions,
} from './actions.js';
import { drawScene, fitView } from './render-map.js';
import { createHud } from './render-hud.js';
import { createInput } from './input.js';
import { applyShot } from './shots.js';
import {
  ensureAudio,
  playClick,
  playDiscovery,
  playDock,
  playImpact,
  playScan,
  setThrustSound,
} from './audio.js';

const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d');

let state = newGame();
let view = fitView(canvas);

function titleState() {
  state.known = new Set(['port-lumen', 'pell-rusk', 'vesskar']);
  state.selectedId = 'vesskar';
  Object.assign(state.ship, { x: 262, y: 902, vx: 4, vy: -2, heading: -0.42 });
  state.phase = 'title';
  state.card = {
    kind: 'title',
    kicker: 'A survey contract in the Quiet Reach',
    title: 'Pale Lantern',
    text: 'Pilot the survey ship SV Pale Lantern. Thrust and drift between planets, scan before you burn, survey what you reach — and mind the fuel, the hull and the Sol 24 deadline. Chart 8 sites, gather 900 ◆, come home.',
    facts: [
      ['WASD', 'thrust'],
      ['Space', 'scan pulse'],
      ['E', 'survey site'],
      ['F', 'autopilot'],
    ],
    options: [{ label: 'Launch the Lantern', action: 'launch' }],
  };
  addLog(state, 'scan', '◎', 'Chart loaded: <b>15 sites</b> in the Quiet Reach, most of them unresolved signals.');
  addLog(state, 'good', '⚓', '<b>Port Lumen</b> beacon locked. Refuel and refit here between burns.');
}

function launch() {
  state.phase = 'flying';
  state.card = null;
  state.ticker = 'Away from Port Lumen. Scan early — knowing a site is cheaper than reaching it blind.';
  addLog(state, 'good', '⚓', 'Undocked from <b>Port Lumen</b>. Contract: 8 sites, 900 ◆, home by Sol 24.');
}

function restart() {
  state = newGame();
  state.known = new Set(['port-lumen', 'pell-rusk', 'vesskar']);
  state.selectedId = 'vesskar';
  Object.assign(state.ship, { x: 262, y: 902, vx: 4, vy: -2, heading: -0.42 });
  launch();
}

function handleAction(action) {
  ensureAudio();
  playClick();
  if (action === 'launch') return launch();
  if (action === 'restart') return restart();
  if (action === 'plot') {
    const site = state.selectedId ? siteById(state.selectedId) : null;
    if (site) plotCourse(state, site);
    return undefined;
  }
  if (action === 'scan') {
    if (fireScan(state)) playScan();
    return undefined;
  }
  if (action === 'survey') {
    beginSurvey(state);
    return undefined;
  }
  if (action.startsWith('choice:')) {
    const [, siteId, effect] = action.split(':');
    applyChoice(state, siteId, effect);
    playDiscovery(true);
    return undefined;
  }
  if (action.startsWith('depot:')) {
    applyDepot(state, action.slice('depot:'.length));
    return undefined;
  }
  return undefined;
}

const hud = createHud(handleAction);
const input = createInput(canvas, () => state, () => view, {
  onScan: () => handleAction('scan'),
  onSurvey: () => handleAction('survey'),
  onAutopilot: () => {
    ensureAudio();
    if (!state.waypoint) {
      state.ticker = 'No course to fly. Click a site to plot one first.';
      return;
    }
    state.autopilot = !state.autopilot;
    state.ticker = state.autopilot
      ? `Autopilot flying the course to ${state.waypoint.label}. Any thrust key takes back control.`
      : 'Autopilot off. The drift is yours again.';
  },
  onConfirm: () => {
    if (state.phase === 'title') handleAction('launch');
  },
  onSelectSite: (site) => {
    ensureAudio();
    playClick();
    plotCourse(state, site);
  },
  onWaypoint: (world) => {
    ensureAudio();
    state.selectedId = null;
    state.waypoint = { x: world.x, y: world.y, label: 'waypoint' };
    state.ticker = 'Waypoint dropped. Press F and the Lantern will fly it herself.';
  },
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  view = fitView(canvas);
  view.dpr = dpr;
}
window.addEventListener('resize', resize);

function handlePhysicsEvents(events) {
  for (const event of events) {
    if (event.type === 'impact') {
      playImpact();
      addLog(state, 'bad', '⚠', `Hard arrival at <b>${event.site.name}</b> — hull −${event.damage}. Brake earlier.`);
      state.ticker = `Impact at ${event.site.name}. Hull −${event.damage}. Slow approaches survey; fast ones scar.`;
    }
    if (event.type === 'docked') {
      playDock();
      addLog(state, 'good', '⚓', 'Docked at <b>Port Lumen</b>. Services and refits are open.');
      state.ticker = 'Docked at Port Lumen. Refuel, repair, sell samples — thrust to undock.';
    }
    if (event.type === 'orbit') {
      state.ticker = `Holding near ${event.site.name}. Press E to survey${state.charted.has(event.site.id) ? ' — already charted' : ''}.`;
    }
    if (event.type === 'arrived') {
      state.ticker = 'Waypoint reached. Autopilot holding off — the next move is yours.';
    }
    if (event.type === 'stranded') {
      finishRun(state, 'stranded');
    }
  }
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  if (!state.hold) {
    if (state.phase === 'flying') {
      state.solClock += dt;
      state.cometAngle += dt * 0.02;
      const controls = input.read();
      if (state.ship.dockedAt && (controls.thrustX || controls.thrustY)) {
        state.ship.dockedAt = null;
        state.ship.vx = controls.thrustX * 34;
        state.ship.vy = controls.thrustY * 34;
        addLog(state, 'good', '⚓', 'Undocked from <b>Port Lumen</b>.');
        state.ticker = 'Undocked. The Reach is open again.';
      }
      if ((controls.thrustX || controls.thrustY) && state.autopilot) {
        state.autopilot = false;
        state.ticker = 'Manual control. Autopilot off.';
      }
      handlePhysicsEvents(stepShip(state, dt, controls));
      if (state.fuel < 18 && state.fuel > 0 && !state.warning) {
        state.warning = 'Fuel low — Port Lumen, or skim Morvain\u2019s air';
      }
      checkEndConditions(state);
    }
    stepParticles(state, dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 16);
    const before = state.charted.size;
    if (state.phase === 'flying' || state.phase === 'card') stepActions(state, dt);
    if (state.charted.size > before) playDiscovery(state.data >= 900);
    setThrustSound(Boolean(state.ship.thrusting && state.phase === 'flying'));
  }

  ctx.setTransform(view.dpr || 1, 0, 0, view.dpr || 1, 0, 0);
  drawScene(ctx, state, view);
  hud.update(state);
  requestAnimationFrame(frame);
}

const shotName = new URLSearchParams(window.location.search).get('shot');
if (!applyShot(state, shotName)) titleState();
resize();
requestAnimationFrame(frame);
