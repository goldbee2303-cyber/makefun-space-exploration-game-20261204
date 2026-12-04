// What the player can do about the chart: scan it, plot across it,
// survey what they reach, and spend what the Reach pays them.

import { CONTRACT, SHIP } from './config.js';
import { dist } from './rng.js';
import { siteById } from './sector.js';
import { addLog, currentSol, showBanner, sitePosition } from './state.js';
import { burst, fuelEstimate } from './physics.js';

export function plotCourse(state, site) {
  const pos = sitePosition(state, site);
  const standOff = site.r + 74;
  const dx = state.ship.x - pos.x;
  const dy = state.ship.y - pos.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  state.selectedId = site.id;
  state.waypoint = {
    x: pos.x + (dx / d) * standOff,
    y: pos.y + (dy / d) * standOff,
    siteId: site.id,
    label: site.name,
  };
  state.ticker = `Course plotted to ${site.name} — about ${fuelEstimate(state, site)} fuel if you brake like you mean it. Press F for autopilot.`;
  return state.waypoint;
}

export function fireScan(state) {
  if (state.phase !== 'flying' || state.scanCooldown > 0) return null;
  if (state.fuel < SHIP.scanFuel) {
    state.ticker = 'Not enough fuel for a scan pulse. Drift somewhere cheaper.';
    return null;
  }
  state.fuel -= SHIP.scanFuel;
  state.scanCooldown = SHIP.scanCooldown;
  state.scanPulse = { x: state.ship.x, y: state.ship.y, age: 0, max: state.scanRange };
  const found = [];
  for (const site of scanCandidates(state)) {
    const pos = sitePosition(state, site);
    if (dist(state.ship.x, state.ship.y, pos.x, pos.y) <= state.scanRange) {
      if (!state.known.has(site.id)) {
        state.known.add(site.id);
        found.push(site);
      }
    }
  }
  if (found.length) {
    for (const site of found) {
      addLog(state, 'scan', '◎', `<b>${site.name}</b> resolved — ${site.blurb}`);
    }
    state.ticker = `Scan resolved ${found.length} site${found.length > 1 ? 's' : ''}: ${found.map((s) => s.name).join(', ')}.`;
  } else {
    state.ticker = 'Scan pulse returned only known sky. Move deeper, then scan again.';
  }
  return found;
}

function scanCandidates(state) {
  return [...state.known, ...chartableIds()].map((id) => siteById(id)).filter(Boolean);
}

function chartableIds() {
  return [
    'pell-rusk', 'vesskar', 'cinder-star', 'ondara', 'kites-rest', 'lirra',
    'threnos', 'glass-reef', 'morvain', 'hollow-choir', 'pyrrha', 'aurelith',
    'listening-arch', 'widows-lantern', 'umbral-seed',
  ];
}

export function nearestSurveyable(state) {
  let best = null;
  for (const id of chartableIds()) {
    if (state.charted.has(id)) continue;
    const site = siteById(id);
    const pos = sitePosition(state, site);
    const d = dist(state.ship.x, state.ship.y, pos.x, pos.y);
    if (d <= site.r + SHIP.surveyRange && (!best || d < best.d)) best = { site, d };
  }
  return best;
}

export function beginSurvey(state) {
  if (state.phase !== 'flying' || state.surveying) return false;
  const near = nearestSurveyable(state);
  if (!near) {
    state.ticker = 'Nothing in survey range. Get close to a site and slow down first.';
    return false;
  }
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (speed > 72) {
    state.ticker = `Too fast to survey ${near.site.name} — brake below drift 72.`;
    return false;
  }
  state.selectedId = near.site.id;
  state.surveying = { siteId: near.site.id, progress: 0 };
  state.ticker = `Surveying ${near.site.name}… hold position.`;
  return true;
}

export function stepActions(state, dt) {
  if (state.scanCooldown > 0) state.scanCooldown -= dt;
  if (state.scanPulse) {
    state.scanPulse.age += dt;
    if (state.scanPulse.age > 1.5) state.scanPulse = null;
  }
  if (state.banner && state.time > state.banner.until) state.banner = null;

  if (state.surveying) {
    const site = siteById(state.surveying.siteId);
    const pos = sitePosition(state, site);
    const d = dist(state.ship.x, state.ship.y, pos.x, pos.y);
    if (d > site.r + SHIP.surveyRange + 46) {
      state.surveying = null;
      state.ticker = `Survey of ${site.name} broken off — out of range.`;
    } else {
      state.surveying.progress += dt / SHIP.surveySeconds;
      if (state.surveying.progress >= 1) {
        state.surveying = null;
        completeSurvey(state, site);
      }
    }
  }
}

