// Lantern Tide — rendering: the lake scene, HUD, panels and overlays.
// Buttons drawn here are registered in `buttons` for main.js hit-testing,
// so what you see is exactly what you can click.

import { SPECIES, SPOTS, GEAR, RARITY } from "./data.js";
import { W, H, SURFACE_Y, ANGLER, phaseAt, questProgress, rodTip } from "./state.js";
import { drawBackdrop, drawDockAndLanterns, drawAngler, drawFish, drawBobber } from "./art.js";

export const buttons = [];

const INK = "#f4f1de";
const PANEL = "rgba(16,32,44,0.88)";
const PANEL_EDGE = "rgba(247,208,138,0.55)";
const GOLD = "#ffc857";

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, { size = 16, color = INK, align = "left", weight = 600, font = "system-ui, sans-serif" } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function button(ctx, id, x, y, w, h, label, { primary = false, disabled = false, size = 15 } = {}) {
  buttons.push({ id, x, y, w, h, disabled });
  ctx.fillStyle = disabled ? "rgba(90,100,110,0.5)" : primary ? "#e8833a" : "rgba(38,66,84,0.92)";
  ctx.strokeStyle = primary ? "#ffc857" : PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, {
    size, align: "center", weight: 700, color: disabled ? "#9fb2ba" : "#ffffff",
  });
}

function stars(ctx, rarity, x, y, size = 15, align = "left") {
  const r = RARITY[rarity];
  text(ctx, "★".repeat(r.stars) + "☆".repeat(5 - r.stars), x, y, { size, color: r.color, align, weight: 700 });
}

function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function drawScene(ctx, state) {
  buttons.length = 0;
  const spot = SPOTS[state.spot];
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackdrop(ctx, state, spot);

  // Ambient school under the surface.
  for (const fish of state.school) {
    drawFish(ctx, fish.species, fish.x, fish.y, 0.72, fish.dir, fish.wobble, { alpha: 0.82 });
  }
  // The fish that has taken an interest in the bait.
  if (state.target && (state.phase === "waiting" || state.phase === "bite")) {
    const f = state.target;
    drawFish(ctx, f.species, f.x, f.y, 0.95, f.dir, f.wobble,
      { glow: state.phase === "bite" ? "#ffc857" : undefined });
  }

  drawDockAndLanterns(ctx, state);

  // Ripples and splashes.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r.r / r.max)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, SURFACE_Y + 3, r.r, r.r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(230,248,255,0.9)";
  for (const p of state.splashes) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill();
  }

  const tip = drawAngler(ctx, state, rodTip(state).angle);
  drawLineAndBobber(ctx, state, tip);
  if (state.phase === "fight" && state.fight) drawHookedFish(ctx, state);
  if ((state.phase === "aim" || state.phase === "charging") && !state.overlay) drawAimGuide(ctx, state, tip);

  ctx.restore();

  drawHud(ctx, state);
  if (state.phase !== "title" && !state.overlay) {
    drawSpotTabs(ctx, state);
    drawDayLogPanel(ctx, state);
    drawHintBar(ctx, state);
  }
  if (state.phase === "charging") drawPowerMeter(ctx, state);
  if (state.phase === "fight" && state.fight) drawFightHud(ctx, state);
  if (state.phase === "bite") drawBiteMark(ctx, state);
  if (state.messageTimer > 0 && state.message) drawMessage(ctx, state);
  if (state.toastTimer > 0 && state.toast) drawToast(ctx, state);

  if (state.phase === "title") drawTitle(ctx, state);
  if (state.phase === "caught" && state.lastCatch) drawCatchCard(ctx, state);
  if (state.phase === "dayend") drawDayEnd(ctx, state);
  if (state.overlay === "shop") drawShop(ctx, state);
  if (state.overlay === "log") drawAlmanac(ctx, state);
  if (state.overlay === "pause") drawPause(ctx, state);
  if (state.overlay === "help") drawHelp(ctx, state);
}

