// Lantern Tide — all art is painted on canvas at runtime.
// Fish are drawn from their species data (body, belly, fin, pattern),
// so the almanac, the school and a hooked fish always match.

import { W, H, SURFACE_Y, ANGLER } from "./state.js";

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const [r1, g1, b1] = p(c1);
  const [r2, g2, b2] = p(c2);
  const m = (a, b) => Math.round(lerp(a, b, t)).toString(16).padStart(2, "0");
  return `#${m(r1, r2)}${m(g1, g2)}${m(b1, b2)}`;
}

// Sky palettes keyed by hour: [top, horizon, sun/moon colour]
const SKY_KEYS = [
  { hour: 6, top: "#5d7fb8", horizon: "#f7c98b", orb: "#ffd9a0" },
  { hour: 9, top: "#4f9fd8", horizon: "#cfeef2", orb: "#fff3b0" },
  { hour: 15, top: "#4a90c4", horizon: "#f2e3b3", orb: "#ffe9a3" },
  { hour: 18.5, top: "#7d5ba6", horizon: "#f2997a", orb: "#ffb26b" },
  { hour: 20.5, top: "#232c52", horizon: "#5d5a8a", orb: "#f4f1de" },
  { hour: 22, top: "#141b38", horizon: "#33395e", orb: "#f4f1de" },
];

export function skyAt(hour) {
  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (hour >= SKY_KEYS[i].hour && hour <= SKY_KEYS[i + 1].hour) {
      a = SKY_KEYS[i]; b = SKY_KEYS[i + 1];
      break;
    }
  }
  const t = b.hour === a.hour ? 0 : (hour - a.hour) / (b.hour - a.hour);
  return {
    top: mixColor(a.top, b.top, t),
    horizon: mixColor(a.horizon, b.horizon, t),
    orb: mixColor(a.orb, b.orb, t),
    night: Math.max(0, Math.min(1, (hour - 19) / 1.6)),
  };
}

export function drawBackdrop(ctx, state, spot) {
  const sky = skyAt(state.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y);

  // Stars fade in at night.
  if (sky.night > 0.05) {
    ctx.fillStyle = `rgba(255,250,230,${0.85 * sky.night})`;
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W;
      const y = (i * 97) % (SURFACE_Y - 90);
      const tw = 0.6 + 0.4 * Math.sin(state.time * 2 + i);
      ctx.globalAlpha = sky.night * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun arcs across the day; the moon takes the night watch.
  const dayT = Math.max(0, Math.min(1, (state.hour - 6) / 13.5));
  const orbX = lerp(180, 1120, dayT);
  const orbY = SURFACE_Y - 40 - Math.sin(dayT * Math.PI) * 210;
  if (state.hour < 19.8) {
    const glow = ctx.createRadialGradient(orbX, orbY, 8, orbX, orbY, 130);
    glow.addColorStop(0, "rgba(255,230,160,0.85)");
    glow.addColorStop(1, "rgba(255,230,160,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(orbX - 130, orbY - 130, 260, 260);
    ctx.fillStyle = sky.orb;
    ctx.beginPath(); ctx.arc(orbX, orbY, 34, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = "#f4f1de";
    ctx.beginPath(); ctx.arc(938, 92, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(954, 82, 26, 0, Math.PI * 2); ctx.fill();
  }

  // Layered hills and a far treeline.
  drawHills(ctx, SURFACE_Y, 120, mixColor("#5b7d6a", "#1d2b3a", sky.night), 0.9);
  drawHills(ctx, SURFACE_Y, 64, mixColor("#3f6350", "#16222e", sky.night), 2.1);
  ctx.fillStyle = mixColor("#2f4f3e", "#101c26", sky.night);
  for (let x = 330; x < W; x += 26) {
    const hgt = 26 + ((x * 37) % 30);
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 9, SURFACE_Y - hgt);
    ctx.lineTo(x + 18, SURFACE_Y);
    ctx.fill();
  }

  // Water: spot-tinted gradient, light rays, drifting sparkle.
  const water = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  water.addColorStop(0, mixColor(spot.water[0], "#0d1f33", sky.night * 0.55));
  water.addColorStop(1, mixColor(spot.water[1], "#060f1c", sky.night * 0.5));
  ctx.fillStyle = water;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  ctx.save();
  ctx.globalAlpha = 0.055 * (1 - sky.night * 0.7);
  ctx.fillStyle = "#fff7d6";
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(state.time * 0.4 + i) * 24;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 46, SURFACE_Y);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.fill();
  }
  ctx.restore();

  // Surface line with moving wavelets.
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + state.time * 2.2) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 300; x <= W; x += 22) {
      const y = SURFACE_Y + 18 + row * 26 + Math.sin(x * 0.03 + state.time * (1.4 + row * 0.3) + row * 2) * 3;
      if (x === 300) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Lakebed: sand, rocks, weed.
  ctx.fillStyle = mixColor("#8a7a52", "#23303a", sky.night * 0.7);
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 26 - Math.sin(x * 0.011) * 14);
  ctx.lineTo(W, H);
  ctx.fill();
  ctx.strokeStyle = mixColor("#3e7d5a", "#16302c", sky.night * 0.6);
  ctx.lineWidth = 4;
  for (let i = 0; i < 26; i++) {
    const x = 350 + i * 37 + ((i * 53) % 17);
    const sway = Math.sin(state.time * 1.3 + i * 1.7) * 7;
    ctx.beginPath();
    ctx.moveTo(x, H - 18);
    ctx.quadraticCurveTo(x + sway, H - 66, x + sway * 1.8, H - 96 - (i % 4) * 14);
    ctx.stroke();
  }
}

