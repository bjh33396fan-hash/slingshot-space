// ROLE: the tuning numbers of SLINGSHOT, in one place: screen size, ship thrust and fuel burn,
// gravity strength, scan range and time, the length of the return window and the scoring. Every
// other file reads these; none of them hides a number of its own.

/** The logical canvas: everything is drawn at 1280x720 and scaled to fit the window. */
export const VIEW = { width: 1280, height: 720 };

/** Fixed simulation step in seconds (the world always advances in these). */
export const STEP = 1 / 60;

export const SHIP = {
  /** Thrust acceleration while the engine burns, in world units per second squared. */
  thrust: 60,
  /** Turn rate in radians per second. */
  turn: 3.2,
  /** Fuel burned per second of thrust: a full tank is 100, so 33 seconds of burn in all. */
  burn: 3,
  fuelMax: 100,
  hullMax: 100,
  /** How slow (units per second) the ship must be to dock at the station. */
  dockSpeed: 90,
  /** Drawn size on screen in pixels, whatever the camera zoom, so the ship always reads. */
  drawSize: 30,
};

/** Gravity: a body pulls with accel = G * mass / d^2, softened near the surface. */
export const GRAVITY = { G: 0.25, soften: 40 };

export const SCAN = {
  /** Extra distance beyond a body's radius at which its scan works. */
  range: 320,
  /** Seconds the scan key must be held to finish a scan. */
  seconds: 1.4,
};

/** The return window: the beacon must be home before this many seconds run out. */
export const WINDOW_SECONDS = 480;

/** Trajectory forecast: how far ahead the dashed course line looks. */
export const FORECAST = { seconds: 34, every: 6 };

export const SCORE = {
  /** Bonus for docking at the station with the Far Beacon in tow. */
  beaconHome: 500,
  /** Points per unit of fuel left in the tank at the end. */
  perFuel: 3,
  /** Points per second left on the window at the end. */
  perSecond: 1,
};

/** Camera zoom: world units to screen pixels while flying, and on the sector chart. */
export const CAMERA = { fly: 0.34, chart: 0.052 };