function drawLineAndBobber(ctx, state, tip) {
  const b = state.bobber;
  ctx.strokeStyle = "rgba(244,241,222,0.85)";
  ctx.lineWidth = 1.6;
  if (!b) {
    // Idle line hangs from the tip with the bobber at rest.
    const hangX = tip.x + Math.sin(state.time * 1.4) * 6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 22, tip.y + 70, hangX, tip.y + 128);
    ctx.stroke();
    drawBobber(ctx, hangX, tip.y + 132);
    return;
  }
  const tension = state.phase === "fight" && state.fight ? state.fight.tension : 0;
  const sag = state.phase === "flying" ? 8 : 46 - tension * 40;
  ctx.strokeStyle = tension > 0.8 ? "#ff8a6b" : "rgba(244,241,222,0.9)";
  ctx.lineWidth = tension > 0.8 ? 2.4 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y - 8);
  ctx.stroke();
  if (state.phase === "fight" && state.fight) {
    // Line continues down to the hooked fish's mouth.
    const f = state.fight;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(f.fishX + 40, f.fishY);
    ctx.stroke();
  } else {
    const sunk = state.phase === "bite" ? 13 : state.phase === "waiting" ? Math.sin(state.time * 3.2) * 3 : 0;
    drawBobber(ctx, b.x, b.y, sunk);
  }
}

function drawHookedFish(ctx, state) {
  const f = state.fight;
  const leaping = f.fishY < SURFACE_Y;
  drawFish(ctx, f.species, f.fishX, f.fishY, 1.18, -1, state.time * 6, {
    tilt: leaping ? -0.5 : 0.12,
    glow: f.telegraph > 0 ? "#ff8a6b" : f.species.rarity >= 3 ? GOLD : undefined,
  });
  if (f.telegraph > 0) {
    text(ctx, "SURGE INCOMING — EASE OFF!", f.fishX, f.fishY - 74, {
      size: 19, align: "center", weight: 800, color: "#ffb26b",
    });
  } else if (f.surge > 0) {
    text(ctx, "IT RUNS!", f.fishX, f.fishY - 74, { size: 19, align: "center", weight: 800, color: "#ff8a6b" });
  }
}

