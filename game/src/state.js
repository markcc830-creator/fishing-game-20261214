// Lantern Tide — game state and rules: casting, fish behaviour, the bite,
// the tension fight, coins, gear, quests and the day clock.
// Rendering lives in render.js; this file never touches the canvas.

import { SPECIES, SPOTS, GEAR, QUESTS, DAY_PHASES, speciesById } from "./data.js";
import { makeRng } from "./rng.js";

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 332;
export const ANGLER = { x: 196, y: SURFACE_Y };
export const SAVE_KEY = "lantern-tide-save-v1";

export function gearTier(state, id) {
  const gear = GEAR.find((g) => g.id === id);
  return gear.tiers[state.gear[id]];
}

export function phaseAt(hour) {
  if (hour < 8.5) return DAY_PHASES[0];
  if (hour < 16.5) return DAY_PHASES[1];
  if (hour < 19.5) return DAY_PHASES[2];
  return DAY_PHASES[3];
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    seed,
    phase: "title", // title | aim | charging | flying | waiting | bite | fight | caught | dayend
    overlay: null, // null | shop | log | pause | help
    spot: 0,
    unlocked: [true, false, false],
    coins: 40,
    gear: { rod: 0, line: 0, bait: 0 },
    day: 1,
    hour: 7.2,
    casts: 0,
    caughtToday: 0,
    earnedToday: 0,
    totalCaught: 0,
    bestWeight: 0,
    log: [], // today's catches, newest first
    almanac: {}, // speciesId -> {count, best}
    quests: [],
    questDone: {},
    spotsCaught: {},
    rareToday: 0,
    heavyToday: 0,
    aimAngle: -0.58, // radians, up-right
    power: 0,
    powerDir: 1,
    bobber: null, // {x,y,vx,vy,landed}
    target: null, // the fish coming for the bait
    school: [],
    biteTimer: 0,
    nibbleTimer: 0,
    fight: null,
    lastCatch: null,
    message: "",
    messageTimer: 0,
    toast: "",
    toastTimer: 0,
    time: 0,
    ripples: [],
    splashes: [],
    shake: 0,
  };
  rollQuests(state);
  stockSchool(state);
  return state;
}

export function rollQuests(state) {
  const pool = QUESTS.slice();
  state.quests = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const idx = Math.floor(state.rng.next() * pool.length);
    state.quests.push(pool.splice(idx, 1)[0]);
  }
  state.questDone = {};
}

export function questProgress(state, quest) {
  switch (quest.metric) {
    case "caught": return state.caughtToday;
    case "earned": return state.earnedToday;
    case "rare": return state.rareToday;
    case "heavy": return state.heavyToday;
    case "spots": return Object.keys(state.spotsCaught).length;
    default: return 0;
  }
}

function checkQuests(state, events) {
  for (const quest of state.quests) {
    if (!state.questDone[quest.id] && questProgress(state, quest) >= quest.goal) {
      state.questDone[quest.id] = true;
      state.coins += quest.reward;
      events.push({ type: "quest", quest });
      showToast(state, `Quest complete: ${quest.text}  +${quest.reward} coins`);
    }
  }
}

export function showToast(state, text) {
  state.toast = text;
  state.toastTimer = 3.2;
}

export function showMessage(state, text, seconds = 2.4) {
  state.message = text;
  state.messageTimer = seconds;
}

// Which species can appear here, now, with this bait — and how likely.
export function speciesWeights(state) {
  const phase = phaseAt(state.hour).id;
  const bait = gearTier(state, "bait");
  return SPECIES
    .filter((s) => s.spots.includes(state.spot))
    .map((s) => {
      let w = [100, 55, 26, 10, 4][s.rarity];
      if (s.times.includes(phase)) w *= 2.4; else w *= 0.35;
      w *= 1 + bait.rare * s.rarity * 0.55;
      return { species: s, weight: w };
    });
}

export function rollSpecies(state) {
  const table = speciesWeights(state);
  return state.rng.weighted(table, (t) => t.weight).species;
}

function makeFish(state, species, x, y) {
  return {
    species,
    x, y,
    dir: state.rng.chance(0.5) ? 1 : -1,
    speed: state.rng.range(14, 34) * (1.25 - species.size * 0.18),
    wobble: state.rng.range(0, Math.PI * 2),
    lane: y,
    mood: "cruise", // cruise | approach | nibble | hooked | flee
  };
}

export function stockSchool(state) {
  state.school = [];
  const count = 13;
  for (let i = 0; i < count; i++) {
    const species = rollSpecies(state);
    const y = SURFACE_Y + 46 + state.rng.next() * (H - SURFACE_Y - 120);
    state.school.push(makeFish(state, species, state.rng.range(360, 1220), y));
  }
}

