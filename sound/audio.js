import tubeBytes from "./tube.ogg";
import blastBytes from "./detonation.ogg";
const ordnance = {};
import squadBytes from "./squad.ogg";
import lines from "./squad.json";
let squad, speaker;
import abbeyBytes from "./abbey.ogg";
import abbeyCues from "./abbey.json";
let abbey;
import patrolBytes from "./patrol.ogg";
import patrolCues from "./patrol.json";
let patrolBank, performanceCue;
function stopTune() {
  if (!performanceCue) return;
  const { gain, src } = performanceCue;
  gain.gain.setTargetAtTime(0, ctx.currentTime, 0.009);
  src.stop(ctx.currentTime + 0.045);
  performanceCue = null;
}
import { building, hamlets } from "../village.js";
import streetBytes from "./village.ogg";
import streetCues from "./village.json";
let townBank,
  nextChime = 0,
  visited = new Set(),
  lastHouse = -1;
import dreadBytes from "./dread.ogg";
import dreadCues from "./dread.json";
let library,
  mini = 1,
  silence = 0,
  nextSilence = 0;
import combatBytes from "./combat.ogg";
import combatCues from "./combat.json";
const pitchFactor = (p) =>
  p?.tiny ? 1 + (1 - (p.hp !== undefined ? sizeOf(p) : p.tiny)) * 1.4 : 1;
import { sizeOf } from "../sim.js";
let combat;
import creatures from "./creatures.ogg";
import wildlifeBytes from "./wildlife.ogg";
import animalCues from "./wildlife.json";
let calls,
  wildlife,
  lastBark = 0;

import bytes from "./bank.ogg";
import cues from "./cues.json";

const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pick = (key) => key + Math.floor(Math.random() * 4);
const playlist = [
  ["The Glass Corridor", "the_glass_corridor.mp3", 1],
  ["La règle du silence", "la_regle_du_silence.mp3", 0.91],
];
let current = -1,
  next = 0,
  freshMission = true;
try {
  next = localStorage.getItem("nextTrack") === "1" ? 1 : 0;
} catch {}
const music = new Audio();
function selectTrack() {
  current = next;
  next = 1 - current;
  freshMission = false;
  try {
    localStorage.setItem("nextTrack", next);
  } catch {}
  music.volume = 0;
  music.src = playlist[current][1];
  $("track").textContent = playlist[current][0];
}
music.onended = () => {
  if (playing && !hidden) {
    selectTrack();
    fadeMusic();
  } else freshMission = true;
};
$("track").textContent = playlist[next][0];
music.preload = "auto";
music.loop = false;
music.volume = 0;
const levels = { music: 55, weather: 68, fx: 86, voice: 87 };
const buses = {};
const loops = {};
let ctx,
  bank,
  master,
  echo,
  playing = false,
  hidden = false,
  mission,
  listener,
  sight,
  angle = 0;
let below = 0;
let indoors = false,
  nextThunder = 0,
  nextCall = 0,
  nextPulse = 0,
  duckUntil = 0,
  danger = false;
let strideScale = 1,
  stride = 0,
  foot = 1,
  fade;
const inside = (p) =>
  below > 0 ||
  !!building(mission.id, p) ||
  (Math.abs(p.x) < 9 && p.z < 1 && p.z > -11);