function drawAimGuide(ctx, state, tip) {
  // Dotted preview of the cast arc at the current angle and power.
  const power = state.phase === "charging" ? state.power : 0.45;
  const rodCast = [1, 1.08, 1.17, 1.27][state.gear.rod];
  const speed = (400 + power * 480) * rodCast;
  let x = tip.x;
  let y = tip.y;
  let vx = Math.cos(state.aimAngle) * speed;
  let vy = Math.sin(state.aimAngle) * speed;
  for (let i = 0; i < 42; i++) {
    const dt = 0.055;
    vy += 1150 * dt;
    x += vx * dt;
    y += vy * dt;
    if (y > SURFACE_Y) break;
    if (i % 2 === 0) {
      ctx.fillStyle = "#ffc857";
      ctx.strokeStyle = "rgba(90,50,0,0.85)";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  if (y >= SURFACE_Y && x > 360) {
    ctx.strokeStyle = "rgba(255,200,87,0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(Math.min(x, 1210), SURFACE_Y + 3, 30, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    const lane = x > 900 ? "DEEP LANE — bigger fish" : x > 640 ? "mid-water" : "the shallows";
    text(ctx, lane, Math.min(x, 880), SURFACE_Y - 26, { size: 14, align: "center", color: GOLD, weight: 700 });
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = "rgba(10,24,36,0.82)";
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = "rgba(247,208,138,0.5)";
  ctx.fillRect(0, 56, W, 2);
  text(ctx, "◆ LANTERN TIDE", 18, 29, { size: 21, weight: 800, color: GOLD, font: "Georgia, serif" });
  const phase = phaseAt(state.hour);
  const phaseIcon = { dawn: "◐", day: "○", dusk: "◑", night: "☾" }[phase.id];
  text(ctx, `Day ${state.day}   ${phaseIcon} ${phase.label} ${clockLabel(state.hour)}`, 252, 29, { size: 16 });
  // Coin purse.
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(520, 28, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, "¢", 520, 29, { size: 14, align: "center", weight: 800, color: "#6d4c00" });
  text(ctx, `${state.coins}`, 540, 29, { size: 19, weight: 800 });
  text(ctx, `${state.caughtToday} fish caught`, 640, 29, { size: 16 });
  text(ctx, `earned today ${state.earnedToday}¢`, 790, 29, { size: 16, color: "#bfe3c8" });
  button(ctx, "shop", 972, 10, 86, 36, "Shop (B)");
  button(ctx, "log", 1066, 10, 104, 36, "Almanac (L)");
  button(ctx, "pause", 1178, 10, 40, 36, "❚❚");
  button(ctx, "sound", 1226, 10, 40, 36, state.muted ? "♪̸" : "♪");
}

function drawSpotTabs(ctx, state) {
  SPOTS.forEach((spot, i) => {
    const x = 356 + i * 196;
    const active = state.spot === i;
    const locked = !state.unlocked[i];
    buttons.push({ id: `spot-${i}`, x, y: 68, w: 186, h: 38, disabled: false });
    ctx.fillStyle = active ? "rgba(232,131,58,0.94)" : "rgba(16,32,44,0.85)";
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, 68, 186, 38, 10); ctx.fill(); ctx.stroke();
    text(ctx, locked ? `${spot.name} · ${spot.unlock}¢` : `${i + 1} · ${spot.name}`,
      x + 93, 88, { size: 14.5, align: "center", weight: 700, color: "#ffffff" });
  });
}

function drawDayLogPanel(ctx, state) {
  const x = 1006;
  const y = 118;
  const w = 258;
  panel(ctx, x, y, w, 252);
  text(ctx, "Today's log", x + 16, y + 24, { size: 16, weight: 800, color: GOLD });
  text(ctx, `${state.earnedToday}¢`, x + w - 16, y + 24, { size: 16, align: "right", weight: 800, color: "#bfe3c8" });
  if (state.log.length === 0) {
    text(ctx, "Nothing yet — the first", x + 16, y + 58, { size: 14, color: "#c9d6ce" });
    text(ctx, "cast is the hardest.", x + 16, y + 80, { size: 14, color: "#c9d6ce" });
  }
  state.log.slice(0, 4).forEach((entry, i) => {
    const rowY = y + 56 + i * 34;
    drawFish(ctx, entry.species, x + 34, rowY, 0.34, 1, i * 2);
    text(ctx, entry.species.name, x + 66, rowY - 7, { size: 13.5, weight: 700 });
    text(ctx, `${entry.weight.toFixed(1)} kg · ${entry.price}¢`, x + 66, rowY + 10, { size: 12.5, color: "#c9d6ce" });
    stars(ctx, entry.species.rarity, x + w - 14, rowY - 7, 11, "right");
  });
  const questY = y + 196;
  ctx.strokeStyle = "rgba(247,208,138,0.35)";
  ctx.beginPath(); ctx.moveTo(x + 14, questY - 14); ctx.lineTo(x + w - 14, questY - 14); ctx.stroke();
  state.quests.forEach((quest, i) => {
    const done = state.questDone[quest.id];
    const prog = Math.min(questProgress(state, quest), quest.goal);
    text(ctx, `${done ? "✓" : "◎"} ${quest.text}`, x + 16, questY + i * 19, {
      size: 12.5, color: done ? "#8fd08a" : INK, weight: 600,
    });
    text(ctx, `${prog}/${quest.goal}`, x + w - 14, questY + i * 19, { size: 12.5, align: "right", color: GOLD });
  });
}

function drawHintBar(ctx, state) {
  const hints = {
    aim: "Move mouse to aim · hold SPACE / mouse to charge · release to cast",
    charging: "Release to cast — the deep lane holds bigger fish!",
    flying: "…",
    waiting: "Wait for the plunge… striking early spooks the fish",
    bite: "STRIKE! SPACE or click!",
    fight: "Hold SPACE / mouse to reel · release when it surges · red tension snaps the line",
    caught: "SPACE / click to keep fishing",
  };
  const hint = hints[state.phase];
  if (!hint) return;
  ctx.font = "600 14.5px system-ui, sans-serif";
  const w = ctx.measureText(hint).width;
  panel(ctx, 18, H - 52, w + 34, 38, 10);
  text(ctx, hint, 34, H - 32, { size: 14.5, weight: 600 });
}

function drawPowerMeter(ctx, state) {
  const x = 440;
  const y = H - 108;
  const w = 400;
  panel(ctx, x - 16, y - 34, w + 32, 78, 12);
  text(ctx, "CAST POWER", x, y - 16, { size: 14, weight: 800, color: GOLD });
  text(ctx, state.power > 0.82 ? "DEEP LANE!" : state.power > 0.5 ? "mid-water" : "short cast",
    x + w, y - 16, { size: 14, align: "right", weight: 700 });
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x, y, w, 22, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#7fd08a");
  grad.addColorStop(0.65, "#ffc857");
  grad.addColorStop(1, "#e4572e");
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, w * state.power, 22, 8); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.strokeRect(x + w * 0.82, y - 3, 2, 28);
}

function drawFightHud(ctx, state) {
  const f = state.fight;
  const x = 340;
  const y = H - 116;
  const w = 600;
  panel(ctx, x - 18, y - 44, w + 36, 104, 12);
  text(ctx, `On the line: ${f.species.name}`, x, y - 24, { size: 17, weight: 800, color: GOLD });
  stars(ctx, f.species.rarity, x + 250, y - 24, 15);
  text(ctx, f.surge > 0 ? "IT RUNS — RELEASE!" : f.telegraph > 0 ? "surge coming…" :
    f.reelHeld ? "reeling…" : "hold to reel", x + w, y - 24,
    { size: 15, align: "right", weight: 800, color: f.surge > 0 ? "#ff8a6b" : INK });
  // Tension bar with the safe zone and the snap line.
  text(ctx, "TENSION", x, y + 2, { size: 12, weight: 800, color: "#c9d6ce" });
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x + 86, y - 8, w - 86, 20, 7); ctx.fill();
  const tGrad = ctx.createLinearGradient(x + 86, 0, x + w, 0);
  tGrad.addColorStop(0, "#7fd08a");
  tGrad.addColorStop(0.62, "#ffc857");
  tGrad.addColorStop(0.82, "#e4572e");
  tGrad.addColorStop(1, "#ff3b30");
  ctx.fillStyle = tGrad;
  ctx.beginPath();
  ctx.roundRect(x + 86, y - 8, (w - 86) * Math.min(1, f.tension / 1.15), 20, 7);
  ctx.fill();
  const snapX = x + 86 + (w - 86) * (1 / 1.15);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(snapX, y - 12); ctx.lineTo(snapX, y + 16); ctx.stroke();
  text(ctx, "SNAP", snapX, y + 26, { size: 11, align: "center", weight: 800, color: "#ff8a6b" });
  // Reel progress toward the dock.
  text(ctx, "TO DOCK", x, y + 40, { size: 12, weight: 800, color: "#c9d6ce" });
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x + 86, y + 30, w - 86, 16, 7); ctx.fill();
  ctx.fillStyle = "#5fb7e8";
  ctx.beginPath(); ctx.roundRect(x + 86, y + 30, (w - 86) * f.progress, 16, 7); ctx.fill();
  text(ctx, `${Math.round(f.progress * 100)}%`, x + w, y + 40, { size: 13, align: "right", weight: 800 });
}

