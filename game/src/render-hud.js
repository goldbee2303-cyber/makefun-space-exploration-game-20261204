// The Lantern's instruments: gauges across the top, the selected
// site's card, dock services when home, and the survey log that
// turns a route into a story the player can read back.

import { CONTRACT, HAZARD_LABELS } from './config.js';
import { dist } from './rng.js';
import { KIND_LABELS, siteById } from './sector.js';
import { currentSol, sitePosition, siteState } from './state.js';
import {
  DEPOT_SERVICES,
  UPGRADES,
  contractProgressLine,
  nearestSurveyable,
  upgradeCost,
} from './actions.js';
import { fuelEstimate } from './physics.js';
import { describeRouteDecision } from './route-decision.js';

const el = (id) => document.getElementById(id);

export function createHud(onAction) {
  const nodes = {
    fuelFill: el('fuel-fill'),
    fuelValue: el('fuel-value'),
    hullFill: el('hull-fill'),
    hullValue: el('hull-value'),
    data: el('data-value'),
    credits: el('credits-value'),
    samples: el('samples-value'),
    sol: el('sol-value'),
    solStat: el('sol-stat'),
    charted: el('charted-value'),
    objective: el('objective-text'),
    banner: el('banner'),
    bannerKicker: el('banner-kicker'),
    bannerTitle: el('banner-title'),
    bannerText: el('banner-text'),
    card: el('card'),
    siteKind: el('site-kind'),
    siteBadge: el('site-badge'),
    siteName: el('site-name'),
    siteDesc: el('site-desc'),
    factDistance: el('fact-distance'),
    factFuel: el('fact-fuel'),
    factYield: el('fact-yield'),
    factHazard: el('fact-hazard'),
    routeCall: el('route-call'),
    routeCallLabel: el('route-call-label'),
    routeCallText: el('route-call-text'),
    btnPlot: el('btn-plot'),
    btnScan: el('btn-scan'),
    btnSurvey: el('btn-survey'),
    depot: el('depot'),
    depotActions: el('depot-actions'),
    log: el('log'),
    logCount: el('log-count'),
    ticker: el('ticker-text'),
    speed: el('speed-readout'),
  };

  nodes.btnPlot.addEventListener('click', () => onAction('plot'));
  nodes.btnScan.addEventListener('click', () => onAction('scan'));
  nodes.btnSurvey.addEventListener('click', () => onAction('survey'));

  let logSignature = '';
  let cardSignature = '';
  let depotSignature = '';

  function update(state) {
    updateGauges(nodes, state);
    updateSiteCard(nodes, state);
    updateBanner(nodes, state);
    nodes.ticker.textContent = state.warning || state.ticker;
    nodes.ticker.style.color = state.warning ? '#ff9db0' : '';
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    nodes.speed.textContent = state.ship.dockedAt
      ? 'docked · Port Lumen'
      : `drift ${speed.toFixed(0)}${state.autopilot ? ' · autopilot' : ''}`;
    nodes.objective.textContent =
      state.phase === 'title'
        ? 'Chart 8 sites, gather 900 ◆ of survey data, then bring the Lantern home to Port Lumen before Sol 24 ends.'
        : state.phase === 'over'
          ? `Run complete — ${state.charted.size} sites · ${state.data} ◆ · score ${state.result?.score ?? 0}.`
          : contractProgressLine(state);

    const nextLog = state.log.map((entry) => entry.html).join('|');
    if (nextLog !== logSignature) {
      logSignature = nextLog;
      nodes.logCount.textContent = `${state.log.length} entr${state.log.length === 1 ? 'y' : 'ies'}`;
      nodes.log.innerHTML = state.log
        .map(
          (entry) =>
            `<li class="${entry.kind}"><span class="log-icon">${entry.icon}</span><span><span class="log-sol">Sol ${entry.sol}</span>${entry.html}</span></li>`,
        )
        .join('');
    }

    const nextCard = state.card ? JSON.stringify(state.card) : '';
    if (nextCard !== cardSignature) {
      cardSignature = nextCard;
      renderCard(nodes, state, onAction);
    }

    const docked = Boolean(state.ship.dockedAt) && state.phase === 'flying';
    const nextDepot = docked
      ? `${state.credits}|${Math.round(state.fuel)}|${Math.round(state.hull)}|${state.samples}|${JSON.stringify(state.upgrades)}`
      : '';
    if (nextDepot !== depotSignature) {
      depotSignature = nextDepot;
      renderDepot(nodes, state, onAction, docked);
    }
  }

  return { update };
}

function updateGauges(nodes, state) {
  const fuelShare = Math.max(0, state.fuel / state.fuelMax);
  const hullShare = Math.max(0, state.hull / state.hullMax);
  nodes.fuelFill.style.width = `${fuelShare * 100}%`;
  nodes.fuelFill.classList.toggle('low', fuelShare < 0.25);
  nodes.fuelValue.textContent = `${Math.ceil(state.fuel)} / ${state.fuelMax}`;
  nodes.hullFill.style.width = `${hullShare * 100}%`;
  nodes.hullFill.classList.toggle('low', hullShare < 0.3);
  nodes.hullValue.textContent = `${Math.ceil(state.hull)} / ${state.hullMax}`;
  nodes.data.textContent = `${state.data} ◆`;
  nodes.credits.textContent = `${state.credits} ¢`;
  nodes.samples.textContent = `${state.samples} / ${state.sampleHold}`;
  nodes.sol.textContent = `Sol ${currentSol(state)} / ${CONTRACT.solLimit}`;
  nodes.solStat.classList.toggle('urgent', currentSol(state) >= CONTRACT.solLimit - 3);
  nodes.charted.textContent = `${state.charted.size} / ${CONTRACT.sitesToChart}`;
}

