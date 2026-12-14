// Lantern Tide — data tables: fish species, fishing spots, gear, daily quests.
// Every name, colour and number here is original to this game.

export const RARITY = [
  { id: "common", label: "Common", color: "#b9c9c2", stars: 1 },
  { id: "uncommon", label: "Uncommon", color: "#7fd08a", stars: 2 },
  { id: "rare", label: "Rare", color: "#5fb7e8", stars: 3 },
  { id: "epic", label: "Epic", color: "#c792ea", stars: 4 },
  { id: "legend", label: "Legend", color: "#ffc857", stars: 5 },
];

// spots: 0 Reed Shallows, 1 Lantern Deep, 2 Moonfall Cove
// times: dawn / day / dusk / night — when the species feeds best.
export const SPECIES = [
  { id: "minnow", name: "Pale Minnow", rarity: 0, spots: [0, 1], times: ["dawn", "day"],
    weight: [0.1, 0.6], price: 6, fight: 0.35, size: 0.55,
    body: "#cfe3d8", belly: "#f4f1de", fin: "#8fb8a4", pattern: "plain",
    note: "Darts at anything that glitters." },
  { id: "perch", name: "Reed Perch", rarity: 0, spots: [0], times: ["day", "dusk"],
    weight: [0.4, 1.8], price: 14, fight: 0.55, size: 0.8,
    body: "#7fae5a", belly: "#e8e3b0", fin: "#d97b4f", pattern: "stripes",
    note: "Hides in the reed shadows, strikes sideways." },
  { id: "dace", name: "Amber Dace", rarity: 0, spots: [0, 2], times: ["dawn", "dusk"],
    weight: [0.3, 1.2], price: 12, fight: 0.5, size: 0.7,
    body: "#d9a441", belly: "#f7e3ae", fin: "#b96a2e", pattern: "plain",
    note: "Turns gold for one hour a day." },
  { id: "catfish", name: "Mudwhisker", rarity: 1, spots: [0, 1], times: ["dusk", "night"],
    weight: [1.5, 6.5], price: 34, fight: 0.9, size: 1.25,
    body: "#5d6e7a", belly: "#c9c2ae", fin: "#42525e", pattern: "whiskers",
    note: "Tastes the lakebed with its whiskers." },
  { id: "trout", name: "Glass Trout", rarity: 1, spots: [1, 2], times: ["dawn", "day"],
    weight: [0.8, 3.4], price: 42, fight: 1.0, size: 1.0,
    body: "#7fc4c9", belly: "#eef6ee", fin: "#e58aa5", pattern: "spots",
    note: "So clear you can watch it decide." },
  { id: "pike", name: "Sickle Pike", rarity: 2, spots: [0, 1], times: ["day", "dusk"],
    weight: [2.0, 8.0], price: 78, fight: 1.35, size: 1.45,
    body: "#4e7d4a", belly: "#d8e2b8", fin: "#35543a", pattern: "longjaw",
    note: "A green knife with a grudge." },
  { id: "koi", name: "Ember Koi", rarity: 2, spots: [1], times: ["dusk"],
    weight: [1.2, 5.0], price: 96, fight: 1.1, size: 1.15,
    body: "#f2ede2", belly: "#ffffff", fin: "#e4572e", pattern: "patches",
    note: "Said to carry a coal from the first lantern." },
  { id: "eel", name: "Ribbon Eel", rarity: 2, spots: [1, 2], times: ["night"],
    weight: [0.9, 4.2], price: 88, fight: 1.25, size: 1.3,
    body: "#3d5a80", belly: "#98c1d9", fin: "#293f5c", pattern: "ribbon",
    note: "Ties itself in knots to shake a hook." },
  { id: "sturgeon", name: "Old Lantern Sturgeon", rarity: 3, spots: [1], times: ["night", "dawn"],
    weight: [6, 22], price: 210, fight: 1.8, size: 1.9,
    body: "#6b705c", belly: "#d9d3b8", fin: "#4a4e3f", pattern: "plates",
    note: "Older than the dock. Older than the village." },
  { id: "moonfish", name: "Moonfall Opah", rarity: 3, spots: [2], times: ["night"],
    weight: [3, 12], price: 240, fight: 1.65, size: 1.6,
    body: "#8e7cc3", belly: "#e6def7", fin: "#ffd166", pattern: "moonspots",
    note: "Only surfaces when the moon touches the cove." },
  { id: "king", name: "Tide King Salmon", rarity: 4, spots: [2, 1], times: ["dawn", "dusk"],
    weight: [5, 18], price: 420, fight: 2.1, size: 1.85,
    body: "#c8553d", belly: "#f2d5c4", fin: "#7d2e1e", pattern: "crown",
    note: "The whole cove goes quiet when it runs." },
  { id: "ghost", name: "Paper Ghost Carp", rarity: 4, spots: [2], times: ["night"],
    weight: [2, 9], price: 500, fight: 1.9, size: 1.5,
    body: "#f4f1ea", belly: "#ffffff", fin: "#d8cfc0", pattern: "ghost",
    note: "A lantern that learned to swim. Catch and release pays double." },
];