function drawBiteMark(ctx, state) {
  const b = state.bobber;
  if (!b) return;
  const bounce = Math.abs(Math.sin(state.time * 10)) * 12;
  ctx.fillStyle = "#e4572e";
  ctx.beginPath(); ctx.arc(b.x, SURFACE_Y - 66 - bounce, 24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, "!", b.x, SURFACE_Y - 65 - bounce, { size: 34, align: "center", weight: 900, color: "#ffffff" });
}

function drawMessage(ctx, state) {
  const alpha = Math.min(1, state.messageTimer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "700 21px system-ui, sans-serif";
  const w = ctx.measureText(state.message).width + 48;
  panel(ctx, W / 2 - w / 2, 118, w, 46, 12);
  text(ctx, state.message, W / 2, 142, { size: 21, align: "center", weight: 700 });
  ctx.restore();
}

function drawToast(ctx, state) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.toastTimer);
  ctx.font = "700 17px system-ui, sans-serif";
  const w = ctx.measureText(state.toast).width + 44;
  ctx.fillStyle = "rgba(38,84,52,0.94)";
  ctx.strokeStyle = "#8fd08a";
  ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 172, w, 42, 11); ctx.fill(); ctx.stroke();
  text(ctx, state.toast, W / 2, 194, { size: 17, align: "center", weight: 700, color: "#eaffea" });
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = "rgba(8,20,32,0.45)";
  ctx.fillRect(0, 0, W, H);
  const x = 330;
  const y = 92;
  const w = 620;
  panel(ctx, x, y, w, 500, 20);
  text(ctx, "◆ ◆ ◆", W / 2, y + 58, { size: 30, align: "center", color: GOLD });
  text(ctx, "LANTERN TIDE", W / 2, y + 118, {
    size: 58, align: "center", weight: 800, color: GOLD, font: "Georgia, serif",
  });
  text(ctx, "Fish the lantern-lit lake from dawn to moonrise.", W / 2, y + 158, { size: 18, align: "center", color: "#d8e6dc" });
  // A parade of the lake's residents.
  SPECIES.slice(3, 8).forEach((species, i) => {
    drawFish(ctx, species, x + 105 + i * 104, y + 218 + (i % 2) * 16, 0.72, 1, state.time * 3 + i * 2);
  });
  const lines = [
    "◎  Aim with the mouse, hold to charge, release to cast —",
    "      the deep lane holds the big ones.",
    "!  Wait for the bobber to plunge, then strike.",
    "~  Reel against the tension bar; ease off when it surges.",
    "¢  Sell your catch, upgrade rod, line and bait, unlock",
    "      Lantern Deep and Moonfall Cove, fill the almanac.",
  ];
  lines.forEach((line, i) => text(ctx, line, x + 92, y + 282 + i * 27, { size: 16.5 }));
  button(ctx, "start", W / 2 - 130, y + 462 - 34, 260, 52,
    state.totalCaught > 0 ? `▶  Continue — Day ${state.day}` : "▶  Start fishing", { primary: true, size: 19 });
}

