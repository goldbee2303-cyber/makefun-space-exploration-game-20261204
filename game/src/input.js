// Keyboard and mouse: thrust with WASD or arrows, brake with
// Shift, scan with Space, survey with E, autopilot with F,
// and click the chart to select a site or drop a waypoint.

import { dist } from './rng.js';
import { SITES } from './sector.js';
import { sitePosition } from './state.js';
import { toWorld } from './render-map.js';

export function createInput(canvas, getState, getView, handlers) {
  const keys = new Set();

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ') handlers.onScan();
    if (key === 'e') handlers.onSurvey();
    if (key === 'f') handlers.onAutopilot();
    if (key === 'enter') handlers.onConfirm();
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
  });

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const world = toWorld(getView(), event.clientX - rect.left, event.clientY - rect.top);
    const state = getState();
    let best = null;
    for (const site of SITES) {
      const pos = sitePosition(state, site);
      const d = dist(world.x, world.y, pos.x, pos.y);
      if (d < Math.max(64, site.r + 34) && (!best || d < best.d)) best = { site, d };
    }
    if (best) handlers.onSelectSite(best.site);
    else handlers.onWaypoint(world);
  });

  function read() {
    let thrustX = 0;
    let thrustY = 0;
    if (keys.has('w') || keys.has('arrowup')) thrustY -= 1;
    if (keys.has('s') || keys.has('arrowdown')) thrustY += 1;
    if (keys.has('a') || keys.has('arrowleft')) thrustX -= 1;
    if (keys.has('d') || keys.has('arrowright')) thrustX += 1;
    const mag = Math.hypot(thrustX, thrustY);
    if (mag > 1) {
      thrustX /= mag;
      thrustY /= mag;
    }
    return {
      thrustX,
      thrustY,
      brake: keys.has('shift') || keys.has('x'),
    };
  }

  return { read };
}