export function completeSurvey(state, site) {
  state.known.add(site.id);
  const pos = sitePosition(state, site);
  burst(state, pos.x, pos.y, site.accent, 54);
  if (site.choice && !state.charted.has(site.id)) {
    state.phase = 'card';
    state.card = {
      kind: 'choice',
      kicker: `Discovery · ${site.name}`,
      title: site.discovery.title,
      text: `${site.discovery.text} ${site.choice.prompt}`,
      options: site.choice.options.map((option) => ({
        label: option.label,
        action: `choice:${site.id}:${option.effect}`,
      })),
    };
    return;
  }
  grantSurveyRewards(state, site, {});
}

export function applyChoice(state, siteId, effect) {
  const site = siteById(siteId);
  state.card = null;
  state.phase = 'flying';
  const overrides = {
    'skim-shallow': { data: 90, credits: 0, samples: 0 },
    'skim-deep': { data: 210, credits: 0, samples: 0, hull: -14 },
    salvage: { data: 40, credits: 46, samples: 1 },
    archive: { data: 170, credits: 0, samples: 1 },
    scoop: { data: 60, credits: 0, samples: 0, fuel: 38 },
    storm: { data: 230, credits: 18, samples: 1 },
  }[effect] || {};
  grantSurveyRewards(state, site, overrides);
}

function grantSurveyRewards(state, site, overrides) {
  const data = overrides.data ?? site.yieldData;
  const credits = overrides.credits ?? site.credits;
  const samples = overrides.samples ?? site.samples;
  const room = Math.max(0, state.sampleHold - state.samples);
  const kept = Math.min(room, samples);
  const soldOff = (samples - kept) * 9;

  state.charted.add(site.id);
  state.data += data;
  state.credits += credits + soldOff;
  if (overrides.fuel) state.fuel = Math.min(state.fuelMax, state.fuel + overrides.fuel);
  if (overrides.hull) state.hull = Math.max(0, state.hull + overrides.hull);
  state.samples += kept;

  const rare = data >= 280;
  addLog(
    state,
    rare ? 'rare' : 'find',
    rare ? '✦' : '◆',
    `<b>${site.name} charted.</b> ${site.discovery.text} <b>+${data} ◆</b>${credits ? ` · +${credits} ¢` : ''}${kept ? ` · +${kept} sample${kept > 1 ? 's' : ''}` : ''}`,
  );
  showBanner(
    state,
    rare ? 'Rare discovery' : 'Discovery charted',
    `${site.name} · +${data} ◆`,
    site.discovery.text,
    5.5,
  );
  state.ticker = contractProgressLine(state);
}

export function contractProgressLine(state) {
  const charted = state.charted.size;
  if (charted >= CONTRACT.sitesToChart && state.data >= CONTRACT.dataGoal) {
    return 'Contract complete on paper — bring the Lantern home to Port Lumen to file it.';
  }
  return `${charted} of ${CONTRACT.sitesToChart} sites charted · ${state.data} of ${CONTRACT.dataGoal} ◆ gathered. The far edge pays better.`;
}

export const DEPOT_SERVICES = [
  { id: 'refuel', label: 'Refuel tanks', detail: '1 ¢ per 2 fuel' },
  { id: 'repair', label: 'Repair hull', detail: '1 ¢ per 2 hull' },
  { id: 'sell', label: 'Sell samples', detail: '14 ¢ each' },
  { id: 'file', label: 'File the contract', detail: 'End the run, take the score' },
];

export const UPGRADES = [
  { id: 'tank', label: 'Bigger tanks', detail: '+30 fuel capacity', baseCost: 55 },
  { id: 'scanner', label: 'Longer scan', detail: '+140 scan range', baseCost: 60 },
  { id: 'plating', label: 'Hull plating', detail: '+25 hull, patched now', baseCost: 65 },
  { id: 'engine', label: 'Hotter engine', detail: '+22 thrust', baseCost: 70 },
];

export function upgradeCost(state, upgrade) {
  return upgrade.baseCost + state.upgrades[upgrade.id] * 45;
}