function drawHills(ctx, baseY, height, color, phase) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - height * (0.45 + 0.4 * Math.sin(x * 0.004 + phase) + 0.22 * Math.sin(x * 0.013 + phase * 2));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, baseY);
  ctx.fill();
}

export function drawDockAndLanterns(ctx, state) {
  const night = skyAt(state.hour).night;
  // Wooden dock the angler stands on.
  ctx.fillStyle = "#6d4c33";
  ctx.fillRect(0, SURFACE_Y - 6, 330, 14);
  ctx.fillStyle = "#7d5a3d";
  for (let x = 6; x < 330; x += 42) ctx.fillRect(x, SURFACE_Y - 6, 36, 5);
  ctx.fillStyle = "#54391f";
  for (const x of [40, 160, 300]) ctx.fillRect(x, SURFACE_Y + 6, 14, 120);
  // Crates, a bucket, coiled rope: the day's little camp.
  ctx.fillStyle = "#8a6844";
  ctx.fillRect(28, SURFACE_Y - 44, 40, 38);
  ctx.strokeStyle = "#654a2c";
  ctx.strokeRect(28, SURFACE_Y - 44, 40, 38);
  ctx.beginPath(); ctx.moveTo(28, SURFACE_Y - 44); ctx.lineTo(68, SURFACE_Y - 6); ctx.stroke();
  ctx.fillStyle = "#b5542d";
  ctx.beginPath();
  ctx.moveTo(84, SURFACE_Y - 34); ctx.lineTo(116, SURFACE_Y - 34);
  ctx.lineTo(110, SURFACE_Y - 6); ctx.lineTo(90, SURFACE_Y - 6);
  ctx.fill();
  ctx.strokeStyle = "#d9c9a3";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(140, SURFACE_Y - 10, 20, 6, 0, 0, Math.PI * 2); ctx.stroke();

  // Lantern posts along the dock and far shore — the game's namesake.
  const posts = [70, 318, 640, 920, 1180];
  for (const x of posts) {
    const onDock = x < 340;
    const topY = onDock ? SURFACE_Y - 128 : SURFACE_Y - 74;
    ctx.strokeStyle = "#3d2c1c";
    ctx.lineWidth = onDock ? 6 : 4;
    ctx.beginPath(); ctx.moveTo(x, onDock ? SURFACE_Y - 6 : SURFACE_Y); ctx.lineTo(x, topY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x + (onDock ? 26 : 16), topY + 4); ctx.stroke();
    const lx = x + (onDock ? 28 : 18);
    const ly = topY + 22;
    const flicker = 0.85 + 0.15 * Math.sin(state.time * 7 + x);
    const glowR = (onDock ? 66 : 44) * (0.35 + night) * flicker;
    if (glowR > 8) {
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, glowR);
      glow.addColorStop(0, `rgba(255,190,90,${0.5 * (0.3 + night)})`);
      glow.addColorStop(1, "rgba(255,190,90,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(lx - glowR, ly - glowR, glowR * 2, glowR * 2);
    }
    ctx.fillStyle = "#f7d08a";
    ctx.beginPath(); ctx.ellipse(lx, ly, onDock ? 13 : 9, onDock ? 16 : 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c96f2e";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(lx, ly, onDock ? 13 : 9, onDock ? 16 : 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lx - 8, ly - 12); ctx.lineTo(lx + 8, ly - 12); ctx.stroke();
  }

  // Reeds at the dock edge and far bank.
  ctx.strokeStyle = "#4a7d4f";
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const x = 336 + i * 9 + ((i * 29) % 7);
    const sway = Math.sin(state.time * 1.6 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y + 26);
    ctx.quadraticCurveTo(x + sway, SURFACE_Y - 30, x + sway * 1.6, SURFACE_Y - 62 - (i % 5) * 9);
    ctx.stroke();
  }
}

