// Knobs that change how the site looks or feels. Safe to tweak; nothing else depends on the exact values.
// CSS animation lengths (shake, toast slide, route draw, …) live in index.css under @theme instead.

// ── Background ─────────────────────────────────────────────────────────────
// Look of the WebGL sky. Directions in degrees: 0 right, 90 up.
export const SKY = {
  density: 0.8, // star count multiplier
  depth: 1.0, // 0 = all layers drift together, 1 = near layers much faster than far ones
  speed: 0.1, // drift speed, 0 = still
  direction: 120,
  twinkle: 0.0, // 0 steady .. 1 strong
  glow: 0.0, // halo and cross flare on the brightest stars
  warmth: 1, // 0 = all white, 1 = some blue and amber stars
  haze: 0.05, // strength of the green nebula clouds
  hazeColor: [0x34 / 255, 0xc8 / 255, 0x6c / 255], // --color-neon
}
export const SKY_FPS = 30 // a slow background doesn't need 60fps; halves the battery cost
export const SKY_MAX_DPR = 1.5 // sharpness cap on high-density screens

// ── Shared ─────────────────────────────────────────────────────────────────
export const TOAST_MS = 3_600 // how long a toast at the top stays (bingo wins, chase solves)
export const PROGRESS_FILL_MS = 2_267 // the green fill sliding across "n/8 leitud"

// ── Bingo ──────────────────────────────────────────────────────────────────
export const BINGO_MARKED_NAME_MS = 2_000 // how long the full name of a just-marked song shows above the card
export const BINGO_MIN_SQUARE_PX = 70 // the card never shrinks below this; on short screens the page scrolls instead
export const SONG_PEEK_MS = 500 // holding a song this long shows its full name instead of marking it
export const BINGO_CLAIM_HOLD_MS = 3_000 // how long the admins hold the win banner to confirm a claim
export const BINGO_UFO_FLIGHT_MS = 1_900 // the diagonal UFO: flying in from off the screen to the last cell, plus its fade there

// ── Planet chase ───────────────────────────────────────────────────────────
// Must match --animate-draw in index.css: the next planet reacts once the new route stretch is drawn
export const ROUTE_DRAW_MS = 1_200
export const ROUTE_EDGE = 0.167 // share of the canvas width kept free outside the route's turns
export const ROUTE_WOBBLE = 1.67 // how hand-drawn the route looks: 0 = neat and regular
// Opening glide (to the next planet on the chase, to the card on bingo): a pause, then baseMs + msPerPx per pixel
// travelled, capped at maxMs
export const PAGE_GLIDE = { delayMs: 267, baseMs: 600, msPerPx: 0.5, maxMs: 2400 }

// ── Outfit contest ─────────────────────────────────────────────────────────
export const RESULTS_NEW_MS = 15 * 60_000 // home's contest card shows "Nüüd" this long after results are (re)published
export const WINNER_NAME_MAX = 30 // a podium name's length; the server (validate.js, schema.sql) has the same limit
export const WINNER_DESCRIPTION_MAX = 50 // the outfit's description on the pillar; same on the server

// ── Admin ──────────────────────────────────────────────────────────────────
export const ADMIN_CONFIRM_MS = 4_000 // window for the second tap on "Lõpeta", "Avalikusta" and "Peida"
export const ADMIN_UNDO_MS = 6_000 // how long "Võta tagasi" stays after resetting this device
export const ADMIN_STALE_MS = 15_000 // no good refresh for this long → the status bar warns (3 missed polls)