function drawCatchCard(ctx, state) {
  const entry = state.lastCatch;
  const species = entry.species;
  ctx.fillStyle = "rgba(8,20,32,0.42)";
  ctx.fillRect(0, 0, W, H);
  const x = 390;
  const y = 128;
  const w = 500;
  panel(ctx, x, y, w, 430, 18);
  text(ctx, species.rarity >= 4 ? "★ LEGEND LANDED! ★" : "Caught!", W / 2, y + 42,
    { size: 26, align: "center", weight: 800, color: GOLD, font: "Georgia, serif" });
  drawFish(ctx, species, W / 2, y + 142, 2.1, 1, state.time * 4, {
    glow: species.rarity >= 2 ? RARITY[species.rarity].color : undefined,
  });
  text(ctx, species.name, W / 2, y + 224, { size: 30, align: "center", weight: 800, font: "Georgia, serif" });
  stars(ctx, species.rarity, W / 2, y + 256, 20, "center");
  text(ctx, `${RARITY[species.rarity].label} · ${entry.weight.toFixed(1)} kg · sells for ${entry.price}¢`,
    W / 2, y + 288, { size: 17, align: "center", color: "#bfe3c8", weight: 700 });
  text(ctx, `“${species.note}”`, W / 2, y + 320, { size: 15, align: "center", color: "#c9d6ce" });
  const rec = state.almanac[species.id];
  text(ctx, `Almanac: ${rec.count} caught · best ${rec.best.toFixed(1)} kg · today: ${state.caughtToday} fish, ${state.earnedToday}¢`,
    W / 2, y + 350, { size: 14, align: "center", color: "#9fb2ba" });
  button(ctx, "keep-fishing", W / 2 - 120, y + 374, 240, 44, "Keep fishing  →", { primary: true, size: 17 });
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = "rgba(8,20,32,0.55)";
  ctx.fillRect(0, 0, W, H);
  const x = 365;
  const y = 104;
  const w = 550;
  panel(ctx, x, y, w, 492, 18);
  text(ctx, `Day ${state.day} — the lanterns dim`, W / 2, y + 48,
    { size: 29, align: "center", weight: 800, color: GOLD, font: "Georgia, serif" });
  const best = state.log.reduce((a, e) => (!a || e.weight > a.weight ? e : a), null);
  const rows = [
    ["Fish landed", `${state.caughtToday}`],
    ["Earned today", `${state.earnedToday}¢`],
    ["Coin purse", `${state.coins}¢`],
    ["Best catch", best ? `${best.species.name} · ${best.weight.toFixed(1)} kg` : "—"],
    ["Almanac", `${Object.keys(state.almanac).length} / ${SPECIES.length} species`],
    ["Lifetime", `${state.totalCaught} fish · best ${state.bestWeight.toFixed(1)} kg`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 70, y + 112 + i * 40, { size: 17, color: "#c9d6ce" });
    text(ctx, value, x + w - 70, y + 112 + i * 40, { size: 17, align: "right", weight: 800 });
  });
  if (best) drawFish(ctx, best.species, W / 2, y + 392, 1.15, 1, state.time * 3);
  button(ctx, "next-day", W / 2 - 130, y + 428, 260, 48, `▶  Start Day ${state.day + 1}`, { primary: true, size: 18 });
}