export function applyDepot(state, action) {
  if (action === 'refuel') {
    const wanted = Math.ceil(state.fuelMax - state.fuel);
    const bought = Math.min(wanted, state.credits * 2);
    const cost = Math.ceil(bought / 2);
    if (bought <= 0) return note(state, 'Tanks are full, or the purse is empty.');
    state.fuel += bought;
    state.credits -= cost;
    return note(state, `Took on ${bought} fuel for ${cost} ¢.`);
  }
  if (action === 'repair') {
    const wanted = Math.ceil(state.hullMax - state.hull);
    const fixed = Math.min(wanted, state.credits * 2);
    const cost = Math.ceil(fixed / 2);
    if (fixed <= 0) return note(state, 'Hull is sound, or the purse is empty.');
    state.hull += fixed;
    state.credits -= cost;
    return note(state, `Patched ${fixed} hull for ${cost} ¢.`);
  }
  if (action === 'sell') {
    if (!state.samples) return note(state, 'No samples in the hold to sell.');
    const earned = state.samples * 14;
    state.credits += earned;
    addLog(state, 'good', '¢', `Sold <b>${state.samples} samples</b> at Port Lumen for <b>${earned} ¢</b>.`);
    state.samples = 0;
    return note(state, `Samples sold for ${earned} ¢.`);
  }
  if (action === 'file') {
    finishRun(state, contractMet(state) ? 'filed' : 'filed-early');
    return true;
  }
  const upgrade = UPGRADES.find((item) => item.id === action);
  if (upgrade) {
    const cost = upgradeCost(state, upgrade);
    if (state.credits < cost) return note(state, `${upgrade.label} costs ${cost} ¢ — the purse says no.`);
    state.credits -= cost;
    state.upgrades[upgrade.id] += 1;
    if (upgrade.id === 'tank') {
      state.fuelMax += 30;
      state.fuel += 30;
    }
    if (upgrade.id === 'scanner') state.scanRange += 140;
    if (upgrade.id === 'plating') {
      state.hullMax += 25;
      state.hull += 25;
    }
    if (upgrade.id === 'engine') state.thrustPower += 22;
    addLog(state, 'good', '⚙', `Fitted <b>${upgrade.label}</b> for ${cost} ¢.`);
    return note(state, `${upgrade.label} fitted. The Lantern feels different already.`);
  }
  return false;
}

function note(state, text) {
  state.ticker = text;
  return true;
}

export function contractMet(state) {
  return state.charted.size >= CONTRACT.sitesToChart && state.data >= CONTRACT.dataGoal;
}

export function scoreRun(state) {
  const solBonus = contractMet(state) ? Math.max(0, CONTRACT.solLimit - currentSol(state)) * 60 : 0;
  return Math.round(
    state.data +
      state.charted.size * 120 +
      state.credits * 2 +
      state.samples * 35 +
      state.hull * 2 +
      solBonus,
  );
}

export function finishRun(state, reason) {
  if (state.phase === 'over') return;
  state.phase = 'over';
  state.result = { reason, score: scoreRun(state), met: contractMet(state) };
  const titles = {
    filed: 'Contract filed',
    'filed-early': 'Filed short of the mark',
    stranded: 'Adrift in the Quiet Reach',
    hull: 'The Lantern goes dark',
    time: 'The contract window closes',
  };
  const texts = {
    filed: 'Eight sites charted, the data vault full, and the Lantern home with light to spare. Port Lumen pays in full — and asks where you are going next.',
    'filed-early': 'You brought the Lantern home, but the chart has gaps. The Reach keeps what you did not reach.',
    stranded: 'Tanks dry, drift dying. Somewhere out there a rescue tug is already arguing about the tow fee.',
    hull: 'Too many hard arrivals. The Lantern\u2019s lamp fades among the sites she charted.',
    time: 'Sol 24 ends and the contract lapses. The chart you made is real; the pay window is not.',
  };
  state.card = {
    kind: 'over',
    kicker: state.result.met ? 'Contract complete' : 'Run over',
    title: titles[reason] || 'Run over',
    text: texts[reason] || '',
    facts: [
      [`${state.charted.size}`, 'sites charted'],
      [`${state.data} ◆`, 'survey data'],
      [`${state.result.score}`, 'final score'],
    ],
    options: [{ label: 'Survey again', action: 'restart' }],
  };
}

export function checkEndConditions(state) {
  if (state.phase !== 'flying') return;
  if (state.hull <= 0) finishRun(state, 'hull');
  else if (currentSol(state) >= CONTRACT.solLimit && state.solClock >= CONTRACT.solLimit * CONTRACT.secondsPerSol) {
    finishRun(state, 'time');
  }
}
