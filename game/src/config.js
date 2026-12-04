// Pale Lantern — tuning constants for one survey contract.

export const WORLD = { width: 1600, height: 1180 };

export const CONTRACT = {
  sitesToChart: 8,
  dataGoal: 900,
  solLimit: 24,
  secondsPerSol: 34,
};

export const SHIP = {
  startFuel: 100,
  startHull: 100,
  startCredits: 40,
  sampleHold: 6,
  thrustAccel: 92,
  brakeAccel: 150,
  maxDrift: 215,
  fuelPerThrustSecond: 3.4,
  dockSpeed: 54,
  surveyRange: 128,
  surveySeconds: 2.6,
  scanRange: 600,
  scanFuel: 2,
  scanCooldown: 5,
};

export const PALETTE = {
  ink: '#eaf2ff',
  dim: '#9db4d6',
  cyan: '#57e6d9',
  amber: '#ffc857',
  rose: '#ff7a90',
  green: '#8df0a4',
  violet: '#b79cff',
};

export const HAZARD_LABELS = {
  none: 'Calm',
  gravity: 'Gravity well',
  heat: 'Solar heat',
  rocks: 'Rock field',
  radiation: 'Radiation',
  unknown: 'Unknown',
};