function drawShop(ctx, state) {
  ctx.fillStyle = "rgba(8,20,32,0.5)";
  ctx.fillRect(0, 0, W, H);
  const x = 170;
  const y = 84;
  const w = 940;
  panel(ctx, x, y, w, 552, 18);
  text(ctx, "Tackle shop", x + 34, y + 42, { size: 30, weight: 800, color: GOLD, font: "Georgia, serif" });
  text(ctx, `Purse: ${state.coins}¢ · earned today ${state.earnedToday}¢`, x + w - 34, y + 42,
    { size: 17, align: "right", weight: 700, color: "#bfe3c8" });
  GEAR.forEach((gear, gi) => {
    const rowY = y + 96 + gi * 118;
    const tier = state.gear[gear.id];
    text(ctx, { rod: "╱", line: "∿", bait: "●" }[gear.icon], x + 44, rowY + 34,
      { size: 34, align: "center", color: GOLD, weight: 800 });
    text(ctx, gear.name, x + 84, rowY + 14, { size: 19, weight: 800 });
    // Tier pips.
    gear.tiers.forEach((t, ti) => {
      ctx.fillStyle = ti <= tier ? GOLD : "rgba(255,255,255,0.2)";
      ctx.beginPath(); ctx.arc(x + 92 + ti * 22, rowY + 42, 7, 0, Math.PI * 2); ctx.fill();
    });
    text(ctx, `Now: ${gear.tiers[tier].name}`, x + 84, rowY + 70, { size: 15, color: "#d8e6dc" });
    const next = gear.tiers[tier + 1];
    if (next) {
      text(ctx, `Next: ${next.name}`, x + 380, rowY + 22, { size: 17, weight: 800 });
      text(ctx, next.note, x + 380, rowY + 50, { size: 14.5, color: "#bfe3c8" });
      button(ctx, `buy-${gear.id}`, x + w - 224, rowY + 12, 190, 52,
        `Buy · ${next.cost}¢`, { primary: state.coins >= next.cost, disabled: state.coins < next.cost, size: 17 });
    } else {
      text(ctx, "Finest tier owned ✓", x + 380, rowY + 34, { size: 16, color: "#8fd08a", weight: 700 });
    }
    if (gi < 2) {
      ctx.strokeStyle = "rgba(247,208,138,0.25)";
      ctx.beginPath(); ctx.moveTo(x + 34, rowY + 98); ctx.lineTo(x + w - 34, rowY + 98); ctx.stroke();
    }
  });
  // Waters for hire, and the almanac at a glance.
  const footY = y + 462;
  text(ctx, "Waters:", x + 34, footY, { size: 16, weight: 800, color: GOLD });
  SPOTS.forEach((spot, i) => {
    const label = state.unlocked[i] ? `✓ ${spot.name}` : `${spot.name} — ${spot.unlock}¢ to unlock`;
    text(ctx, label, x + 120 + i * 252, footY, {
      size: 15, weight: 700, color: state.unlocked[i] ? "#8fd08a" : INK,
    });
  });
  text(ctx, `Almanac ${Object.keys(state.almanac).length}/${SPECIES.length} species · lifetime ${state.totalCaught} fish · best ${state.bestWeight.toFixed(1)} kg`,
    x + 34, footY + 34, { size: 15, color: "#c9d6ce" });
  button(ctx, "close-overlay", x + w - 184, footY + 12, 150, 44, "Back to lake", { primary: true });
}

