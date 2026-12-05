// Drawing the Quiet Reach: nebula, chart grid, planets that read
// as places, the Lantern herself, and every line that explains a
// decision — route, predicted drift, scan pulse, survey ring.

import { PALETTE, WORLD } from './config.js';
import { makeRng, range } from './rng.js';
import { SITES } from './sector.js';
import { sitePosition, siteState } from './state.js';
import { predictPath } from './physics.js';

const rng = makeRng(20261204);
const STARS = Array.from({ length: 340 }, () => ({
  x: rng() * WORLD.width,
  y: rng() * WORLD.height,
  r: range(rng, 0.6, 2.1),
  phase: rng() * Math.PI * 2,
  warm: rng() < 0.22,
}));
const NEBULAE = [
  { x: 420, y: 300, r: 520, color: 'rgba(64, 110, 190, 0.20)' },
  { x: 1180, y: 760, r: 620, color: 'rgba(122, 72, 180, 0.17)' },
  { x: 1450, y: 220, r: 430, color: 'rgba(38, 150, 150, 0.14)' },
  { x: 700, y: 1020, r: 480, color: 'rgba(190, 110, 60, 0.10)' },
  { x: 240, y: 880, r: 380, color: 'rgba(50, 90, 170, 0.16)' },
];
const REEF_ROCKS = Array.from({ length: 90 }, () => {
  const angle = rng() * Math.PI * 2;
  const radius = range(rng, 46, 205);
  return {
    x: 1045 + Math.cos(angle) * radius * 1.25,
    y: 775 + Math.sin(angle) * radius * 0.72,
    r: range(rng, 2, 7),
    rot: rng() * Math.PI,
  };
});

export function fitView(canvas) {
  const width = canvas.clientWidth || canvas.width;
  const height = canvas.clientHeight || canvas.height;
  const scale = Math.min(width / WORLD.width, height / WORLD.height);
  return {
    width,
    height,
    scale,
    ox: (width - WORLD.width * scale) / 2,
    oy: (height - WORLD.height * scale) / 2,
  };
}

export function toScreen(view, x, y) {
  return { x: view.ox + x * view.scale, y: view.oy + y * view.scale };
}

export function toWorld(view, x, y) {
  return { x: (x - view.ox) / view.scale, y: (y - view.oy) / view.scale };
}

export function drawScene(ctx, state, view) {
  const time = state.time;
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackdrop(ctx, view, time);
  drawChartGrid(ctx, view);
  drawDangerZones(ctx, state, view, time);
  drawReef(ctx, view);
  drawRoute(ctx, state, view, time);
  drawPredictedDrift(ctx, state, view);
  for (const site of SITES) drawSite(ctx, state, view, site, time);
  drawScanPulse(ctx, state, view);
  drawParticles(ctx, state, view);
  drawShip(ctx, state, view, time);
  drawSurveyRing(ctx, state, view);
  ctx.restore();
  drawVignette(ctx, view);
}

function drawBackdrop(ctx, view, time) {
  const gradient = ctx.createLinearGradient(0, 0, view.width, view.height);
  gradient.addColorStop(0, '#071426');
  gradient.addColorStop(0.55, '#040a18');
  gradient.addColorStop(1, '#0a0d24');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, view.width, view.height);

  for (const nebula of NEBULAE) {
    const p = toScreen(view, nebula.x, nebula.y);
    const r = nebula.r * view.scale;
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    glow.addColorStop(0, nebula.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const star of STARS) {
    const p = toScreen(view, star.x, star.y);
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + star.phase);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = star.warm ? '#ffe3b0' : '#dcecff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawChartGrid(ctx, view) {
  ctx.strokeStyle = 'rgba(110, 150, 210, 0.10)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= WORLD.width; x += 210) {
    const a = toScreen(view, x, 0);
    const b = toScreen(view, x, WORLD.height);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let y = 0; y <= WORLD.height; y += 210) {
    const a = toScreen(view, 0, y);
    const b = toScreen(view, WORLD.width, y);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  const corner = toScreen(view, 0, 0);
  const far = toScreen(view, WORLD.width, WORLD.height);
  ctx.strokeStyle = 'rgba(110, 150, 210, 0.22)';
  ctx.strokeRect(corner.x, corner.y, far.x - corner.x, far.y - corner.y);
}