export function startDay(state) {
  state.phase = "aim";
  state.overlay = null;
  state.hour = 6.6;
  state.caughtToday = 0;
  state.earnedToday = 0;
  state.log = [];
  state.spotsCaught = {};
  state.rareToday = 0;
  state.heavyToday = 0;
  state.bobber = null;
  state.target = null;
  state.fight = null;
  rollQuests(state);
  stockSchool(state);
  showMessage(state, `Day ${state.day} — the lanterns are lit. Cast when ready.`, 3);
}

export function beginCharge(state) {
  if (state.phase !== "aim" || state.overlay) return false;
  state.phase = "charging";
  state.power = 0.08;
  state.powerDir = 1;
  return true;
}

export function releaseCast(state, events) {
  if (state.phase !== "charging") return;
  const rod = gearTier(state, "rod");
  const speed = (400 + state.power * 480) * rod.cast;
  const tip = rodTip(state);
  state.bobber = {
    x: tip.x, y: tip.y,
    vx: Math.cos(state.aimAngle) * speed,
    vy: Math.sin(state.aimAngle) * speed,
    landed: false,
    restX: 0,
  };
  state.phase = "flying";
  state.casts++;
  events.push({ type: "cast", power: state.power });
}

export function rodTip(state) {
  // The rod bends back while charging and whips forward on the cast.
  const bend = state.phase === "charging" ? state.power * 0.34 : 0;
  const a = state.aimAngle - 0.34 - bend;
  const len = 150 + state.gear.rod * 14;
  return { x: ANGLER.x + 26 + Math.cos(a) * len, y: ANGLER.y - 118 + Math.sin(a) * len, angle: a };
}

function landBobber(state, events) {
  const b = state.bobber;
  b.landed = true;
  b.y = SURFACE_Y;
  b.restX = b.x;
  state.phase = "waiting";
  addRipple(state, b.x, 1);
  addSplash(state, b.x, SURFACE_Y, 10);
  events.push({ type: "plop", x: b.x });
  // A fish is chosen by spot, time and bait; better casts (further out,
  // into the deep lane) tilt the table toward bigger species.
  const depthBonus = Math.max(0, (b.x - 780) / 420);
  let species = rollSpecies(state);
  if (depthBonus > 0.4 && state.rng.chance(depthBonus * 0.55)) {
    const bigger = rollSpecies(state);
    if (bigger.rarity > species.rarity) species = bigger;
  }
  const fish = makeFish(state, species,
    Math.min(1230, b.x + state.rng.range(140, 300) * (state.rng.chance(0.5) ? 1 : -1)),
    SURFACE_Y + state.rng.range(90, 230));
  fish.mood = "approach";
  state.target = fish;
  const bait = gearTier(state, "bait");
  state.biteTimer = state.rng.range(2.6, 5.2) / bait.lure;
  state.nibbleTimer = state.rng.range(0.9, 1.6);
  showMessage(state, "The bobber settles… watch the water.", 2);
}

export function tryHook(state, events) {
  if (state.phase === "bite") {
    const species = state.target.species;
    state.phase = "fight";
    state.fight = {
      species,
      progress: 0.06,
      tension: 0.35,
      surge: 0,
      surgeTimer: state.rng.range(1.2, 2.2),
      telegraph: 0,
      overTimer: 0,
      fishX: state.bobber.x,
      fishY: SURFACE_Y + 70,
      jump: 0,
      reelHeld: false,
    };
    state.target.mood = "hooked";
    addSplash(state, state.bobber.x, SURFACE_Y, 22);
    state.shake = Math.min(6, 2 + species.fight * 2);
    events.push({ type: "hooked", species });
    showMessage(state, `Hooked! A ${species.name} — hold to reel, ease off on the surge!`, 2.6);
    return true;
  }
  if (state.phase === "waiting") {
    // Struck too early: the fish spooks and the cast is wasted.
    events.push({ type: "spooked" });
    showMessage(state, "Too soon! The fish spooks off the bait.", 2.2);
    endCast(state);
    return true;
  }
  return false;
}

export function endCast(state) {
  state.bobber = null;
  state.target = null;
  state.fight = null;
  if (state.phase !== "dayend") state.phase = "aim";
}

