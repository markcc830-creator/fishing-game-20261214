// Lantern Tide — entry point: canvas setup, keyboard/mouse input,
// the game loop, sound wiring, and deterministic screenshot staging
// (?shot=cover|cast|fight|shop&seed=7 renders a fixed scene).

import {
  createGame, update, startDay, beginCharge, releaseCast, tryHook,
  dismissCatch, buyGear, travelToSpot, loadGame, saveGame, W, H, SURFACE_Y,
} from "./state.js";
import { drawScene, buttons } from "./render.js";
import { ensureAudio, toggleMute, isMuted, sfx } from "./audio.js";
import { seedFromUrl } from "./rng.js";
import { speciesById } from "./data.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const state = createGame(seedFromUrl());
state.muted = false;
if (!shot) loadGame(state);

const input = { reel: false, held: false };
let lastTime = performance.now();

function announce(text) {
  if (status) status.textContent = text;
}

function handleEvents(events) {
  for (const event of events) {
    switch (event.type) {
      case "cast": sfx.cast(); break;
      case "plop": sfx.plop(); break;
      case "nibble": sfx.nibble(); break;
      case "bite": sfx.bite(); announce("Bite! Strike now."); break;
      case "hooked": sfx.splash(); announce(`Hooked a ${event.species.name}.`); break;
      case "reel": sfx.reel(); break;
      case "surge": sfx.splash(); break;
      case "snap": sfx.snap(); announce("The line snapped."); break;
      case "spooked": case "missed": sfx.plop(); break;
      case "caught":
        sfx.splash();
        sfx.fanfare(event.entry.species.rarity);
        sfx.coin();
        announce(`Caught a ${event.entry.species.name}, ${event.entry.weight} kilograms.`);
        break;
      case "quest": sfx.quest(); break;
      case "buy": case "unlock": sfx.coin(); break;
      case "deny": sfx.deny(); break;
      default: break;
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const events = [];
  if (!shot) update(state, dt, input, events);
  handleEvents(events);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}

// ---- actions ---------------------------------------------------------------

function pressAction() {
  ensureAudio();
  if (state.phase === "title") { startDay(state); sfx.click(); return; }
  if (state.phase === "caught") { dismissCatch(state); sfx.click(); return; }
  if (state.phase === "dayend") { nextDay(); return; }
  if (state.overlay) return;
  const events = [];
  if (state.phase === "aim") beginCharge(state);
  else if (state.phase === "waiting" || state.phase === "bite") tryHook(state, events);
  else if (state.phase === "fight") input.reel = true;
  handleEvents(events);
}

function releaseAction() {
  const events = [];
  if (state.phase === "charging") releaseCast(state, events);
  input.reel = false;
  handleEvents(events);
}

function nextDay() {
  state.day++;
  saveGame(state);
  startDay(state);
  sfx.click();
}

function activateButton(id) {
  ensureAudio();
  const events = [];
  if (id === "start") startDay(state);
  else if (id === "keep-fishing") dismissCatch(state);
  else if (id === "next-day") nextDay();
  else if (id === "shop") state.overlay = state.overlay === "shop" ? null : "shop";
  else if (id === "log") state.overlay = state.overlay === "log" ? null : "log";
  else if (id === "pause") state.overlay = state.overlay === "pause" ? null : "pause";
  else if (id === "resume" || id === "close-overlay") state.overlay = null;
  else if (id === "help") state.overlay = "help";
  else if (id === "restart-day") { state.overlay = null; startDay(state); }
  else if (id === "sound") { state.muted = toggleMute(); }
  else if (id.startsWith("buy-")) buyGear(state, id.slice(4), events);
  else if (id.startsWith("spot-")) travelToSpot(state, Number(id.slice(5)), events);
  else return false;
  sfx.click();
  handleEvents(events);
  return true;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener("pointermove", (event) => {
  const p = canvasPoint(event);
  if (state.phase === "aim" || state.phase === "charging") {
    const dx = p.x - 222;
    const dy = p.y - (SURFACE_Y - 118);
    const angle = Math.atan2(dy, Math.max(60, dx));
    state.aimAngle = Math.max(-1.25, Math.min(-0.28, angle));
  }
});

canvas.addEventListener("pointerdown", (event) => {
  const p = canvasPoint(event);
  const hit = buttons.find((b) => !b.disabled &&
    p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit && activateButton(hit.id)) return;
  if (state.overlay) return;
  input.held = true;
  pressAction();
});

window.addEventListener("pointerup", () => {
  if (input.held) {
    input.held = false;
    releaseAction();
  }
});

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === " " || key === "enter") {
    event.preventDefault();
    input.held = true;
    pressAction();
  } else if (key === "arrowleft") state.aimAngle = Math.max(-1.25, state.aimAngle - 0.06);
  else if (key === "arrowright") state.aimAngle = Math.min(-0.28, state.aimAngle + 0.06);
  else if (key === "1" || key === "2" || key === "3") {
    const events = [];
    travelToSpot(state, Number(key) - 1, events);
    handleEvents(events);
  } else if (key === "b") activateButton("shop");
  else if (key === "l") activateButton("log");
  else if (key === "m") activateButton("sound");
  else if (key === "p" || key === "escape") {
    state.overlay = state.overlay ? null : "pause";
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === " ") {
    input.held = false;
    releaseAction();
  }
});