function drawDangerZones(ctx, state, view, time) {
  const star = SITES.find((site) => site.id === 'cinder-star');
  if (state.known.has(star.id)) {
    const p = toScreen(view, star.x, star.y);
    ctx.strokeStyle = 'rgba(255, 122, 144, 0.4)';
    ctx.setLineDash([5, 7]);
    ctx.lineDashOffset = -time * 12;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 215 * view.scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, p.x, p.y + 215 * view.scale + 12, 'HEAT', 'rgba(255,150,165,0.85)', 10);
  }
}

function drawReef(ctx, view) {
  for (const rock of REEF_ROCKS) {
    const p = toScreen(view, rock.x, rock.y);
    const r = Math.max(1.2, rock.r * view.scale);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = 'rgba(216, 160, 205, 0.75)';
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.6);
    ctx.lineTo(0, -r);
    ctx.lineTo(r, r * 0.5);
    ctx.lineTo(r * 0.3, r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawRoute(ctx, state, view, time) {
  if (!state.waypoint || state.phase === 'title') return;
  const from = toScreen(view, state.ship.x, state.ship.y);
  const to = toScreen(view, state.waypoint.x, state.waypoint.y);
  ctx.strokeStyle = state.autopilot ? 'rgba(141, 240, 164, 0.28)' : 'rgba(87, 230, 217, 0.24)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.strokeStyle = state.autopilot ? 'rgba(190, 255, 205, 0.98)' : 'rgba(150, 255, 244, 0.95)';
  ctx.lineWidth = 3.4;
  ctx.setLineDash([11, 7]);
  ctx.lineDashOffset = -time * 26;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.arc(to.x, to.y, 15 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(to.x - 21, to.y);
  ctx.lineTo(to.x + 21, to.y);
  ctx.moveTo(to.x, to.y - 21);
  ctx.lineTo(to.x, to.y + 21);
  ctx.stroke();
  if (state.autopilot) {
    label(ctx, from.x + (to.x - from.x) * 0.2, from.y + (to.y - from.y) * 0.2 + 25, 'AUTOPILOT', '#c9ffd4', 12.5, true);
  }
}

function drawPredictedDrift(ctx, state, view) {
  if (state.phase !== 'flying' || state.ship.dockedAt) return;
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (speed < 8) return;
  const points = predictPath(state);
  points.forEach((point, index) => {
    const p = toScreen(view, point.x, point.y);
    ctx.globalAlpha = 0.75 * (1 - index / points.length);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawSite(ctx, state, view, site, time) {
  const pos = sitePosition(state, site);
  const p = toScreen(view, pos.x, pos.y);
  const r = Math.max(11, site.r * view.scale * 1.07);
  const known = siteState(state, site);

  if (known === 'unknown') {
    drawSignalBlip(ctx, p, time, site);
    return;
  }

  if (site.rings) drawRings(ctx, p, r, false);
  drawBody(ctx, site, p, r, time);
  if (site.rings) drawRings(ctx, p, r, true);

  if (state.selectedId === site.id) {
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -time * 18;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const charted = known === 'charted';
  const labelDrop = site.rings ? 34 : 19;
  label(ctx, p.x, p.y + r + labelDrop, site.name, charted ? PALETTE.amber : '#ffffff', 16, true);
  const sub = charted
    ? '◆ charted'
    : site.kind === 'depot'
      ? 'dock · refuel · refit'
      : `${site.yieldData} ◆ survey yield`;
  label(ctx, p.x, p.y + r + labelDrop + 17, sub, charted ? 'rgba(255,214,120,0.98)' : 'rgba(190,211,240,0.98)', 12.5, true);
}

function drawSignalBlip(ctx, p, time, site) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.6 + site.x * 0.01);
  ctx.strokeStyle = `rgba(183, 156, 255, ${0.35 + pulse * 0.45})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13 + pulse * 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(230, 220, 255, 0.95)';
  ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', p.x, p.y + 1);
  label(ctx, p.x, p.y + 32, 'unresolved signal', 'rgba(205,188,255,0.95)', 12, true);
}

function drawRings(ctx, p, r, front) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-0.32);
  ctx.strokeStyle = front ? 'rgba(255, 226, 178, 0.95)' : 'rgba(255, 226, 178, 0.45)';
  for (const [rx, width] of [[1.75, 5], [2.05, 3], [2.32, 2]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * rx, r * rx * 0.34, 0, front ? 0.12 : Math.PI + 0.12, front ? Math.PI - 0.12 : Math.PI * 2 - 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBody(ctx, site, p, r, time) {
  const [light, mid, dark] = site.colors;
  if (site.face === 'station' || site.face === 'wreck') return drawStation(ctx, site, p, r, time);
  if (site.face === 'arch') return drawArch(ctx, site, p, r, time);
  if (site.face === 'anomaly') return drawAnomaly(ctx, site, p, r, time);
  if (site.face === 'reef') return drawReefHeart(ctx, site, p, r, time);
  if (site.face === 'comet') return drawComet(ctx, site, p, r, time);
  if (site.face === 'craters') return drawTwinMoons(ctx, site, p, r, time);

  const halo = ctx.createRadialGradient(p.x, p.y, r * 0.7, p.x, p.y, r * 1.75);
  halo.addColorStop(0, hexToRgba(site.accent, site.face === 'star' ? 0.5 : 0.22));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 1.75, 0, Math.PI * 2);
  ctx.fill();

  const sphere = ctx.createRadialGradient(p.x - r * 0.38, p.y - r * 0.42, r * 0.12, p.x, p.y, r * 1.08);
  sphere.addColorStop(0, light);
  sphere.addColorStop(0.55, mid);
  sphere.addColorStop(1, dark);
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.clip();
  drawFaceFeatures(ctx, site, p, r, time);
  const shade = ctx.createLinearGradient(p.x - r, p.y, p.x + r, p.y);
  shade.addColorStop(0, 'rgba(255,255,255,0.10)');
  shade.addColorStop(0.62, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(2,4,14,0.52)');
  ctx.fillStyle = shade;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  ctx.restore();

  ctx.strokeStyle = hexToRgba(site.accent, 0.55);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFaceFeatures(ctx, site, p, r, time) {
  const local = makeRng(site.x * 7 + site.y);
  if (site.face === 'bands') {
    const bands = ['rgba(255,240,214,0.5)', 'rgba(160,90,40,0.45)', 'rgba(255,214,160,0.5)', 'rgba(140,74,32,0.4)'];
    bands.forEach((color, index) => {
      ctx.fillStyle = color;
      const y = p.y - r * 0.72 + index * r * 0.38 + Math.sin(time * 0.4 + index) * 1.5;
      ctx.beginPath();
      ctx.ellipse(p.x, y, r * 1.05, r * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(214, 84, 48, 0.85)';
    ctx.beginPath();
    ctx.ellipse(p.x + r * 0.34, p.y + r * 0.24, r * 0.3, r * 0.19, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,200,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (site.face === 'ocean' || site.face === 'jungle') {
    ctx.fillStyle = site.face === 'ocean' ? 'rgba(84, 190, 120, 0.9)' : 'rgba(24, 92, 48, 0.75)';
    for (let i = 0; i < 7; i += 1) {
      const x = p.x + range(local, -0.72, 0.72) * r;
      const y = p.y + range(local, -0.66, 0.66) * r;
      ctx.beginPath();
      ctx.ellipse(x, y, range(local, 0.16, 0.4) * r, range(local, 0.1, 0.24) * r, local() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 6; i += 1) {
      const x = p.x + range(local, -0.8, 0.8) * r;
      const y = p.y + range(local, -0.75, 0.75) * r;
      ctx.beginPath();
      ctx.ellipse(x, y, range(local, 0.24, 0.46) * r, r * 0.07, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (site.face === 'desert') {
    ctx.strokeStyle = 'rgba(255, 214, 170, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      const y = p.y - r * 0.7 + i * r * 0.27;
      ctx.moveTo(p.x - r, y);
      ctx.bezierCurveTo(p.x - r * 0.3, y - r * 0.22, p.x + r * 0.3, y + r * 0.22, p.x + r, y - r * 0.08);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 246, 230, 0.75)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.85, p.y + r * 0.45);
    ctx.bezierCurveTo(p.x - r * 0.2, p.y + r * 0.05, p.x + r * 0.25, p.y + r * 0.6, p.x + r * 0.85, p.y + r * 0.2);
    ctx.stroke();
  }
  if (site.face === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - r * 0.82, r * 0.62, r * 0.3, 0, 0, Math.PI * 2);
    ctx.ellipse(p.x, p.y + r * 0.86, r * 0.55, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 150, 200, 0.8)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 7; i += 1) {
      const x = p.x + range(local, -0.75, 0.75) * r;
      const y = p.y + range(local, -0.6, 0.6) * r;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + range(local, -0.34, 0.34) * r, y + range(local, -0.2, 0.3) * r);
      ctx.lineTo(x + range(local, -0.4, 0.4) * r, y + range(local, 0.1, 0.44) * r);
      ctx.stroke();
    }
  }
  if (site.face === 'lava') {
    ctx.strokeStyle = 'rgba(255, 190, 80, 0.95)';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = '#ff8a3a';
    ctx.shadowBlur = 8;
    for (let i = 0; i < 8; i += 1) {
      let x = p.x + range(local, -0.8, 0.5) * r;
      let y = p.y + range(local, -0.75, 0.75) * r;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let step = 0; step < 3; step += 1) {
        x += range(local, 0.08, 0.34) * r;
        y += range(local, -0.2, 0.2) * r;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  if (site.face === 'crystal') {
    for (let i = 0; i < 12; i += 1) {
      const x = p.x + range(local, -0.78, 0.78) * r;
      const y = p.y + range(local, -0.5, 0.78) * r;
      const h = range(local, 0.28, 0.72) * r;
      ctx.fillStyle = i % 2 ? 'rgba(255,244,205,0.9)' : 'rgba(232,182,76,0.85)';
      ctx.beginPath();
      ctx.moveTo(x - h * 0.18, y);
      ctx.lineTo(x, y - h);
      ctx.lineTo(x + h * 0.18, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (site.face === 'dark') {
    ctx.strokeStyle = 'rgba(183, 156, 255, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.94, Math.PI * 0.75, Math.PI * 1.65);
    ctx.stroke();
    ctx.fillStyle = 'rgba(183,156,255,0.5)';
    for (let i = 0; i < 16; i += 1) {
      const angle = local() * Math.PI * 2;
      const radius = range(local, 0.25, 0.9) * r;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(angle) * radius, p.y + Math.sin(angle) * radius, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (site.face === 'star') {
    ctx.strokeStyle = 'rgba(255, 220, 140, 0.75)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2 + time * 0.12;
      const inner = r * 1.04;
      const outer = r * (1.28 + 0.16 * Math.sin(time * 2.2 + i * 1.7));
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(angle) * inner, p.y + Math.sin(angle) * inner);
      ctx.lineTo(p.x + Math.cos(angle) * outer, p.y + Math.sin(angle) * outer);
      ctx.stroke();
    }
  }
}

function drawTwinMoons(ctx, site, p, r, time) {
  const bob = Math.sin(time * 0.8) * 2;
  moon(ctx, site, p.x - r * 0.52, p.y + bob, r * 0.62);
  moon(ctx, site, p.x + r * 0.56, p.y - bob, r * 0.5);
  ctx.strokeStyle = 'rgba(207,224,245,0.35)';
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r * 1.05, r * 0.52, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function moon(ctx, site, x, y, r) {
  const [light, mid, dark] = site.colors;
  const sphere = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  sphere.addColorStop(0, light);
  sphere.addColorStop(0.6, mid);
  sphere.addColorStop(1, dark);
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  const local = makeRng(Math.round(x + y));
  ctx.fillStyle = 'rgba(70, 88, 112, 0.55)';
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.arc(x + range(local, -0.6, 0.6) * r, y + range(local, -0.6, 0.6) * r, range(local, 0.08, 0.2) * r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStation(ctx, site, p, r, time) {
  const wreck = site.face === 'wreck';
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(wreck ? 0.5 + Math.sin(time * 0.25) * 0.05 : time * 0.05);
  ctx.strokeStyle = wreck ? 'rgba(150,175,205,0.9)' : 'rgba(255,220,150,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * r * 0.2, Math.sin(angle) * r * 0.2);
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    ctx.stroke();
  }
  ctx.fillStyle = wreck ? '#7e97b5' : '#ffc857';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  const blink = Math.sin(time * 3.4) > 0.2;
  ctx.fillStyle = blink ? '#8df0a4' : 'rgba(141,240,164,0.25)';
  ctx.beginPath();
  ctx.arc(r, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  if (!wreck) {
    ctx.fillStyle = 'rgba(120,190,255,0.85)';
    ctx.fillRect(-r * 1.55, -r * 0.16, r * 0.5, r * 0.32);
    ctx.fillRect(r * 1.05, -r * 0.16, r * 0.5, r * 0.32);
  }
  ctx.restore();
}

function drawArch(ctx, site, p, r, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const glow = 0.55 + 0.45 * Math.sin(time * 1.8);
  ctx.strokeStyle = `rgba(141, 240, 217, ${0.55 + glow * 0.4})`;
  ctx.lineWidth = 7;
  ctx.shadowColor = '#57e6d9';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, r * 0.45, r * 0.92, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2c7d70';
  ctx.fillRect(-r * 1.02, r * 0.4, r * 0.22, r * 0.72);
  ctx.fillRect(r * 0.8, r * 0.4, r * 0.22, r * 0.72);
  ctx.fillStyle = 'rgba(217,255,244,0.95)';
  ctx.beginPath();
  ctx.arc(0, -r * 0.48, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAnomaly(ctx, site, p, r, time) {
  for (let i = 0; i < 4; i += 1) {
    const radius = r * (0.45 + i * 0.34) + Math.sin(time * 2 + i) * 2;
    ctx.strokeStyle = `rgba(183, 156, 255, ${0.85 - i * 0.18})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, radius, radius * 0.62, -0.4 + time * 0.08, 0, Math.PI * 2);
    ctx.stroke();
  }
  const core = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 0.7);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.4, '#cdb8ff');
  core.addColorStop(1, 'rgba(74,52,134,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
}

function drawReefHeart(ctx, site, p, r, time) {
  const local = makeRng(99);
  for (let i = 0; i < 13; i += 1) {
    const angle = local() * Math.PI * 2;
    const radius = range(local, 0.1, 0.85) * r;
    const x = p.x + Math.cos(angle) * radius;
    const y = p.y + Math.sin(angle) * radius * 0.72;
    const size = range(local, 0.16, 0.42) * r;
    ctx.fillStyle = i % 3 ? 'rgba(230, 180, 220, 0.9)' : 'rgba(255, 227, 242, 0.95)';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(local() * Math.PI + Math.sin(time + i) * 0.04);
    ctx.beginPath();
    ctx.moveTo(-size, size * 0.55);
    ctx.lineTo(0, -size);
    ctx.lineTo(size, size * 0.45);
    ctx.lineTo(size * 0.25, size * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawComet(ctx, site, p, r, time) {
  const tailAngle = Math.atan2(p.y - 300, p.x - 500) + 0.7;
  const tail = ctx.createLinearGradient(p.x, p.y, p.x + Math.cos(tailAngle) * r * 6, p.y + Math.sin(tailAngle) * r * 6);
  tail.addColorStop(0, 'rgba(190, 242, 255, 0.75)');
  tail.addColorStop(1, 'rgba(190, 242, 255, 0)');
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - r * 0.55);
  ctx.lineTo(p.x + Math.cos(tailAngle) * r * 6.4, p.y + Math.sin(tailAngle) * r * 6.4);
  ctx.lineTo(p.x, p.y + r * 0.55);
  ctx.closePath();
  ctx.fill();
  const nucleus = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, 1, p.x, p.y, r);
  nucleus.addColorStop(0, '#ffffff');
  nucleus.addColorStop(0.55, site.colors[1]);
  nucleus.addColorStop(1, site.colors[2]);
  ctx.fillStyle = nucleus;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(p.x + Math.sin(time * 5) * 2, p.y - r * 0.9, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawScanPulse(ctx, state, view) {
  if (!state.scanPulse) return;
  const p = toScreen(view, state.scanPulse.x, state.scanPulse.y);
  const progress = state.scanPulse.age / 1.5;
  for (let i = 0; i < 3; i += 1) {
    const local = Math.max(0, progress - i * 0.13);
    const radius = local * state.scanPulse.max * view.scale;
    ctx.strokeStyle = `rgba(87, 230, 217, ${0.8 * (1 - local)})`;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, state, view) {
  for (const particle of state.particles) {
    const p = toScreen(view, particle.x, particle.y);
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, particle.size * view.scale * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, state, view, time) {
  const ship = state.ship;
  const p = toScreen(view, ship.x, ship.y);
  const size = 28;

  const lamp = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 76);
  lamp.addColorStop(0, 'rgba(255, 226, 160, 0.42)');
  lamp.addColorStop(1, 'rgba(255, 226, 160, 0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 76, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.heading);

  if (ship.thrusting) {
    const flame = size * (1.45 + Math.sin(time * 34) * 0.24 + Math.random() * 0.14);
    const fire = ctx.createLinearGradient(-size * 0.72, 0, -size * 0.72 - flame, 0);
    fire.addColorStop(0, '#fff6d8');
    fire.addColorStop(0.45, '#ffb03a');
    fire.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.moveTo(-size * 0.7, -size * 0.3);
    ctx.lineTo(-size * 0.72 - flame, 0);
    ctx.lineTo(-size * 0.7, size * 0.3);
    ctx.closePath();
    ctx.fill();
  }

  // Swept fins first, so the hull silhouette reads over them.
  ctx.fillStyle = '#25a7b8';
  ctx.beginPath();
  ctx.moveTo(-size * 0.15, -size * 0.28);
  ctx.lineTo(-size * 0.95, -size * 0.92);
  ctx.lineTo(-size * 0.62, -size * 0.1);
  ctx.closePath();
  ctx.moveTo(-size * 0.15, size * 0.28);
  ctx.lineTo(-size * 0.95, size * 0.92);
  ctx.lineTo(-size * 0.62, size * 0.1);
  ctx.closePath();
  ctx.fill();

  const hull = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
  hull.addColorStop(0, '#f4f8ff');
  hull.addColorStop(0.5, '#b9cadd');
  hull.addColorStop(1, '#5f7d9e');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(size * 1.25, 0);
  ctx.quadraticCurveTo(size * 0.55, -size * 0.48, -size * 0.55, -size * 0.4);
  ctx.lineTo(-size * 0.82, -size * 0.18);
  ctx.lineTo(-size * 0.82, size * 0.18);
  ctx.lineTo(-size * 0.55, size * 0.4);
  ctx.quadraticCurveTo(size * 0.55, size * 0.48, size * 1.25, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(5, 18, 36, 0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffc857';
  ctx.beginPath();
  ctx.arc(size * 0.18, 0, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8dd';
  ctx.beginPath();
  ctx.arc(size * 0.18, 0, size * 0.17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#17324f';
  ctx.beginPath();
  ctx.ellipse(size * 0.72, 0, size * 0.24, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#57e6d9';
  ctx.beginPath();
  ctx.arc(-size * 0.78, -size * 0.3, 2.4, 0, Math.PI * 2);
  ctx.arc(-size * 0.78, size * 0.3, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!state.card) shipNameplate(ctx, p.x, p.y - 46);
}

function shipNameplate(ctx, x, y) {
  const text = 'SV PALE LANTERN';
  ctx.font = '900 12.5px "Segoe UI", system-ui, sans-serif';
  const width = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(4, 13, 26, 0.82)';
  ctx.strokeStyle = 'rgba(255, 200, 87, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 11, width, 22, 7);
  ctx.fill();
  ctx.stroke();
  label(ctx, x, y + 0.5, text, '#fff0cd', 12.5, true);
}

function drawSurveyRing(ctx, state, view) {
  if (!state.surveying) return;
  const site = SITES.find((item) => item.id === state.surveying.siteId);
  const pos = sitePosition(state, site);
  const p = toScreen(view, pos.x, pos.y);
  const r = Math.max(16, site.r * view.scale) + 20;
  ctx.strokeStyle = 'rgba(255,200,87,0.28)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + state.surveying.progress * Math.PI * 2);
  ctx.stroke();
  label(ctx, p.x, p.y - r - 14, `SURVEYING ${Math.round(state.surveying.progress * 100)}%`, PALETTE.amber, 12, true);
}

function drawVignette(ctx, view) {
  const vignette = ctx.createRadialGradient(
    view.width / 2, view.height / 2, Math.min(view.width, view.height) * 0.42,
    view.width / 2, view.height / 2, Math.max(view.width, view.height) * 0.78,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, view.width, view.height);
}

function label(ctx, x, y, text, color, size, bold = false) {
  ctx.font = `${bold ? '800' : '600'} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 5;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

function hexToRgba(hex, alpha) {
  const value = parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