function updateSiteCard(nodes, state) {
  const site = state.selectedId ? siteById(state.selectedId) : null;
  if (!site) {
    nodes.siteKind.textContent = 'Selected site';
    nodes.siteBadge.textContent = 'NO COURSE';
    nodes.siteBadge.className = '';
    nodes.siteName.textContent = 'No course plotted';
    nodes.siteDesc.textContent =
      'Click a planet, wreck or signal on the chart. Scan to learn what a site holds before you spend the fuel to reach it.';
    nodes.factDistance.textContent = '—';
    nodes.factFuel.textContent = '—';
    nodes.factYield.textContent = '?';
    nodes.factHazard.textContent = '?';
    updateRouteCall(nodes, describeRouteDecision(state, null, 'unknown', 0));
    nodes.btnPlot.disabled = true;
  } else {
    const known = siteState(state, site);
    const pos = sitePosition(state, site);
    const distance = Math.round(dist(state.ship.x, state.ship.y, pos.x, pos.y));
    nodes.siteKind.textContent = known === 'unknown' ? 'Unresolved signal' : KIND_LABELS[site.kind];
    nodes.siteBadge.textContent =
      known === 'charted' ? '◆ CHARTED' : known === 'known' ? 'SCANNED' : 'UNSCANNED';
    nodes.siteBadge.className = known === 'charted' ? 'done' : known === 'known' ? 'known' : '';
    nodes.siteName.textContent = known === 'unknown' ? 'Unknown signal' : site.name;
    nodes.siteDesc.textContent =
      known === 'unknown'
        ? 'Something is out there. A scan pulse from closer in will resolve it — or fly blind and find out the expensive way.'
        : site.blurb;
    const fuelCost = fuelEstimate(state, site);
    nodes.factDistance.textContent = `${distance} units`;
    nodes.factFuel.textContent = `≈ ${fuelCost} fuel`;
    nodes.factYield.textContent = known === 'unknown' ? '?' : site.kind === 'depot' ? '—' : `${site.yieldData} ◆`;
    nodes.factHazard.textContent = known === 'unknown' ? '?' : HAZARD_LABELS[site.hazard];
    updateRouteCall(nodes, describeRouteDecision(state, site, known, fuelCost));
    nodes.btnPlot.disabled = state.phase !== 'flying';
    nodes.btnPlot.textContent = state.waypoint?.siteId === site.id ? 'Course plotted ✓' : 'Plot course';
  }
  nodes.btnScan.disabled = state.phase !== 'flying' || state.scanCooldown > 0;
  nodes.btnScan.textContent =
    state.scanCooldown > 0 ? `Scan · ${Math.ceil(state.scanCooldown)}s` : 'Scan pulse';
  const near = state.phase === 'flying' ? nearestSurveyable(state) : null;
  nodes.btnSurvey.disabled = !near || Boolean(state.surveying);
  nodes.btnSurvey.textContent = state.surveying
    ? `Surveying ${Math.round(state.surveying.progress * 100)}%`
    : near
      ? `Survey ${near.site.name}`
      : 'Survey site';
  nodes.btnSurvey.classList.toggle('primary', Boolean(near) && !state.surveying);
}

function updateRouteCall(nodes, decision) {
  nodes.routeCallLabel.textContent = decision.label;
  nodes.routeCallText.textContent = decision.text;
  nodes.routeCall.classList.toggle('risk', decision.tone === 'risk');
}

function updateBanner(nodes, state) {
  if (!state.banner || state.card) {
    nodes.banner.classList.add('hidden');
    return;
  }
  nodes.banner.classList.remove('hidden');
  nodes.bannerKicker.textContent = state.banner.kicker;
  nodes.bannerTitle.textContent = state.banner.title;
  nodes.bannerText.textContent = state.banner.text;
}

function renderCard(nodes, state, onAction) {
  const card = state.card;
  if (!card) {
    nodes.card.classList.add('hidden');
    nodes.card.innerHTML = '';
    return;
  }
  const facts = card.facts
    ? `<div class="card-facts">${card.facts
        .map(([value, label]) => `<span><b>${value}</b>${label}</span>`)
        .join('')}</div>`
    : '';
  nodes.card.innerHTML = `
    <span class="card-kicker">${card.kicker}</span>
    <h2>${card.title}</h2>
    <p>${card.text}</p>
    ${facts}
    <div class="card-choices">
      ${card.options
        .map(
          (option, index) =>
            `<button type="button" class="${index === 0 ? 'primary' : ''}" data-action="${option.action}">${option.label}</button>`,
        )
        .join('')}
    </div>`;
  nodes.card.classList.remove('hidden');
  nodes.card.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => onAction(button.dataset.action));
  });
}

function renderDepot(nodes, state, onAction, docked) {
  nodes.depot.classList.toggle('hidden', !docked);
  if (!docked) {
    nodes.depotActions.innerHTML = '';
    return;
  }
  const services = DEPOT_SERVICES.map(
    (service) =>
      `<button type="button" data-action="depot:${service.id}"><b>${service.label}</b><br>${service.detail}</button>`,
  );
  const upgrades = UPGRADES.map((upgrade) => {
    const cost = upgradeCost(state, upgrade);
    const owned = state.upgrades[upgrade.id];
    return `<button type="button" data-action="depot:${upgrade.id}" ${state.credits < cost ? 'disabled' : ''}><b>${upgrade.label}</b> · ${cost} ¢${owned ? ` · Mk ${owned + 1}` : ''}<br>${upgrade.detail}</button>`;
  });
  nodes.depotActions.innerHTML = [...services, ...upgrades].join('');
  nodes.depotActions.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => onAction(button.dataset.action));
  });
}
