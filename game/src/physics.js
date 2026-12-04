// Thrust, drift, gravity wells and hard landings.
// The ship keeps every bit of velocity you give it; planets
// bend that drift, which is where route decisions come from.

import { SHIP, WORLD } from './config.js';
import { clamp, dist } from './rng.js';
import { siteById } from './sector.js';
import { allSitePositions, sitePosition } from './state.js';

export function gravityAt(state, x, y) {
  let ax = 0;
  let ay = 0;
  let strongest = null;
  for (const { site, x: sx, y: sy, r } of allSitePositions(state)) {
    if (!site.gravity) continue;
    const d = Math.max(dist(x, y, sx, sy), r * 0.9);
    const pull = Math.min(52, (site.gravity / d) * 0.72);
    ax += ((sx - x) / d) * pull;
    ay += ((sy - y) / d) * pull;
    if (!strongest || pull > strongest.pull) strongest = { site, pull, d };
  }
  return { ax, ay, strongest };
}

export function autopilotThrust(state) {
  const target = state.waypoint;
  if (!target) return { x: 0, y: 0 };
  const ship = state.ship;
  const d = dist(ship.x, ship.y, target.x, target.y);
  if (d < 26) {
    state.autopilot = false;
    return { x: 0, y: 0, arrived: true };
  }
  const cruise = d < 190 ? clamp(d * 0.3, 14, 44) : clamp(d * 0.4, 30, 100);
  const wantX = ((target.x - ship.x) / d) * cruise;
  const wantY = ((target.y - ship.y) / d) * cruise;
  let tx = (wantX - ship.vx) / 30;
  let ty = (wantY - ship.vy) / 30;
  // Hold station against the local gravity well instead of
  // letting it drag the ship into the planet it came to survey.
  const gravity = gravityAt(state, ship.x, ship.y);
  tx -= gravity.ax / state.thrustPower;
  ty -= gravity.ay / state.thrustPower;
  const mag = Math.hypot(tx, ty);
  if (mag > 1) {
    tx /= mag;
    ty /= mag;
  }
  if (mag < 0.08) return { x: 0, y: 0 };
  return { x: tx, y: ty };
}

export function stepShip(state, dt, input) {
  const ship = state.ship;
  const events = [];
  if (state.phase !== 'flying' || ship.dockedAt) return events;

  let thrust = { x: input.thrustX, y: input.thrustY };
  if (state.autopilot && thrust.x === 0 && thrust.y === 0) {
    thrust = autopilotThrust(state);
    if (thrust.arrived) events.push({ type: 'arrived' });
  }
  const thrustMag = Math.min(1, Math.hypot(thrust.x, thrust.y));
  ship.thrusting = thrustMag > 0.05 && state.fuel > 0;
  ship.braking = Boolean(input.brake) && state.fuel > 0;

  if (ship.thrusting) {
    const scale = (state.thrustPower * dt) / Math.max(1, Math.hypot(thrust.x, thrust.y));
    ship.vx += thrust.x * scale;
    ship.vy += thrust.y * scale;
    state.fuel = Math.max(0, state.fuel - SHIP.fuelPerThrustSecond * thrustMag * dt);
    const wanted = Math.atan2(thrust.y, thrust.x);
    let delta = (wanted - ship.heading) % (Math.PI * 2);
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    ship.heading += delta * Math.min(1, dt * 7);
    spawnExhaust(state, thrust);
  }

  if (ship.braking) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const cut = Math.min(speed, SHIP.brakeAccel * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
      state.fuel = Math.max(0, state.fuel - 1.7 * dt);
      spawnBrakePuffs(state);
    }
  }

  const gravity = gravityAt(state, ship.x, ship.y);
  ship.vx += gravity.ax * dt;
  ship.vy += gravity.ay * dt;
  state.gravityPull = gravity.strongest;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxDrift) {
    ship.vx = (ship.vx / speed) * SHIP.maxDrift;
    ship.vy = (ship.vy / speed) * SHIP.maxDrift;
  }
  if (!ship.thrusting && speed > 6) {
    ship.heading = Math.atan2(ship.vy, ship.vx);
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = clamp(ship.x, 26, WORLD.width - 26);
  ship.y = clamp(ship.y, 26, WORLD.height - 26);

  applyHazards(state, dt, events);
  applyCollisions(state, events);
  return events;
}

function applyHazards(state, dt, events) {
  const ship = state.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  state.warning = '';

  const star = siteById('cinder-star');
  const starDist = dist(ship.x, ship.y, star.x, star.y);
  if (starDist < 215) {
    state.warning = 'Solar heat — hull temperature climbing';
    if (starDist < 150) {
      state.hull = Math.max(0, state.hull - 2.4 * dt);
      if (Math.random() < dt * 2) events.push({ type: 'heat' });
    }
  }

  const reef = siteById('glass-reef');
  if (dist(ship.x, ship.y, reef.x, reef.y) < 165 && speed > 88) {
    state.warning = 'Glass Reef — slow down or the shards will score the hull';
    state.hull = Math.max(0, state.hull - 1.6 * dt);
    ship.vx *= 1 - 0.25 * dt;
    ship.vy *= 1 - 0.25 * dt;
  }

  for (const id of ['hollow-choir', 'listening-arch', 'kites-rest']) {
    const site = siteById(id);
    if (dist(ship.x, ship.y, site.x, site.y) < 118) {
      state.warning = `Radiation near ${site.name} — survey quickly`;
      state.hull = Math.max(0, state.hull - 0.55 * dt);
    }
  }

  if (state.fuel <= 0 && speed < 9 && !ship.dockedAt) {
    events.push({ type: 'stranded' });
  }
}

