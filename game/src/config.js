// Ember Post: Night Lantern Run — shared numbers for the valley, the plane and the sorties.
// Units are metres, metres per second and seconds throughout; the HUD converts for display.
export const STEP = 1 / 60;
export const WORLD = {
  size: 9000,            // the valley is a 9 km square, centred on the home strip
  stripX: 0, stripZ: 0,  // home runway centre
  stripHeading: 0,       // runway runs north (heading 0)
  stripLength: 900,
  stripWidth: 46,
  ceiling: 1400,
};
export const PLANE = {
  maxSpeed: 78,          // m/s at full throttle, level
  stallSpeed: 21,        // below this the wing lets go
  climbRate: 11,         // m/s at full pitch, healthy speed
  turnRate: 0.62,        // rad/s at full bank, healthy speed
  accel: 7.5,            // m/s^2 toward the throttle's target speed
  fuelBurn: 0.34,        // tank fraction per 100 s at full throttle — a full beacon chain at cruise keeps a third of the tank
  startFuel: 1,
  startAltitude: 260,
  startSpeed: 44,
};
export const FLAME = {
  // The lantern flame is the sortie's second resource: wind strips it, calm air feeds it.
  safeSpeed: 52,         // above this the slipstream starts eating the flame
  gutterRate: 0.16,      // flame per second lost per 10 m/s over the safe speed
  feedRate: 0.10,        // flame per second regained in calm air below safe speed
  beaconFeed: 0.55,      // a lit beacon tops the flame back up as you pass through its ring
  lowWarning: 0.30,
};
export const SORTIES = [
  { id: 'beacons', name: 'Beacon Chain', goal: 'Thread each beacon ring to light it. Fast air gutters the lantern — slow down to keep the flame.' },
  { id: 'embers', name: 'Ember Drop', goal: 'Drop ember pots on the dark villages. The cyan marker shows where the pot will land.' },
  { id: 'return', name: 'Dawn Return', goal: 'Bring her home before the tank runs dry. Touchdown is judged on sink, speed, bank and centreline.' },
];
export const SCORE = {
  beaconLit: 300,
  emberNear: 400,
  emberFar: 150,
  fuelBonus: 500,        // multiplied by the fuel fraction left at the settlement
  damagePenalty: 6,      // per point of hull damage
  relightPenalty: 80,    // each time the flame dies and must be relit at a beacon
  faultHandled: 120,    // a mid-sortie fault answered with the right response
  faultSteadied: 40,    // a fault answered with the middle response
};