function landCatch(state, events) {
  const species = state.fight.species;
  const [lo, hi] = species.weight;
  const roll = Math.pow(state.rng.next(), 1.35); // big ones are rare
  const weight = Math.round((lo + (hi - lo) * roll) * 10) / 10;
  let price = Math.round(species.price * (0.55 + (weight / hi) * 0.9));
  if (species.id === "ghost") price *= 2; // catch-and-release bounty
  const entry = { species, weight, price, spot: state.spot, hour: state.hour };
  state.lastCatch = entry;
  state.log.unshift(entry);
  state.coins += price;
  state.earnedToday += price;
  state.caughtToday++;
  state.totalCaught++;
  state.bestWeight = Math.max(state.bestWeight, weight);
  if (species.rarity >= 2) state.rareToday++;
  if (weight > 5) state.heavyToday++;
  state.spotsCaught[state.spot] = true;
  const rec = state.almanac[species.id] || { count: 0, best: 0 };
  rec.count++;
  rec.best = Math.max(rec.best, weight);
  state.almanac[species.id] = rec;
  state.phase = "caught";
  state.hour = Math.min(22, state.hour + 0.55);
  addSplash(state, ANGLER.x + 120, SURFACE_Y, 30);
  events.push({ type: "caught", entry });
  checkQuests(state, events);
  saveGame(state);
}

export function dismissCatch(state) {
  if (state.phase !== "caught") return;
  state.lastCatch = null;
  endCast(state);
  stockSchool(state);
  if (state.hour >= 22) {
    state.phase = "dayend";
  }
}

export function buyGear(state, gearId, events) {
  const gear = GEAR.find((g) => g.id === gearId);
  const next = gear.tiers[state.gear[gearId] + 1];
  if (!next) { showToast(state, `${gear.name} is already the finest there is.`); return false; }
  if (state.coins < next.cost) {
    showToast(state, `Need ${next.cost} coins for the ${next.name} — you have ${state.coins}.`);
    events.push({ type: "deny" });
    return false;
  }
  state.coins -= next.cost;
  state.gear[gearId]++;
  showToast(state, `${next.name} equipped! ${next.note}`);
  events.push({ type: "buy", gearId });
  saveGame(state);
  return true;
}

export function travelToSpot(state, index, events) {
  if (index === state.spot) return true;
  const spot = SPOTS[index];
  if (!state.unlocked[index]) {
    if (state.coins >= spot.unlock) {
      state.coins -= spot.unlock;
      state.unlocked[index] = true;
      showToast(state, `${spot.name} unlocked for ${spot.unlock} coins!`);
      events.push({ type: "unlock", spot });
    } else {
      showToast(state, `${spot.name} needs ${spot.unlock} coins to reach (you have ${state.coins}).`);
      events.push({ type: "deny" });
      return false;
    }
  }
  state.spot = index;
  endCast(state);
  state.phase = "aim";
  stockSchool(state);
  showMessage(state, `${spot.name} — ${spot.blurb}`, 3);
  saveGame(state);
  return true;
}

export function addRipple(state, x, scale = 1) {
  state.ripples.push({ x, r: 4, max: 46 * scale, alpha: 0.55 });
}

export function addSplash(state, x, y, count) {
  for (let i = 0; i < count; i++) {
    state.splashes.push({
      x: x + state.rng.range(-14, 14), y,
      vx: state.rng.range(-70, 70), vy: state.rng.range(-190, -60),
      life: state.rng.range(0.35, 0.8),
    });
  }
}

// Advance the simulation. `input` = { reel: bool }.
export function update(state, dt, input, events) {
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.toastTimer > 0) state.toastTimer -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 14);
  state.ripples = state.ripples.filter((r) => (r.r += dt * 42) < r.max);
  for (const p of state.splashes) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt;
  }
  state.splashes = state.splashes.filter((p) => p.life > 0);

  // Ambient school cruises regardless of phase (behind overlays too).
  for (const fish of state.school) {
    fish.wobble += dt * 3;
    fish.x += fish.dir * fish.speed * dt;
    fish.y = fish.lane + Math.sin(fish.wobble) * 9;
    if (fish.x > 1250) fish.dir = -1;
    if (fish.x < 330) fish.dir = 1;
  }

  if (state.overlay || state.phase === "title" || state.phase === "dayend") return;

  // The day drifts by; a cast or a catch moves it faster.
  if (state.phase === "aim" || state.phase === "waiting") {
    state.hour = Math.min(22, state.hour + dt * 0.012);
  }

  switch (state.phase) {
    case "charging": {
      state.power += state.powerDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0.05) { state.power = 0.05; state.powerDir = 1; }
      break;
    }
    case "flying": {
      const b = state.bobber;
      b.vy += 1150 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y >= SURFACE_Y && b.vy > 0) {
        if (b.x < 360) {
          showMessage(state, "Too close to the dock — cast further out.", 2);
          endCast(state);
        } else {
          b.x = Math.min(b.x, 1210);
          landBobber(state, events);
        }
      }
      break;
    }
    case "waiting": {
      const b = state.bobber;
      const fish = state.target;
      // The interested fish circles in toward the bait.
      const tx = b.x + Math.sin(state.time * 1.7) * 26;
      const ty = SURFACE_Y + 52 + Math.sin(state.time * 2.3) * 10;
      fish.x += (tx - fish.x) * Math.min(1, dt * 0.9);
      fish.y += (ty - fish.y) * Math.min(1, dt * 0.9);
      fish.dir = tx >= fish.x ? 1 : -1;
      fish.wobble += dt * 5;
      state.nibbleTimer -= dt;
      if (state.nibbleTimer <= 0) {
        state.nibbleTimer = state.rng.range(0.8, 1.8);
        addRipple(state, b.x, 0.6);
        events.push({ type: "nibble" });
        showMessage(state, "Nibble… wait for the plunge.", 1.2);
      }
      state.biteTimer -= dt;
      if (state.biteTimer <= 0) {
        state.phase = "bite";
        state.biteTimer = 0.95; // the hook window
        addSplash(state, b.x, SURFACE_Y, 14);
        addRipple(state, b.x, 1.4);
        events.push({ type: "bite" });
        showMessage(state, "BITE! Strike now — SPACE or click!", 0.95);
      }
      break;
    }
    case "bite": {
      state.biteTimer -= dt;
      if (state.biteTimer <= 0) {
        showMessage(state, "It stole the bait and vanished. Cast again.", 2.2);
        events.push({ type: "missed" });
        endCast(state);
      }
      break;
    }
    case "fight": {
      updateFight(state, dt, input, events);
      break;
    }
    default:
      break;
  }
}

