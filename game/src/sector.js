// The Quiet Reach: every place worth burning fuel to reach.
// Near sites pay modestly and safely; the far edge pays in data,
// samples and trouble. Names and places are original to this game.

export const SITES = [
  {
    id: 'port-lumen', name: 'Port Lumen', kind: 'depot', x: 175, y: 955, r: 34,
    colors: ['#ffe9b0', '#e8a94e', '#8a5a1e'], accent: '#ffc857', face: 'station',
    gravity: 0, hazard: 'none', yieldData: 0, credits: 0, samples: 0,
    blurb: 'Home beacon and dock. Refuel, repair, refit — then go back out.',
    discovery: null,
  },
  {
    id: 'pell-rusk', name: 'Pell & Rusk', kind: 'moons', x: 430, y: 330, r: 40,
    colors: ['#e8eef7', '#a9b8cc', '#5d6f88'], accent: '#cfe0f5', face: 'craters',
    gravity: 900, hazard: 'none', yieldData: 95, credits: 8, samples: 1,
    blurb: 'Twin cratered moons locked face to face, close enough to share weather.',
    discovery: {
      title: 'Two moons, one shadow',
      text: 'Pell eclipses Rusk every nine hours. In the brief dark, frost blooms across both crater floors at once.',
    },
  },
  {
    id: 'vesskar', name: 'Vesskar', kind: 'planet', x: 475, y: 765, r: 56,
    colors: ['#ffb37a', '#d96f3c', '#7c3517'], accent: '#ffcf9e', face: 'desert',
    gravity: 2600, hazard: 'gravity', yieldData: 120, credits: 10, samples: 1,
    blurb: 'A rust-red desert world scored by dry riverbeds wide as seas.',
    discovery: {
      title: 'Rivers that remember rain',
      text: 'The old riverbeds still carry salt ghosts of an ocean. Your cores come up striped white and copper.',
    },
  },
  {
    id: 'cinder-star', name: 'The Cinder Star', kind: 'star', x: 285, y: 185, r: 58,
    colors: ['#fff3c4', '#ffb03a', '#d95f16'], accent: '#ffd97a', face: 'star',
    gravity: 5200, hazard: 'heat', yieldData: 210, credits: 0, samples: 0,
    blurb: 'A small, furious star. Its corona can be skimmed by the brave and the well-shielded.',
    discovery: {
      title: 'Corona skim',
      text: 'The Lantern rides a tongue of plasma and comes out glowing, holds full of starlight measurements.',
    },
    choice: {
      prompt: 'The corona is rich and the hull is complaining. How deep do you dip?',
      options: [
        { label: 'Skim shallow · +90 ◆', effect: 'skim-shallow' },
        { label: 'Dive deep · +210 ◆, hull −14', effect: 'skim-deep' },
      ],
    },
  },
  {
    id: 'ondara', name: 'Ondara', kind: 'planet', x: 655, y: 445, r: 64,
    colors: ['#a8ecff', '#2e9fd8', '#14507e'], accent: '#bff3ff', face: 'ocean',
    gravity: 3000, hazard: 'none', yieldData: 150, credits: 12, samples: 1,
    blurb: 'A blue world with one green archipelago and weather that never sits still.',
    discovery: {
      title: 'A sea that glows back',
      text: 'Night-side plankton answer the Lantern\u2019s lamp in slow green waves, coast to coast.',
    },
  },
  {
    id: 'kites-rest', name: 'Kite\u2019s Rest', kind: 'station', x: 755, y: 185, r: 30,
    colors: ['#d7e6f5', '#7e97b5', '#3c4f6b'], accent: '#57e6d9', face: 'wreck',
    gravity: 0, hazard: 'radiation', yieldData: 170, credits: 46, samples: 1,
    blurb: 'A derelict waystation, still turning, still blinking its docking light.',
    discovery: {
      title: 'The last log of Kite\u2019s Rest',
      text: 'The crew left in good order, decades ago. Someone watered the hydroponics on the way out.',
    },
    choice: {
      prompt: 'The reactor bay is hot but the vault is intact. What do you take?',
      options: [
        { label: 'Salvage the vault · +46 ¢', effect: 'salvage' },
        { label: 'Decode the archive · +170 ◆', effect: 'archive' },
      ],
    },
  },
  {
    id: 'lirra', name: 'Lirra', kind: 'planet', x: 845, y: 885, r: 57,
    colors: ['#c9ffb0', '#4fae5e', '#1e5c33'], accent: '#d8ffc4', face: 'jungle',
    gravity: 2700, hazard: 'none', yieldData: 165, credits: 14, samples: 2,
    blurb: 'A green world under permanent cloud, loud with radio static that sounds almost like birdsong.',
    discovery: {
      title: 'Canopy taller than weather',
      text: 'Trees three kilometres high hold lakes in their crowns. Something up there is definitely watching.',
    },
  },
  {
    id: 'threnos', name: 'Threnos', kind: 'planet', x: 1015, y: 175, r: 51,
    colors: ['#ffffff', '#bcd9ef', '#5f87ad'], accent: '#eaf7ff', face: 'ice',
    gravity: 2300, hazard: 'none', yieldData: 180, credits: 10, samples: 1,
    blurb: 'An ice world with a warm ocean sealed under two kilometres of blue glass.',
    discovery: {
      title: 'Something knocks from below',
      text: 'Sonar returns a slow, regular knocking from under the ice. It stops when you knock back.',
    },
  },
  {
    id: 'glass-reef', name: 'The Glass Reef', kind: 'rocks', x: 1045, y: 775, r: 62,
    colors: ['#ffe3f2', '#c98bb8', '#6e4468'], accent: '#ffd3ec', face: 'reef',
    gravity: 0, hazard: 'rocks', yieldData: 195, credits: 30, samples: 2,
    blurb: 'A reef of fused glass asteroids, each one ringing faintly when the scan touches it.',
    discovery: {
      title: 'A reef that rings',
      text: 'Every shard hums a different note. Together they play a chord no one wrote.',
    },
  },
  {
    id: 'morvain', name: 'Morvain', kind: 'gasgiant', x: 1145, y: 545, r: 86,
    colors: ['#ffe0b8', '#d99a5b', '#8a5426'], accent: '#ffedcf', face: 'bands', rings: true,
    gravity: 6800, hazard: 'gravity', yieldData: 230, credits: 18, samples: 1,
    blurb: 'A ringed giant with a storm older than the chart. Skimming its upper air refills the tanks.',
    discovery: {
      title: 'The storm that watches',
      text: 'Morvain\u2019s great storm has a calm, clear eye — and in it, a perfect hexagon of still air.',
    },
    choice: {
      prompt: 'The upper atmosphere is mostly hydrogen. The scoops are ready.',
      options: [
        { label: 'Scoop fuel · +38 fuel', effect: 'scoop' },
        { label: 'Sample the storm · +230 ◆', effect: 'storm' },
      ],
    },
  },
  {
    id: 'hollow-choir', name: 'The Hollow Choir', kind: 'anomaly', x: 1240, y: 115, r: 34,
    colors: ['#e6dcff', '#9a7fe0', '#4a3486'], accent: '#cdb8ff', face: 'anomaly',
    gravity: 1400, hazard: 'radiation', yieldData: 285, credits: 0, samples: 1,
    blurb: 'A signal with no source, harmonising with itself in a minor key.',
    discovery: {
      title: 'It harmonises with you',
      text: 'The Choir takes the Lantern\u2019s engine note and returns it as a chord. The recording alone is priceless.',
    },
  },
  {
    id: 'pyrrha', name: 'Pyrrha', kind: 'planet', x: 1275, y: 915, r: 53,
    colors: ['#ffd28a', '#e05a2b', '#6e1f10'], accent: '#ffb37a', face: 'lava',
    gravity: 2900, hazard: 'heat', yieldData: 240, credits: 22, samples: 2,
    blurb: 'A volcanic world rebuilding its own surface, one eruption at a time.',
    discovery: {
      title: 'New land, still warm',
      text: 'You chart a coastline that did not exist last sol. The map will be wrong again by morning.',
    },
  },
  {
    id: 'aurelith', name: 'Aurelith', kind: 'planet', x: 1390, y: 295, r: 47,
    colors: ['#fff0c9', '#e8b64c', '#8a5f14'], accent: '#ffe9a8', face: 'crystal',
    gravity: 2100, hazard: 'none', yieldData: 300, credits: 60, samples: 2,
    blurb: 'A crystal world that throws rainbows across its own night side.',
    discovery: {
      title: 'A world cut like a gem',
      text: 'Crystal ranges focus the Cinder Star into beams that sweep the plains like slow lighthouses.',
    },
  },
  {
    id: 'listening-arch', name: 'The Listening Arch', kind: 'gate', x: 1465, y: 625, r: 44,
    colors: ['#d9fff4', '#4fb8a5', '#175e57'], accent: '#8df0d9', face: 'arch',
    gravity: 1800, hazard: 'radiation', yieldData: 340, credits: 0, samples: 1,
    blurb: 'A stone arch the size of a moon, facing nothing, listening to everything.',
    discovery: {
      title: 'Older than the star',
      text: 'The Arch predates the Cinder Star. Its inner face is covered in star charts of a sky that no longer exists.',
    },
  },
  {
    id: 'widows-lantern', name: 'Widow\u2019s Lantern', kind: 'comet', x: 920, y: 1045, r: 26,
    colors: ['#eafcff', '#8fd8e8', '#3a7d96'], accent: '#c9f6ff', face: 'comet', moving: true,
    gravity: 300, hazard: 'none', yieldData: 220, credits: 16, samples: 2,
    blurb: 'A bright comet on a long ellipse. Catch it gently — it does not wait.',
    discovery: {
      title: 'Ice older than oceans',
      text: 'The comet\u2019s ice carries chemistry from before the Quiet Reach had planets at all.',
    },
  },
  {
    id: 'umbral-seed', name: 'The Umbral Seed', kind: 'dark', x: 1460, y: 1040, r: 42,
    colors: ['#8a93b8', '#343c5e', '#0c1024'], accent: '#b79cff', face: 'dark',
    gravity: 4200, hazard: 'gravity', yieldData: 420, credits: 80, samples: 3,
    blurb: 'A dark world at the chart\u2019s edge that bends starlight around its rim.',
    discovery: {
      title: 'The seed at the edge',
      text: 'Starlight bends around the Seed like water around a stone. Whatever it is, it is not finished growing.',
    },
  },
];

export const KIND_LABELS = {
  depot: 'Depot · home beacon',
  star: 'Star',
  planet: 'Planet',
  gasgiant: 'Gas giant',
  station: 'Derelict station',
  rocks: 'Asteroid reef',
  gate: 'Ancient structure',
  anomaly: 'Signal anomaly',
  moons: 'Twin moons',
  comet: 'Comet',
  dark: 'Dark world',
};

export function siteById(id) {
  return SITES.find((site) => site.id === id) || null;
}

export function chartableSites() {
  return SITES.filter((site) => site.kind !== 'depot');
}