function drawAlmanac(ctx, state) {
  ctx.fillStyle = "rgba(8,20,32,0.5)";
  ctx.fillRect(0, 0, W, H);
  const x = 130;
  const y = 76;
  const w = 1020;
  panel(ctx, x, y, w, 568, 18);
  text(ctx, "Fish almanac", x + 34, y + 42, { size: 30, weight: 800, color: GOLD, font: "Georgia, serif" });
  text(ctx, `${Object.keys(state.almanac).length} / ${SPECIES.length} species · today ${state.caughtToday} fish · ${state.earnedToday}¢`,
    x + w - 34, y + 42, { size: 16, align: "right", weight: 700, color: "#bfe3c8" });
  SPECIES.forEach((species, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = x + 34 + col * 242;
    const cy = y + 84 + row * 140;
    const rec = state.almanac[species.id];
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.strokeStyle = rec ? RARITY[species.rarity].color : "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(cx, cy, 228, 126, 12); ctx.fill(); ctx.stroke();
    if (rec) {
      drawFish(ctx, species, cx + 114, cy + 42, 0.85, 1, i * 1.7);
      text(ctx, species.name, cx + 114, cy + 82, { size: 15, align: "center", weight: 800 });
      stars(ctx, species.rarity, cx + 114, cy + 102, 12, "center");
      text(ctx, `×${rec.count} · best ${rec.best.toFixed(1)} kg`, cx + 114, cy + 118,
        { size: 12.5, align: "center", color: "#c9d6ce" });
    } else {
      drawFish(ctx, species, cx + 114, cy + 42, 0.85, 1, i * 1.7, { alpha: 0.16 });
      text(ctx, "???", cx + 114, cy + 82, { size: 16, align: "center", weight: 800, color: "#8fa5ad" });
      const spotNames = species.spots.map((s) => SPOTS[s].name.split(" ")[0]).join("/");
      text(ctx, `${spotNames} · ${species.times.join("/")}`, cx + 114, cy + 106,
        { size: 12.5, align: "center", color: "#8fa5ad" });
    }
  });
  button(ctx, "close-overlay", x + w - 184, y + 512, 150, 42, "Back to lake", { primary: true });
}

function drawPause(ctx, state) {
  ctx.fillStyle = "rgba(8,20,32,0.55)";
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 190, 400, 320, 18);
  text(ctx, "Paused", W / 2, 248, { size: 32, align: "center", weight: 800, color: GOLD, font: "Georgia, serif" });
  text(ctx, `Day ${state.day} · ${state.caughtToday} fish · ${state.coins}¢`, W / 2, 292,
    { size: 16, align: "center", color: "#c9d6ce" });
  button(ctx, "resume", W / 2 - 120, 326, 240, 48, "▶  Resume", { primary: true, size: 17 });
  button(ctx, "help", W / 2 - 120, 386, 240, 44, "How to play");
  button(ctx, "restart-day", W / 2 - 120, 440, 240, 44, "Restart day");
}

function drawHelp(ctx, state) {
  ctx.fillStyle = "rgba(8,20,32,0.55)";
  ctx.fillRect(0, 0, W, H);
  const x = 300;
  const y = 110;
  panel(ctx, x, y, 680, 500, 18);
  text(ctx, "How to fish Lantern Tide", W / 2, y + 48,
    { size: 28, align: "center", weight: 800, color: GOLD, font: "Georgia, serif" });
  const lines = [
    ["Aim", "Mouse (or ← →) sets the cast angle."],
    ["Cast", "Hold SPACE / mouse to charge power, release to cast."],
    ["", "Further casts land in the deep lane: bigger, rarer fish."],
    ["Bite", "Nibbles tease; when the bobber plunges and ! shows,"],
    ["", "strike at once with SPACE / click. Early = spooked."],
    ["Fight", "Hold to reel. Tension climbs; in the red it snaps."],
    ["", "A flashing fish is about to surge — release and let it run."],
    ["Day", "Dawn → night. Species feed at their own hours;"],
    ["", "quests pay bonus coins. Night ends the day."],
    ["Gear", "Shop (B) upgrades rod / line / bait. Waters (1·2·3)"],
    ["", "unlock for coins. Almanac (L) tracks every species."],
  ];
  lines.forEach(([head, body], i) => {
    if (head) text(ctx, head, x + 56, y + 104 + i * 30, { size: 16, weight: 800, color: GOLD });
    text(ctx, body, x + 140, y + 104 + i * 30, { size: 16 });
  });
  button(ctx, "close-overlay", W / 2 - 110, y + 438, 220, 44, "Back", { primary: true });
  void state;
}