function updateFight(state, dt, input, events) {
  const fight = state.fight;
  const species = fight.species;
  const line = gearTier(state, "line");
  fight.reelHeld = !!input.reel;

  // Surge cycle: telegraph (fish flashes, line sings), then the run.
  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0 && fight.surge <= 0 && fight.telegraph <= 0) {
    fight.telegraph = 0.55;
    events.push({ type: "telegraph" });
  }
  if (fight.telegraph > 0) {
    fight.telegraph -= dt;
    if (fight.telegraph <= 0) {
      fight.surge = state.rng.range(0.7, 1.25);
      fight.surgeTimer = state.rng.range(1.6, 3.0) / (0.7 + species.fight * 0.35);
      addSplash(state, fight.fishX, SURFACE_Y, 12);
      events.push({ type: "surge" });
    }
  }
  const surging = fight.surge > 0;
  if (surging) fight.surge -= dt;

  if (input.reel) {
    const gain = (0.16 + state.gear.rod * 0.02) / (0.65 + species.fight * 0.5);
    fight.progress += gain * dt * (surging ? 0.35 : 1);
    const load = (surging ? 0.85 : 0.34) * species.fight / line.slack;
    fight.tension += load * dt;
    if (state.rng.chance(dt * 9)) events.push({ type: "reel" });
  } else {
    fight.tension -= 0.85 * dt;
    fight.progress -= dt * 0.028 * species.fight * (surging ? 2.2 : 1);
  }
  fight.tension = Math.max(0.04, Math.min(1.25, fight.tension));
  fight.progress = Math.max(0, Math.min(1, fight.progress));

  // Over-tension snaps the line after a short grace.
  if (fight.tension >= 1) {
    fight.overTimer += dt;
    state.shake = Math.max(state.shake, 3);
    if (fight.overTimer > 0.55) {
      events.push({ type: "snap", species });
      showMessage(state, `The line snaps! The ${species.name} is gone. Ease off on surges.`, 3);
      endCast(state);
      return;
    }
  } else {
    fight.overTimer = Math.max(0, fight.overTimer - dt * 2);
  }

  // Fish position: dragged from the cast point toward the dock, leaping.
  const startX = state.bobber ? state.bobber.x : 900;
  fight.fishX = startX + (ANGLER.x + 150 - startX) * fight.progress;
  fight.jump = Math.max(0, Math.sin(state.time * (2.2 + species.fight)) ) * (surging ? 1 : 0.45);
  fight.fishY = SURFACE_Y + 58 - fight.jump * 86;
  if (fight.jump > 0.92 && state.rng.chance(dt * 6)) {
    addSplash(state, fight.fishX, SURFACE_Y, 8);
  }

  if (fight.progress >= 1) landCatch(state, events);
}

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: state.coins,
      gear: state.gear,
      unlocked: state.unlocked,
      day: state.day,
      totalCaught: state.totalCaught,
      bestWeight: state.bestWeight,
      almanac: state.almanac,
    }));
  } catch { /* private mode: play on without a save */ }
}

export function loadGame(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const save = JSON.parse(raw);
    state.coins = save.coins ?? state.coins;
    state.gear = save.gear ?? state.gear;
    state.unlocked = save.unlocked ?? state.unlocked;
    state.day = save.day ?? state.day;
    state.totalCaught = save.totalCaught ?? 0;
    state.bestWeight = save.bestWeight ?? 0;
    state.almanac = save.almanac ?? {};
    return true;
  } catch {
    return false;
  }
}

export { speciesById };