export const SPOTS = [
  { id: "shallows", name: "Reed Shallows", unlock: 0,
    blurb: "Warm, bright, forgiving. Perch and dace all day.",
    sky: ["#f7c98b", "#f2e3b3"], water: ["#3e8e7e", "#1d5c50"], depth: 0.52 },
  { id: "deep", name: "Lantern Deep", unlock: 150,
    blurb: "The old channel under the lantern posts. Big, slow fish.",
    sky: ["#e88ca0", "#f7c98b"], water: ["#2a6f97", "#123a56"], depth: 0.62 },
  { id: "cove", name: "Moonfall Cove", unlock: 450,
    blurb: "Night water. Opah, ghost carp, and the Tide King at dawn.",
    sky: ["#2b3a67", "#7d6ba8"], water: ["#274156", "#0d1f33"], depth: 0.58 },
];

export const GEAR = [
  { id: "rod", name: "Rod", icon: "rod",
    tiers: [
      { name: "Bamboo Cane", cost: 0, cast: 1.0, note: "Grandfather's. It bends, mostly." },
      { name: "Willow Rod", cost: 120, cast: 1.08, note: "+8% cast speed, longer reach" },
      { name: "Carbon Lantern Rod", cost: 380, cast: 1.17, note: "+17% cast speed, reaches the deep lane" },
      { name: "Tide King Rod", cost: 900, cast: 1.27, note: "+27% cast speed, sings on the cast" },
    ] },
  { id: "line", name: "Line", icon: "line",
    tiers: [
      { name: "Twine", cost: 0, slack: 1.0, note: "Snaps if you bully it." },
      { name: "Braided Silk", cost: 100, slack: 1.25, note: "+25% tension headroom" },
      { name: "Moonthread", cost: 340, slack: 1.55, note: "+55% tension headroom" },
      { name: "Ghostthread", cost: 820, slack: 1.9, note: "+90% tension headroom" },
    ] },
  { id: "bait", name: "Bait", icon: "bait",
    tiers: [
      { name: "Bread Crumb", cost: 0, lure: 1.0, rare: 0, note: "The minnows approve." },
      { name: "Glow Worm", cost: 90, lure: 1.35, rare: 0.6, note: "Faster bites, better fish" },
      { name: "Ember Shrimp", cost: 300, lure: 1.7, rare: 1.4, note: "Rare fish come looking" },
      { name: "Paper Lantern Lure", cost: 750, lure: 2.1, rare: 2.6, note: "Legends mistake it for kin" },
    ] },
];

export const QUESTS = [
  { id: "five", text: "Land 5 fish today", goal: 5, metric: "caught", reward: 60 },
  { id: "earn", text: "Earn 300 coins today", goal: 300, metric: "earned", reward: 80 },
  { id: "rare", text: "Catch a Rare (★★★) or better", goal: 1, metric: "rare", reward: 120 },
  { id: "heavy", text: "Land a fish over 5 kg", goal: 1, metric: "heavy", reward: 100 },
  { id: "spots", text: "Catch in 2 different waters", goal: 2, metric: "spots", reward: 90 },
];

export const DAY_PHASES = [
  { id: "dawn", label: "Dawn", icon: "sunrise" },
  { id: "day", label: "Midday", icon: "sun" },
  { id: "dusk", label: "Dusk", icon: "sunset" },
  { id: "night", label: "Night", icon: "moon" },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
