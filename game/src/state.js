// One contract's whole state: the ship, its resources, what the
// scan has revealed, and the log the player reads back.

import { CONTRACT, SHIP } from './config.js';
import { SITES, siteById } from './sector.js';

export function newGame() {
  const port = siteById('port-lumen');
  return {
    phase: 'title', // title | flying | card | over
    time: 0,
    solClock: 0,
    ship: {
      x: port.x + 92,
      y: port.y - 58,
      vx: 26,
      vy: -14,
      heading: -0.5,
      thrusting: false,
      braking: false,
      dockedAt: null,
    },
    fuel: SHIP.startFuel,
    fuelMax: SHIP.startFuel,
    hull: SHIP.startHull,
    hullMax: SHIP.startHull,
    credits: SHIP.startCredits,
    data: 0,
    samples: 0,
    sampleHold: SHIP.sampleHold,
    scanRange: SHIP.scanRange,
    thrustPower: SHIP.thrustAccel,
    upgrades: { tank: 0, scanner: 0, plating: 0, engine: 0 },
    known: new Set(['port-lumen']),
    charted: new Set(),
    selectedId: null,
    waypoint: null,
    autopilot: false,
    scanPulse: null,
    scanCooldown: 0,
    surveying: null,
    particles: [],
    log: [],
    banner: null,
    card: null,
    ticker: 'Drift is free. Thrust is not. Brake early — planets pull harder than they look.',
    warning: '',
    shake: 0,
    cometAngle: 1.35,
    result: null,
    hold: false, // screenshot staging freezes the physics clock
  };
}

export function currentSol(state) {
  return Math.min(CONTRACT.solLimit, 1 + Math.floor(state.solClock / CONTRACT.secondsPerSol));
}

export function solsLeft(state) {
  return Math.max(0, CONTRACT.solLimit - currentSol(state) + 1);
}

export function addLog(state, kind, icon, html) {
  state.log.unshift({ sol: currentSol(state), kind, icon, html });
  if (state.log.length > 40) state.log.length = 40;
}

export function showBanner(state, kicker, title, text, seconds = 5) {
  state.banner = { kicker, title, text, until: state.time + seconds };
}

export function siteState(state, site) {
  if (state.charted.has(site.id)) return 'charted';
  if (state.known.has(site.id)) return 'known';
  return 'unknown';
}

export function cometPosition(state) {
  const comet = siteById('widows-lantern');
  const cx = 880;
  const cy = 700;
  const rx = 600;
  const ry = 350;
  return {
    x: cx + Math.cos(state.cometAngle) * rx,
    y: cy + Math.sin(state.cometAngle) * ry,
    r: comet.r,
  };
}

export function sitePosition(state, site) {
  if (site.moving) return cometPosition(state);
  return { x: site.x, y: site.y, r: site.r };
}

export function allSitePositions(state) {
  return SITES.map((site) => ({ site, ...sitePosition(state, site) }));
}