// ---- screenshot staging ----------------------------------------------------
// Fixed, honest scenes built through the game's own state: the same code
// paths a player reaches, frozen for the camera.

function seedCatchLog(entries) {
  state.log = entries.map(([id, weight, price]) => ({
    species: speciesById(id), weight, price, spot: state.spot, hour: state.hour,
  }));
  for (const entry of state.log) {
    const rec = state.almanac[entry.species.id] || { count: 0, best: 0 };
    rec.count += 2;
    rec.best = Math.max(rec.best, entry.weight);
    state.almanac[entry.species.id] = rec;
  }
}

function stageShot(name) {
  state.time = 12.4;
  state.day = 3;
  state.coins = 486;
  state.unlocked = [true, true, true];
  state.gear = { rod: 2, line: 1, bait: 2 };
  state.totalCaught = 41;
  state.bestWeight = 9.6;

  if (name === "cover") {
    // Dusk at Lantern Deep, mid-fight with an Ember Koi leaping on the line,
    // the day's log and quests on show: the whole game in one frame.
    state.spot = 1;
    state.hour = 18.3;
    state.caughtToday = 7;
    state.earnedToday = 312;
    state.rareToday = 2;
    state.heavyToday = 1;
    state.spotsCaught = { 0: true, 1: true };
    seedCatchLog([
      ["pike", 5.4, 74], ["koi", 3.1, 88], ["trout", 2.2, 39], ["catfish", 4.8, 41],
    ]);
    state.phase = "fight";
    state.bobber = { x: 812, y: SURFACE_Y, vx: 0, vy: 0, landed: true, restX: 812 };
    state.fight = {
      species: speciesById("koi"), progress: 0.58, tension: 0.57,
      surge: 0, surgeTimer: 2, telegraph: 0, overTimer: 0,
      fishX: 618, fishY: SURFACE_Y - 46, jump: 1, reelHeld: true,
    };
    state.aimAngle = -0.72;
    state.message = "Hooked! An Ember Koi — hold to reel, ease off on the surge!";
    state.messageTimer = 2;
  } else if (name === "cast") {
    state.spot = 0;
    state.hour = 7.4;
    state.caughtToday = 2;
    state.earnedToday = 53;
    seedCatchLog([["perch", 1.4, 16], ["dace", 0.9, 13]]);
    state.phase = "charging";
    state.power = 0.56;
    state.aimAngle = -0.46;
    state.message = "";
    state.messageTimer = 0;
  } else if (name === "fight") {
    // Night at Moonfall Cove: a Moonfall Opah telegraphs its surge.
    state.spot = 2;
    state.hour = 20.6;
    state.caughtToday = 9;
    state.earnedToday = 468;
    state.rareToday = 3;
    state.heavyToday = 2;
    state.spotsCaught = { 0: true, 1: true, 2: true };
    seedCatchLog([
      ["moonfish", 7.8, 226], ["eel", 3.4, 84], ["trout", 2.9, 47], ["koi", 4.2, 104],
    ]);
    state.phase = "fight";
    state.bobber = { x: 918, y: SURFACE_Y, vx: 0, vy: 0, landed: true, restX: 918 };
    state.fight = {
      species: speciesById("moonfish"), progress: 0.34, tension: 0.78,
      surge: 0, surgeTimer: 2, telegraph: 0.4, overTimer: 0,
      fishX: 742, fishY: SURFACE_Y + 34, jump: 0.3, reelHeld: false,
    };
    state.message = "A Moonfall Opah! Watch the tension — it is about to run.";
    state.messageTimer = 2;
  } else if (name === "shop") {
    state.spot = 1;
    state.hour = 17.6;
    state.coins = 642;
    state.gear = { rod: 1, line: 1, bait: 1 };
    state.caughtToday = 8;
    state.earnedToday = 388;
    seedCatchLog([
      ["sturgeon", 9.6, 188], ["pike", 5.4, 74], ["koi", 3.1, 88], ["trout", 2.2, 39],
    ]);
    for (const id of ["minnow", "perch", "dace", "catfish", "eel"]) {
      state.almanac[id] = { count: 3, best: 2.4 };
    }
    state.phase = "aim";
    state.overlay = "shop";
  } else if (name === "title") {
    state.phase = "title";
    state.hour = 18.3;
    state.spot = 1;
  }
}

if (shot) stageShot(shot);
announce("Lantern Tide. Press start, aim with the mouse, hold space to charge a cast.");
requestAnimationFrame(frame);
void isMuted;