export function drawAngler(ctx, state, rodAngle) {
  const x = ANGLER.x;
  const ground = SURFACE_Y - 6;
  const lean = state.phase === "fight" ? -0.14 - (state.fight ? state.fight.tension * 0.12 : 0)
    : state.phase === "charging" ? 0.1 + state.power * 0.12 : 0.04;
  ctx.save();
  ctx.translate(x, ground);
  ctx.rotate(lean * 0.4);
  // Legs and boots.
  ctx.strokeStyle = "#37505e";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(-14, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(18, -4); ctx.stroke();
  ctx.fillStyle = "#2c2c34";
  ctx.fillRect(-26, -8, 20, 8);
  ctx.fillRect(10, -8, 22, 8);
  // Coat with a lantern-orange sash.
  ctx.fillStyle = "#2e6f6a";
  ctx.beginPath();
  ctx.moveTo(-17, -118); ctx.lineTo(19, -118); ctx.lineTo(14, -56); ctx.lineTo(-13, -56);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8833a";
  ctx.fillRect(-15, -84, 32, 9);
  // Head, straw hat, scarf.
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(2, -132, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d94f30";
  ctx.fillRect(-11, -120, 26, 8);
  ctx.fillStyle = "#e3c878";
  ctx.beginPath(); ctx.ellipse(2, -144, 30, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -150, 16, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b89a4e";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(2, -144, 30, 8, -0.06, 0, Math.PI * 2); ctx.stroke();
  // Arms reaching to the rod grip.
  const gripX = 26 + Math.cos(rodAngle) * 34;
  const gripY = -118 + Math.sin(rodAngle) * 34;
  ctx.strokeStyle = "#2e6f6a";
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(8, -108); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -100); ctx.lineTo(gripX - 12, gripY + 12); ctx.stroke();
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The rod itself, flexing with load.
  const tip = { x: x + 26 + Math.cos(rodAngle) * (150 + state.gear.rod * 14),
    y: ANGLER.y - 118 + Math.sin(rodAngle) * (150 + state.gear.rod * 14) };
  const grip = { x: x + 26, y: ANGLER.y - 118 };
  const load = state.phase === "fight" && state.fight ? state.fight.tension : 0;
  const mid = {
    x: (grip.x + tip.x) / 2 + load * 26,
    y: (grip.y + tip.y) / 2 + load * 30,
  };
  ctx.strokeStyle = ["#8a6844", "#6d8f5a", "#3d4a5c", "#b5542d"][state.gear.rod];
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(grip.x - 18, grip.y + 14);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = "#c9a227";
  ctx.beginPath(); ctx.arc(grip.x + 6, grip.y + 10, 7, 0, Math.PI * 2); ctx.fill();
  return tip;
}

export function drawFish(ctx, species, x, y, scale, dir, wobble = 0, opts = {}) {
  const len = 74 * species.size * scale;
  const hgt = len * (species.pattern === "ribbon" ? 0.2 : species.pattern === "moonspots" ? 0.52 : 0.36);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(wobble) * 0.06 + (opts.tilt || 0));
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = 26;
  }
  const tailSwing = Math.sin(wobble * 2.2) * len * 0.08;

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.66, -hgt * 0.62 + tailSwing);
  ctx.lineTo(-len * 0.6, tailSwing * 0.4);
  ctx.lineTo(-len * 0.66, hgt * 0.62 + tailSwing);
  ctx.closePath(); ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.22, -hgt * 0.4);
  ctx.closePath(); ctx.fill();

  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.62, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.58, len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -hgt * 0.1, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, hgt * 0.16, len * 0.28, hgt * 0.38);
  ctx.quadraticCurveTo(-len * 0.12, hgt * 0.56, -len * 0.48, 0);
  ctx.fill();

  // Species pattern.
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = (opts.alpha ?? 1) * 0.75;
  if (species.pattern === "stripes") {
    ctx.fillStyle = species.fin;
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.34 + i * len * 0.16, -hgt / 2, len * 0.07, hgt);
  } else if (species.pattern === "spots" || species.pattern === "moonspots") {
    ctx.fillStyle = species.pattern === "moonspots" ? "#ffd166" : "#e58aa5";
    for (let i = 0; i < 9; i++) {
      const px = -len * 0.36 + (i % 5) * len * 0.17;
      const py = -hgt * 0.24 + Math.floor(i / 5) * hgt * 0.34 + (i % 2) * 4;
      ctx.beginPath(); ctx.arc(px, py, len * 0.045, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === "patches") {
    ctx.fillStyle = "#e4572e";
    for (const [px, py, r] of [[-0.25, -0.12, 0.16], [0.05, 0.1, 0.2], [0.32, -0.14, 0.13]]) {
      ctx.beginPath(); ctx.ellipse(px * len, py * hgt * 2, r * len, r * hgt * 1.1, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === "plates") {
    ctx.strokeStyle = "rgba(40,44,34,0.65)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.32 + i * len * 0.14, 0, hgt * 0.42, -1.1, 1.1);
      ctx.stroke();
    }
  } else if (species.pattern === "crown") {
    ctx.fillStyle = "#ffd166";
    for (let i = 0; i < 4; i++) {
      const px = len * (0.14 + i * 0.1);
      ctx.beginPath();
      ctx.moveTo(px, -hgt * 0.4);
      ctx.lineTo(px + len * 0.045, -hgt * 0.78);
      ctx.lineTo(px + len * 0.09, -hgt * 0.38);
      ctx.fill();
    }
  } else if (species.pattern === "ghost") {
    ctx.fillStyle = "rgba(255,190,90,0.85)";
    ctx.beginPath(); ctx.arc(len * 0.02, 0, len * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(190,170,140,0.8)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.3 + i * len * 0.2, -hgt * 0.45);
      ctx.lineTo(-len * 0.3 + i * len * 0.2, hgt * 0.45);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Pectoral fin, gill, eye, mouth.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.12, hgt * 0.22, len * 0.13, hgt * 0.2, 0.7 + Math.sin(wobble * 2.2) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(20,30,40,0.35)";
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.34, -1.2, 1.2); ctx.stroke();
  ctx.fillStyle = "#14202b";
  ctx.beginPath(); ctx.arc(len * 0.4, -hgt * 0.12, Math.max(2.6, len * 0.038), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(len * 0.415, -hgt * 0.16, Math.max(1, len * 0.014), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(20,30,40,0.55)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (species.pattern === "longjaw") {
    ctx.moveTo(len * 0.3, hgt * 0.08); ctx.lineTo(len * 0.55, hgt * 0.02);
    ctx.moveTo(len * 0.32, hgt * 0.16); ctx.lineTo(len * 0.52, hgt * 0.2);
  } else {
    ctx.arc(len * 0.47, hgt * 0.06, len * 0.05, 0.4, 2.4);
  }
  ctx.stroke();
  if (species.pattern === "whiskers") {
    ctx.strokeStyle = "rgba(230,225,205,0.9)";
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, hgt * 0.1);
      ctx.quadraticCurveTo(len * 0.68, hgt * (0.1 + 0.22 * s), len * 0.6, hgt * (0.1 + 0.5 * s));
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawBobber(ctx, x, y, sunk = 0) {
  ctx.save();
  ctx.translate(x, y + sunk);
  ctx.fillStyle = "#f4f1de";
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d94f30";
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-2, -22, 4, 14);
  ctx.fillStyle = "#ffc857";
  ctx.beginPath(); ctx.arc(0, -24, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