function floor(p) {
  if (below) return "stone";
  if (Math.abs(p.x) > 12) return building(mission.id, p) ? "wood" : "stone";
  if (inside(p)) {
    const x = Math.abs(p.x - 6 * Math.round(p.x / 6));
    return x < 1.95 && Math.min(Math.abs(p.z + 2), Math.abs(p.z + 8)) < 1.6
      ? "rug"
      : "wood";
  }
  return p.z > 1 && Math.abs(p.x - mission.entry) > 1.24 ? "grass" : "stone";
}
function ramp(node, value, seconds = 0.1) {
  node.gain.setTargetAtTime(value, ctx.currentTime, seconds);
}
function getVolume() {
  return playing && !hidden && !silence
    ? levels.music *
        0.008 *
        playlist[current][2] *
        (ctx?.currentTime < duckUntil ? 0.62 : danger ? 0.83 : 1)
    : 0;
}
function fadeMusic() {
  clearInterval(fade);
  if (!playing || hidden) {
    music.pause();
    music.volume = 0;
    return;
  }
  if (freshMission) selectTrack();
  if (music.paused) music.play().catch(() => {});
  fade = setInterval(() => {
    const goal = getVolume();
    music.volume = clamp(music.volume + (goal - music.volume) * 0.18, 0, 1);
    if (Math.abs(music.volume - goal) < 0.002) {
      music.volume = goal;
      clearInterval(fade);
    }
  }, 40);
}
function mixWeather() {
  if (!bank) return;
  const rain = [0.165, 0.008, 0.036][mission.id];
  const wind = [0.085, 0.06, 0.12][mission.id];
  for (const [name, value] of Object.entries({
    rain,
    wind,
    inside: below ? 0.24 : 0.13,
  })) {
    const gain =
      name === "inside" ? (indoors ? value : 0) : value * (indoors ? 0.16 : 1);
    ramp(loops[name], playing && !silence ? gain : 0, 0.32);
  }
  ramp(echo, below ? 0.49 : indoors ? 0.24 : 0.08);
}
function startBeds() {
  for (const key of ["rain", "wind", "inside"]) {
    const level = (loops[key] = ctx.createGain());
    level.gain.value = 0;
    level.connect(buses.weather);
    for (const side of [-1, 1]) {
      const src = ctx.createBufferSource(),
        pan = ctx.createStereoPanner();
      src.buffer = bank;
      src.loop = true;
      src.loopStart = cues[key][0];
      src.loopEnd = src.loopStart + cues[key][1];
      pan.pan.value = side * 0.82;
      src.connect(pan).connect(level);
      src.start(0, src.loopStart + (side > 0 ? 3.72 : 0));
    }
  }
  mixWeather();
}
function unlock() {
  if (hidden) return;
  if (playing && music.paused) fadeMusic();
  if (!ctx) {
    if (!window.AudioContext) return;
    ctx = new AudioContext({ latencyHint: "interactive" });
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -14;
    master.ratio.value = 5;
    master.attack.value = 0.004;
    master.release.value = 0.24;
    master.connect(ctx.destination);
    for (const name of ["fx", "weather", "voice"]) {
      const bus = (buses[name] = ctx.createGain());
      bus.gain.value = levels[name] / 100;
      bus.connect(master);
    }
    for (const [name, bytes] of [
      ["tube", tubeBytes],
      ["detonation", blastBytes],
    ])
      ctx
        .decodeAudioData(bytes.buffer.slice(0))
        .then((buffer) => (ordnance[name] = buffer))
        .catch(() => ($("soundError").hidden = false));
    // Réflexions courtes de la pièce, avec une atténuation des aigus.
    echo = ctx.createGain();
    const delay = ctx.createDelay(0.3),
      wall = ctx.createBiquadFilter(),
      feedback = ctx.createGain();
    delay.delayTime.value = 0.089;
    wall.frequency.value = 3100;
    feedback.gain.value = 0.29;
    echo.connect(delay).connect(wall).connect(buses.fx);
    wall.connect(feedback).connect(delay);
    ctx
      .decodeAudioData(squadBytes.buffer.slice(0))
      .then((b) => (squad = b))
      .catch(() => ($("soundError").hidden = false));
    ctx
      .decodeAudioData(abbeyBytes.buffer.slice(0))
      .then((b) => (abbey = b))
      .catch(() => ($("soundError").hidden = false));
    ctx
      .decodeAudioData(patrolBytes.buffer.slice(0))
      .then((b) => (patrolBank = b))
      .catch(() => ($("soundError").hidden = false));
    ctx
      .decodeAudioData(streetBytes.buffer.slice(0))
      .then((b) => (townBank = b))
      .catch(() => ($("soundError").hidden = false));
    ctx
      .decodeAudioData(dreadBytes.buffer.slice(0))
      .then((b) => (library = b))
      .catch(() => ($("soundError").hidden = false));
    ctx
      .decodeAudioData(combatBytes.buffer.slice(0))
      .then((buffer) => (combat = buffer))
      .catch(() => ($("soundError").hidden = false));
    ctx
      .decodeAudioData(wildlifeBytes.buffer.slice(0))
      .then((buffer) => (wildlife = buffer))
      .catch(() => ($("soundError").hidden = false));
    ctx
      .decodeAudioData(creatures.buffer.slice(0))
      .then((buffer) => (calls = buffer))
      .catch(() => ($("soundError").hidden = false));
    ctx
      .decodeAudioData(bytes.buffer.slice(0))
      .then((buffer) => {
        bank = buffer;
        startBeds();
        if (playing) play("go", 0.24);
      })
      .catch(() => {
        $("soundError").hidden = false;
      });
  }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
}
function locate(p) {
  const x = p.x - listener.x,
    z = p.z - listener.z;
  const distance = Math.max(0.01, Math.hypot(x, p.y || 0, z));
  const pan = clamp(
    (x * Math.cos(angle) + z * Math.sin(angle)) / distance,
    -0.94,
    0.94,
  );
  const behind = x * Math.sin(angle) - z * Math.cos(angle) < 0;
  const wall = sight(listener.x, listener.z, x, z, 1) < 1;
  return { pan, distance, wall, behind };
}
function play(
  name,
  volume = 1,
  p = null,
  rate = 1,
  wait = 0,
  channel = "fx",
  side = 0,
) {
  if (!bank || hidden || !levels[channel]) return;
  const extra = abbeyCues[name];
  if (extra && !abbey) return;
  const patrol = patrolCues[name];
  if (patrol && !patrolBank) return;
  const streetCue = streetCues[name];
  if (streetCue && !townBank) return;
  const newCue = dreadCues[name];
  if (newCue && !library) return;
  const animal = animalCues[name],
    effect = combatCues[name];
  if (effect && !combat) return;
  if (animal && !wildlife) return;
  const [start, duration] = ordnance[name]
    ? [0, ordnance[name].duration]
    : extra || patrol || streetCue || newCue || effect || animal || cues[name];
  const src = ctx.createBufferSource(),
    gain = ctx.createGain(),
    pan = ctx.createStereoPanner();
  src.buffer =
    ordnance[name] ??
    (extra
      ? abbey
      : patrol
        ? patrolBank
        : streetCue
          ? townBank
          : newCue
            ? library
            : effect
              ? combat
              : animal
                ? wildlife
                : bank);
  src.playbackRate.value = rate * pitchFactor(p);
  let node = src;
  if (p) {
    const info = locate(p);
    volume *= 1 / (1 + info.distance * (channel === "voice" ? 0.038 : 0.126));
    side = info.pan;
    if (info.wall || info.behind || info.distance > 7) {
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = info.wall ? 960 : info.behind ? 3200 : 6200;
      volume *= info.wall ? 0.46 : 1;
      node = node.connect(filter);
    }
    wait += info.distance / 335;
  }
  gain.gain.value = volume;
  pan.pan.value = side;
  node.connect(gain).connect(pan).connect(buses[channel]);
  if (channel === "fx") pan.connect(echo);
  src.start(ctx.currentTime + wait, start, duration);
  return { src, gain, pan };
}
function stopSpeech() {
  if (!speaker) return;
  speaker.volume.gain.setTargetAtTime(0, ctx.currentTime, 0.009);
  speaker.src.stop(ctx.currentTime + 0.045);
  speaker = null;
  nextCall = duckUntil = 0;
  fadeMusic();
}
function speak(e) {
  const help = e.kind === "help";
  if (
    !(help ? abbey : squad) ||
    !playing ||
    hidden ||
    !levels.voice ||
    (!help && ctx.currentTime < nextCall)
  )
    return;
  const info = locate(e);
  const remote = e.link && info.distance > 9;
  if (info.distance > (help ? 18 : remote ? 23 : e.soft ? 8 : 12)) return;
  // Stable timbre per guard. Only operational exchanges go over the radio.
  let hash = 0;
  for (const char of e.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const voice = hash % 2 ? "bruno" : "marc";
  const cue = help
    ? abbeyCues[hash % 2 ? "helpA" : "helpB"]
    : lines[voice + e.line];
  if (!cue) return;
  if (help) stopSpeech();
  const [offset, length] = cue;
  const src = ctx.createBufferSource(),
    volume = ctx.createGain(),
    pan = ctx.createStereoPanner();
  const low = ctx.createBiquadFilter(),
    high = ctx.createBiquadFilter();
  src.buffer = help ? abbey : squad;
  src.playbackRate.value = (0.94 + (hash % 7) * 0.011) * pitchFactor(e);
  high.type = "highpass";
  high.frequency.value = remote ? 320 : 72;
  low.type = "lowpass";
  low.frequency.value = remote
    ? 2450
    : info.wall
      ? 1050
      : info.behind
        ? 4750
        : 9200;
  volume.gain.value = remote
    ? (0.55 * (24 - info.distance)) / 15
    : (1.04 * (info.wall ? 0.46 : 1)) / (1 + 0.085 * info.distance);
  if (help) volume.gain.value *= 1.24;
  if (e.soft) volume.gain.value *= 0.82 * Math.min(1, (8 - info.distance) / 2);
  pan.pan.value = info.pan * (remote ? 0.24 : 1);
  src
    .connect(high)
    .connect(low)
    .connect(volume)
    .connect(pan)
    .connect(buses.voice);
  if (remote) play("radioDead", 0.17, null, 1.34, 0, "voice", pan.pan.value);
  const when = ctx.currentTime + (remote ? 0.09 : info.distance / 335);
  src.start(when, offset, length);
  speaker = { id: e.id, src, volume };
  src.onended = () => {
    if (speaker?.src === src) speaker = null;
  };
  duckUntil = when + length / src.playbackRate.value;
  nextCall = duckUntil + 0.2;
  fadeMusic();
}
let lastFoot = 0;
function step(p, quiet, actor) {
  const self = !actor;
  const distance = self ? 0 : Math.hypot(listener.x - p.x, listener.z - p.z);
  if (distance >= 13) return;
  const kind = floor(p);
  const surface =
    below === 6
      ? "water"
      : below === 4 || below === 8
        ? "metal"
        : kind === "grass" || kind === "rug"
          ? "sand"
          : "hard";
  const last = self ? lastFoot : actor.previousSole || 0;
  const sample = (last + 1 + Math.floor(Math.random() * 2)) % 3;
  if (self) lastFoot = sample;
  else actor.previousSole = sample;
  const volume =
    (self ? (quiet ? 0.029 : 0.085) : actor.vip ? 0.22 : 0.47) *
    Math.min(1, (13 - distance) / 5);
  const at = self ? null : p,
    side = self ? foot * 0.15 : 0;
  const rate =
    (self ? 1 : actor.vip ? 1.06 : 0.92) *
    (0.96 + Math.random() * 0.08) *
    (kind === "wood" ? 0.93 : 1);
  play("sole" + surface + sample, volume, at, rate, 0, "fx", side);
  if (surface !== "hard")
    play("solehard" + sample, volume * 0.31, at, rate, 0.018, "fx", side);
  play(pick("cloth"), volume * 0.17, at, rate, 0.055, "fx", -side);
  if (!self && mini < 0.9) play("solehard" + sample, 0.6, at, 0.54, 0.04);
}
let exertion = 0,
  nextBreath = 0,
  nextPipe = 0,
  nextHeart = 0,
  lastSpace = "",
  scoreLayer;
function tone(freq, end, duration, amount, pan = 0) {
  if (!ctx || !playing || hidden) return;
  const now = ctx.currentTime,
    o = ctx.createOscillator(),
    v = ctx.createGain(),
    side = ctx.createStereoPanner();
  side.pan.value = pan;
  o.frequency.setValueAtTime(freq, now);
  o.frequency.exponentialRampToValueAtTime(end, now + duration);
  v.gain.setValueAtTime(0.0001, now);
  v.gain.exponentialRampToValueAtTime(amount, now + 0.03);
  v.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  o.connect(v).connect(side).connect(buses.fx);
  o.start();
  o.stop(now + duration);
}
function breath() {
  const now = ctx.currentTime,
    src = ctx.createBufferSource(),
    bp = ctx.createBiquadFilter(),
    v = ctx.createGain();
  src.buffer = bank;
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(1650, now);
  bp.frequency.exponentialRampToValueAtTime(420, now + 0.65);
  v.gain.setValueAtTime(0, now);
  v.gain.linearRampToValueAtTime(0.95 * exertion, now + 0.14);
  v.gain.linearRampToValueAtTime(0, now + 0.68);
  src.connect(bp).connect(v).connect(buses.fx);
  src.start(now, cues.wind[0] + Math.random() * 2, 0.7);
}

export const sound = {
  tension(p, bots, dt) {
    if (!bank || !playing || hidden) return;
    if (
      speaker &&
      !bots.some((b) => b.id === speaker.id && b.hp && b.f === p.f && !b.trip)
    )
      stopSpeech();
    const now = ctx.currentTime;
    mini = sizeOf(p);
    const singer = bots
      .filter((b) => b.song && b.f === p.f && !p.trip && b.hp)
      .sort(
        (a, b) =>
          Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z),
      )[0];
    if (
      performanceCue?.song !== singer?.song.start ||
      performanceCue?.id !== singer?.id ||
      !singer
    ) {
      stopTune();
      if (singer && patrolBank) {
        const track = play(singer.song.cue, 0.7, singer, 1, 0, "voice");
        if (track)
          performanceCue = { ...track, id: singer.id, song: singer.song.start };
      }
    }
    if (performanceCue && singer) {
      const info = locate(singer);
      performanceCue.pan.pan.setTargetAtTime(info.pan, now, 0.06);
      performanceCue.gain.gain.setTargetAtTime(
        0.68 * (info.wall ? 0.42 : 1) * clamp((16 - info.distance) / 10, 0, 1),
        now,
        0.06,
      );
    }
    if (!p.f && !p.trip && (Math.abs(p.x) > 12 || p.z < -42)) {
      const h = building(mission.id, p),
        town = hamlets[mission.id];
      if (now > nextChime) {
        const bell = town.houses.find((o) => o.k === 1);
        play("belfry", 0.64, { x: bell.x, z: bell.z + 4 }, 0.83, 0, "weather");
        nextChime = now + 28 + Math.random() * 18;
      }
      if (h && lastHouse !== h.k && !visited.has(h.k)) {
        visited.add(h.k);
        const origin = { x: h.x + h.side * 3, z: h.z - 3 };
        const cue = ["knock", "hinge", "radioDead", "flock", "gasp", "scrape"][
          h.k
        ];
        play(
          cue || "hinge",
          0.57,
          origin,
          0.79,
          0.42 + Math.random() * 0.95,
          "weather",
        );
      }
      lastHouse = h ? h.k : -1;
    }

    if (silence && (now >= silence || danger || !p.f)) {
      silence = 0;
      mixWeather();
      fadeMusic();
    }
    if (!nextSilence) nextSilence = now + 28;
    if (
      now > nextSilence &&
      p.f &&
      !danger &&
      !bots.some(
        (b) => b.hp && p.f === b.f && Math.hypot(p.x - b.x, p.z - b.z) < 6,
      )
    ) {
      silence = now + 2.7;
      nextSilence = now + 36 + Math.random() * 22;
      mixWeather();
      fadeMusic();
    }
    if (silence) {
      if (scoreLayer) ramp(scoreLayer, 0, 0.2);
      return;
    }
    if (p.f && now > (this.nextScare || 0)) {
      const side = Math.sin(now * 1.94) * 0.85;
      let cue = [
        "",
        "vent",
        "shards",
        "scrape",
        "metal",
        "gasp",
        "water",
        "wail",
        "arc",
        "chant",
      ][p.f];
      const threat = bots.find(
        (b) =>
          b.hp &&
          b.f === p.f &&
          typeof b.type === "number" &&
          Math.hypot(p.x - b.x, p.z - b.z) < 9,
      );
      if (threat && locate(threat).wall) play("gasp", 0.66, threat, 0.67);
      play(
        cue,
        p.f === 9 ? 0.42 : 0.24,
        null,
        0.72 + Math.random() * 0.32,
        0,
        "weather",
        side,
      );
      play(cue, 0.09, null, 0.66, 0.48, "weather", -side);
      this.nextScare = now + 6 + Math.random() * 8;
    }
    exertion = clamp(exertion + dt * (p.running ? 0.45 : -0.19), 0, 1);
    if (exertion > 0.12 && now > nextBreath) {
      breath();
      nextBreath = now + 1.6 - 0.7 * exertion;
    }
    let nearest = Infinity;
    for (const b of bots)
      if (typeof b.type === "number" && b.hp && b.f === p.f && !b.trip)
        nearest = Math.min(nearest, Math.hypot(p.x - b.x, p.z - b.z));
    if (
      (nearest < 7 || bots.some((b) => b.attention?.[p.id] > 0.26)) &&
      now > nextHeart
    ) {
      play("pulse", 0.28, null, 1.08);
      nextHeart = now + 0.44 + Math.min(4, nearest) * 0.095;
    }
    if (p.trip?.stairs) {
      const stair = Math.floor(p.trip.progress * 12);
      if (stair !== this.lastStep) {
        foot *= -1;
        step(listener, p.low);
        this.lastStep = stair;
      }
    } else this.lastStep = -1;
    if (p.f > 0 && p.f < 5 && now > (this.nextRoom || 0)) {
      const side = Math.sin(now * 0.84) * 0.8;
      const speed = [0, 0.47, 1.52, 0.62, 0.34][p.f];
      const cue = [null, "go", "click0", "brass1", "fall"][p.f];
      play(cue, 0.24, null, speed, 0, "weather", side);
      play(cue, 0.12, null, speed * 0.87, 0.27, "weather", -side);
      if (p.f === 3) play("brass1", 0.18, null, 0.71, 0.46, "weather", side);
      this.nextRoom = now + 7 + Math.random() * 6;
    }
    if (p.f === 5 && now > (this.nextHiss || 0)) {
      const side = Math.sin(now * 1.72) * 0.86;
      play("cloth2", 0.45, null, 0.29, 0, "weather", side);
      play("stone2", 0.23, null, 0.42, 0.29, "weather", -side);
      tone(67, 39, 2.2, 0.047, side);
      this.nextHiss = now + 3 + Math.random() * 5;
    }
    if (p.f && now > nextPipe) {
      const side = Math.random() > 0.5 ? 0.75 : -0.75;
      play("click2", 0.31, null, 0.48, 0, "weather", side);
      play("brass1", 0.18, null, 0.28, 0.14, "weather", side);
      tone(320, 73, 1.4, 0.046, side);
      tone(485, 112, 1.3, 0.025, side);
      nextPipe = now + 5 + Math.random() * 8;
    }
    const space = p.f + ":" + indoors + ":" + (Math.abs(p.x) < 3);
    if (space !== lastSpace) {
      ramp(
        echo,
        p.f
          ? [0, 0.42, 0.3, 0.56, 0.38, 0.61, 0.66, 0.57, 0.45, 0.72][p.f] +
              (Math.abs(p.x) < 3 ? 0.065 : 0)
          : indoors
            ? 0.24
            : 0.08,
      );
      lastSpace = space;
    }
    if (!scoreLayer) {
      scoreLayer = ctx.createGain();
      scoreLayer.gain.value = 0;
      scoreLayer.connect(master);
      for (const f of [46, 46.6, 69, 92.4]) {
        const o = ctx.createOscillator();
        o.frequency.value = f;
        o.connect(scoreLayer);
        o.start();
      }
    }
    ramp(
      scoreLayer,
      levels.music *
        0.00042 *
        (danger ? 1 : nearest < 8 ? 0.65 : p.f ? 0.19 : 0),
      0.5,
    );
  },

  reset(level, id, pos, ray) {
    silence = nextSilence = 0;
    mini = 1;
    this.nextScare = 0;
    mission = { entry: level.entry, id };
    listener = pos;
    visited.clear();
    lastHouse = -1;
    nextChime = 0;
    sight = ray;
    exertion = 0;
    lastSpace = "";
    stride = 0;
    angle = 0;
    indoors = danger = false;
    nextPulse = nextCall = duckUntil = 0;
    stopSpeech();
    nextThunder = (ctx?.currentTime || 0) + 3;
    freshMission = true;
  },
  state(state) {
    playing = state === "play";
    if (!playing) {
      stopTune();
      stopSpeech();
    }
    if (!playing && scoreLayer) ramp(scoreLayer, 0, 0.03);
    if (playing) {
      if (!ctx || ctx.state !== "running") unlock();
      play("go", 0.23);
    } else if (state === "win" || state === "caught")
      play(state === "win" ? "win" : "fail", 0.36);
    mixWeather();
    fadeMusic();
  },
  listen(yaw, distance, low) {
    angle = yaw;
    if (!bank) return;
    if (indoors !== inside(listener)) {
      indoors = !indoors;
      mixWeather();
    }
    if (this.lastStep !== -1 && this.lastStep !== undefined) return;
    stride += distance;
    const length = (low ? 0.85 : 1.25) * strideScale;
    if (stride >= length) {
      stride %= length;
      strideScale = 0.92 + Math.random() * 0.16;
      foot *= -1;
      step(listener, low);
    }
  },
  update(hp, seen, suspicion = 0) {
    if (!bank) return;
    const now = ctx.currentTime;
    if (seen !== danger || (duckUntil && now >= duckUntil)) {
      if (now >= duckUntil) duckUntil = 0;
      danger = seen;
      fadeMusic();
    }
    if (now > nextThunder && mission.id !== 1) {
      nextThunder = now + 19 + Math.random() * 18;
      play(
        "thunder",
        indoors ? 0.1 : 0.26,
        null,
        0.88 + Math.random() * 0.18,
        0,
        "weather",
        Math.random() - 0.5,
      );
    }
    if (hp > 2 && suspicion > 0.16 && !seen && now > nextPulse) {
      nextPulse = now + 1.02 - 0.49 * suspicion;
      play("pulse", 0.055 + 0.145 * suspicion, null, 0.87 + 0.27 * suspicion);
    }
    if (hp > 0 && hp <= 2 && now > nextPulse) {
      nextPulse = now + (hp === 1 ? 0.59 : 0.77);
      play("pulse", hp === 1 ? 0.29 : 0.18);
    }
  },
  ready(b) {
    return bank && (typeof b.type !== "number" || calls);
  },
  distraction(e) {
    if (e.kind === "toss") {
      play(pick("cloth"), 0.28, e, 1.3);
      play("click1", 0.18, e, 1.15, 0.06);
    } else if (e.kind === "clink") {
      for (const [delay, gain, pitch] of [
        [0, 1.15, 1],
        [0.14, 0.72, 1.17],
        [0.225, 0.4, 1.28],
      ])
        play(pick("brass"), gain, e, pitch, delay);
    }
  },
  presence(b) {
    if (b.type === 1 && wildlife) {
      play("wolf_growl", 0.86, b, 0.91);
      return;
    }
    if (typeof b.type === "number") this.horror("charge", { ...b, k: b.type });
    else {
      play(pick("cloth"), 0.6, b, 0.83);
      play("click0", 0.39, b, 0.83, 0.09);
    }
  },
  actorStep(npc) {
    step(npc.root.position, false, npc);
  },
  speech: speak,
  pickup(kind) {
    play(pick("cloth"), 0.26, null, 1.15);
    play(
      kind === "ammo" ? "click1" : kind === "gun" ? "click2" : "click0",
      0.3,
      null,
      kind === "armor" ? 0.67 : 1.04,
      0.062,
    );
  },
  stance() {
    play(pick("cloth"), 0.27, null, 0.82);
  },
  depth(f) {
    if (f !== below) {
      below = f;
      indoors = inside(listener);
      mixWeather();
    }
  },
  transform(tiny, p) {
    play(
      tiny ? "reduce" : "grow",
      p ? 0.64 : 0.44,
      p ? { ...p, tiny: 0 } : null,
    );
  },
  cry(p) {
    // A hit and a spoken warning may arrive in the same frame.
    if (speaker?.id === p.id) {
      if (!p.k) return;
      stopSpeech();
    }
    play(
      "pain" + (2 * p.k + Math.floor(Math.random() * 2)),
      0.94,
      p,
      0.94 + Math.random() * 0.12,
      0,
      "voice",
    );
    play(pick("cloth"), 0.33, p, 0.77, 0.05);
  },
  death() {
    tone(153, 29, 1.22, 0.47);
    play("pulse", 0.61, null, 0.68, 0.28);
    play("fall", 0.55, null, 0.66);
  },
  help(p) {
    speak(p);
  },
  stealth(e) {
    if (e.kind === "handle") {
      play("click2", 0.33, e, 0.7);
      play("click0", 0.22, e, 0.56, 0.14);
    } else play("click1", 0.18, e, 1.28);
  },
  hinged(p) {
    play("hinge", 0.4, p, 1.17);
    play("knock", 0.25, p, 0.88, 0.29);
  },
  throwGrenade(e) {
    play("cloth2", 0.66, e, 1.14);
    play("click0", 0.27, e, 1.29);
  },
  weapon(k, p) {
    if (k === 4 && ordnance.tube) {
      play("tube", 1.24, p, 0.99);
      return;
    }
    if (abbey && k >= 1 && k <= 3) {
      play(
        ["", "newpistol", "newshotgun", "newmg"][k],
        k === 3 ? 0.79 : 1.04,
        p,
        0.94 + Math.random() * 0.09,
      );
      if (k === 2) {
        play("rack0", 0.64, p, 0.98, 0.29);
        play("rack1", 0.75, p, 1.13, 0.495);
      }
      return;
    }
    if (k === 5) {
      if (!p) {
        tone(1910, 128, 0.29, 0.26);
        tone(690, 90, 0.32, 0.14);
      }
      play("click1", 0.45, p, 1.67);
      play("shot2", 0.35, p, 1.87);
      return;
    }
    if (k === 6) {
      if (!p) {
        tone(89, 61, 0.23, 0.19);
        tone(365, 299, 0.19, 0.076);
      }
      play("cloth1", 0.28, p, 1.6);
      return;
    }
    if (k === 1) return this.shot(p);
    play(
      "shot" + [2, 0, 3, 1, 0][k],
      [0.25, 0.9, 1.08, 0.78, 0.7][k],
      p,
      [1.52, 1, 0.65, 0.82, 0.46][k],
    );
    if (k === 2) {
      play("shot1", 0.62, p, 0.88, 0.042);
      play("click2", 0.45, p, 0.82, 0.4);
    }
    if (k === 4) play("pulse", 0.55, p, 0.74);
    play("click1", 0.24, p, 1, 0.07);
  },
  adjacent(e) {
    if (
      !playing ||
      !bank ||
      !["roar", "door", "lift", "shot", "cry", "bite"].includes(e.kind)
    )
      return;
    const side = clamp((e.x - listener.x) / 12, -0.8, 0.8);
    play(
      {
        door: "metal",
        lift: "scrape",
        shot: "shot3",
        cry: "pain3",
        bite: "gasp",
        roar: "wail",
      }[e.kind],
      0.095,
      null,
      e.f > below ? 0.52 : 0.68,
      0.13,
      "fx",
      side,
    );
  },
  breakage(e) {
    play(
      e.k === "glass" ? "shards" : e.k === "fuse" ? "arc" : "metal",
      0.92,
      e,
    );
  },
  horror(kind, p, gain = 1) {
    if (kind === "idle") {
      if (wildlife) {
        play(
          ["bat_idle", "wolf_growl", "bear_growl.2", "cat_hiss"][p.k],
          0.35,
          p,
          [1.21, 0.84, 0.72, 0.54][p.k],
        );
      }
      play(pick("cloth"), 0.22, p, 0.63, 0.24);
      return;
    }
    if (kind === "claw") {
      if (p.f === 6) play("water", 0.55, p, 0.54);
      if (mini < 0.9 && p.type !== 0) play("fall", 0.71, p, 0.5);
      if (p.type === 0) {
        play(pick("cloth"), 0.22, p, 1.54);
        play(pick("cloth"), 0.17, p, 1.86, 0.094);
        return;
      }
      if (p.type === 3) {
        play(pick("cloth"), 0.51, p, 0.42);
        play(pick("stone"), 0.19, p, 0.73, 0.11);
        return;
      }
      if (p.type === 2) {
        play(pick("stone"), 0.54, p, 0.64);
        play("fall", 0.17, p, 0.63, 0.06);
        return;
      }
      if (p.type === 1) {
        play(pick("stone"), 0.31, p, 1.32);
        play(pick("cloth"), 0.26, p, 1.22, 0.082);
        return;
      }
      play(p.type === 0 ? "cloth0" : "stone3", 0.51, p, 0.69);
      return;
    }
    if (kind === "boom") {
      if (listener && Math.hypot(listener.x - p.x, listener.z - p.z) < 8)
        tone(4300, 3650, 2.4, 0.044);
      if (ordnance.detonation) {
        play("detonation", 1.55, p, 0.98);
        return;
      }
      play("thunder", 1.3, p, 1.76);
      play("shot3", 1.2, p, 0.48);
      return;
    }
    if (kind === "door" || kind === "lift") {
      play("click2", gain * 0.63, p, 0.54);
      play("cloth3", gain * 0.55, p, kind === "door" ? 0.42 : 0.23, 0.12);
      play("fall", gain * 0.48, p, 0.68, kind === "door" ? 0.62 : 1.42);
      if (kind === "lift") play("go", gain * 0.29, p, 0.62, 0.22);
      return;
    }
    if (!ctx || !bank || !levels.fx) return;
    if (p.k === 1) {
      if (!wildlife) return;
      if (kind === "bark")
        play("k9" + p.bark, 1.35 * gain, p, 0.96 + Math.random() * 0.08);
      else if (kind === "bite") {
        play("snarl", 0.93, p, 0.95);
        play("wolf_take_bone", 0.45, p, 0.8);
        play("hit", 0.31, p, 0.72, 0.045);
      } else if (kind === "warning") {
        play("wolf_growl", 0.88 * gain, p, 0.93);
      } else {
        lastBark = (lastBark + 1) % 6;
        play(
          "k9" + lastBark,
          gain * (kind === "roar" ? 0.58 : 0.93),
          p,
          0.91 + Math.random() * 0.08,
        );
      }
      return;
    }
    if (wildlife && p.k === 0) {
      play("bat_idle", 0.47 * gain, p, 1.09);
      play("bat_idle", 0.34 * gain, p, 0.89, 0.24);
    }
    if (wildlife && p.k === 2)
      play(
        kind === "bite" ? "bear_growl.2" : "bear_growl.1",
        gain * 0.63,
        p,
        kind === "bite" ? 1.5 : 0.85,
      );
    if (wildlife && p.k === 3)
      play("cat_hiss", gain * 0.78, p, kind === "bite" ? 0.95 : 0.53);
    if (!calls) return;
    const bite = kind === "bite",
      distant = kind === "roar";
    const voice = ctx.createBufferSource(),
      pan = ctx.createStereoPanner(),
      volume = ctx.createGain(),
      filter = ctx.createBiquadFilter();
    const info = locate(p);
    voice.buffer = calls;
    voice.playbackRate.value =
      pitchFactor(p) * (distant ? 0.79 : 1) * (0.96 + Math.random() * 0.08);
    filter.frequency.value = info.wall ? 850 : info.behind ? 3800 : 10500;
    pan.pan.value = info.pan;
    volume.gain.value =
      ((bite ? 0.87 : distant ? 0.36 : 0.68) * gain * (info.wall ? 0.42 : 1)) /
      (1 + info.distance * 0.13);
    voice.connect(filter).connect(volume).connect(pan).connect(buses.fx);
    pan.connect(echo);
    voice.start(ctx.currentTime, 4 * p.k + (bite ? 2 : 0), 1.98);
    if (bite) play("cloth2", 0.38, p, 0.6);
  },
  shot(p) {
    play(
      pick("shot"),
      p ? 1.12 : 0.9,
      p,
      p ? 0.83 + Math.random() * 0.11 : 1 + Math.random() * 0.065,
    );
    if (!p) {
      play("click0", 0.24, null, 1, 0.051);
      play(
        pick("brass"),
        floor(listener) === "grass" ? 0.04 : 0.17,
        null,
        1,
        0.32,
        "fx",
        0.64,
      );
    }
  },
  impact(p) {
    play(pick("chip"), 0.5, p, 0.84 + Math.random() * 0.32, 0.062);
    if (below) play(pick("stone"), 0.17, p, 1.35, 0.17);
  },
  fall(p) {
    play("fall", 0.74, p, 0.91 + Math.random() * 0.15);
    play(pick("cloth"), 0.32, p, 0.83, 0.03);
  },
  hit() {
    play("hit", 0.75, null, 1, 0.06);
  },
  miss() {
    play(
      pick("whiz"),
      0.26,
      null,
      1,
      0.085,
      "fx",
      Math.random() < 0.5 ? -0.91 : 0.91,
    );
  },
  reload(i, k, p = null) {
    if (k === 2 && abbey) {
      if (i)
        for (const t of [0.72, 0.97, 1.22, 1.47, 1.72])
          play("rack2", 0.46, p, 1.23, t);
      else play("rack1", 0.6, p);
      return;
    }
    const rate = [1.17, 1, 0.84, 0.64, 0.73][k] ?? 1;
    play("click" + i, 0.48, p, rate, p ? 0.36 : 0, "fx", 0.21);
    if (i) {
      play(pick("cloth"), 0.26, p, 0.87, p ? 0.49 : 0.13);
      if (k === 2 || k === 3)
        for (const t of [0.38, 0.62, 0.86]) play("click1", 0.29, p, rate, t);
      if (p) play("click0", 0.39, p, rate, 1.55);
    } else play("click2", 0.23, p, rate, 0.09);
  },
  target() {
    play("belfry", 0.25, null, 0.7, 0.52, "weather");
    play("target", 0.31, null, 1, 0.12);
  },
  background(value) {
    hidden = value;
    if (hidden) {
      music.pause();
      ctx?.suspend().catch(() => {});
    } else if (playing) {
      unlock();
      fadeMusic();
    }
  },
};
window.audioBackground = sound.background;
document.addEventListener("visibilitychange", () =>
  sound.background(document.hidden),
);
document.addEventListener("pointerdown", unlock, true);
music.onerror = () => {
  $("soundError").hidden = false;
};
for (const name of Object.keys(levels)) {
  const input = $(name);
  try {
    const saved = localStorage.getItem("mix-" + name);
    if (saved !== null) levels[name] = clamp(Number(saved) || 0, 0, 100);
  } catch {}
  input.value = levels[name];
  const label = input.nextElementSibling;
  label.textContent = input.value + " %";
  input.oninput = () => {
    levels[name] = Number(input.value);
    label.textContent = input.value + " %";
    try {
      localStorage.setItem("mix-" + name, input.value);
    } catch {}
    if (buses[name]) ramp(buses[name], levels[name] / 100, 0.03);
  };
  input.onchange = () => {
    if (name === "voice") play("radioDead", 0.55, null, 1, 0, "voice");
    if (name === "fx") play("stone0", 0.42);
    if (name === "weather") play("thunder", 0.18, null, 1, 0, "weather");
  };
}
$("mixToggle").onclick = () => {
  $("mixer").hidden = false;
};
$("mixDone").onclick = () => {
  $("mixer").hidden = true;
};