function applyCollisions(state, events) {
  const ship = state.ship;
  for (const { site, x, y, r } of allSitePositions(state)) {
    if (site.kind === 'anomaly' || site.kind === 'rocks') continue;
    const d = dist(ship.x, ship.y, x, y);
    const floor = r + 13;
    if (d >= floor || d === 0) continue;
    const nx = (ship.x - x) / d;
    const ny = (ship.y - y) / d;
    ship.x = x + nx * floor;
    ship.y = y + ny * floor;
    const speed = Math.hypot(ship.vx, ship.vy);
    const inward = -(ship.vx * nx + ship.vy * ny);
    if (speed <= SHIP.dockSpeed) {
      ship.vx *= 0.25;
      ship.vy *= 0.25;
      if (site.kind === 'depot' && !ship.dockedAt) {
        ship.dockedAt = site.id;
        state.autopilot = false;
        events.push({ type: 'docked', site });
      } else if (!ship.nearSiteId || ship.nearSiteId !== site.id) {
        ship.nearSiteId = site.id;
        events.push({ type: 'orbit', site });
      }
    } else if (inward > 0) {
      const damage = Math.round((speed - SHIP.dockSpeed) * 0.12);
      state.hull = Math.max(0, state.hull - damage);
      state.shake = Math.min(9, 3 + damage * 0.3);
      ship.vx += nx * inward * 1.55;
      ship.vy += ny * inward * 1.55;
      events.push({ type: 'impact', site, damage });
    }
  }
  if (ship.nearSiteId) {
    const near = siteById(ship.nearSiteId);
    const pos = sitePosition(state, near);
    if (dist(ship.x, ship.y, pos.x, pos.y) > near.r + 190) ship.nearSiteId = null;
  }
}

export function predictPath(state, seconds = 3.4, step = 0.16) {
  const points = [];
  let { x, y, vx, vy } = state.ship;
  for (let t = 0; t < seconds; t += step) {
    const gravity = gravityAt(state, x, y);
    vx += gravity.ax * step;
    vy += gravity.ay * step;
    x += vx * step;
    y += vy * step;
    points.push({ x, y });
  }
  return points;
}

export function fuelEstimate(state, site) {
  const pos = sitePosition(state, site);
  const d = dist(state.ship.x, state.ship.y, pos.x, pos.y);
  // Burn to accelerate, burn again to stop: roughly linear in distance,
  // with a gravity tax near heavy worlds.
  const tax = site.gravity > 4000 ? 7 : site.gravity > 2000 ? 3 : 0;
  return Math.max(2, Math.round(d / 46) + tax);
}

function spawnExhaust(state, thrust) {
  const ship = state.ship;
  const back = Math.atan2(-thrust.y, -thrust.x);
  for (let i = 0; i < 3; i += 1) {
    const spread = back + (Math.random() - 0.5) * 0.5;
    const speed = 90 + Math.random() * 90;
    state.particles.push({
      x: ship.x - Math.cos(ship.heading) * 17,
      y: ship.y - Math.sin(ship.heading) * 17,
      vx: Math.cos(spread) * speed + ship.vx * 0.35,
      vy: Math.sin(spread) * speed + ship.vy * 0.35,
      life: 0.55 + Math.random() * 0.4,
      age: 0,
      size: 2.4 + Math.random() * 3.2,
      color: Math.random() < 0.4 ? '#fff3c4' : '#ffb03a',
    });
  }
}

function spawnBrakePuffs(state) {
  const ship = state.ship;
  state.particles.push({
    x: ship.x + Math.cos(ship.heading) * 16,
    y: ship.y + Math.sin(ship.heading) * 16,
    vx: Math.cos(ship.heading) * 55,
    vy: Math.sin(ship.heading) * 55,
    life: 0.4,
    age: 0,
    size: 2.2,
    color: '#bfe9ff',
  });
}

export function stepParticles(state, dt) {
  for (const particle of state.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 1 - 1.6 * dt;
    particle.vy *= 1 - 1.6 * dt;
  }
  state.particles = state.particles.filter((particle) => particle.age < particle.life);
  if (state.particles.length > 420) {
    state.particles.splice(0, state.particles.length - 420);
  }
}

export function burst(state, x, y, color, count = 46) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 26 + Math.random() * 120;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.8 + Math.random() * 0.9,
      age: 0,
      size: 1.8 + Math.random() * 2.8,
      color,
    });
  }
}
