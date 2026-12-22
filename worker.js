import { world, join, step } from "./sim.js";
export default {
  fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === "/")
      return Response.json({ game: "Veille", version: 4.9 });
    if (
      req.headers.get("Upgrade")?.toLowerCase() !== "websocket" ||
      !/^\/room\/[a-z0-9_-]{1,32}$/.test(u.pathname)
    )
      return new Response("Salle invalide", { status: 400 });
    return env.ROOM.get(env.ROOM.idFromName(u.pathname)).fetch(req);
  },
};
export class Room {
  constructor() {
    this.clients = new Map();
    this.inputs = {};
    this.next = 0;
  }
  fetch(req) {
    const u = new URL(req.url).searchParams;
    if (this.clients.size >= 6 || this.state?.winner)
      return new Response("Indisponible", { status: 409 });
    if (!this.clients.size) {
      this.state = world(
        Math.min(2, Math.max(0, Number(u.get("level")) | 0)),
        u.get("mode") === "combat" ? "combat" : "coop",
        ["0", "2"].includes(u.get("difficulty"))
          ? Number(u.get("difficulty"))
          : 1,
      );
      this.started = false;
      this.marks = [];
    }
    const [client, ws] = Object.values(new WebSocketPair());
    ws.accept();
    const id = "p" + ++this.next;
    const name =
      (u.get("name") || "")
        .replace(/[^\p{L}0-9 _-]/gu, "")
        .trim()
        .slice(0, 16) ||
      ["Lynx", "Iris", "Nox", "Silex", "Orion", "Jade", "Atlas"][
        Math.floor(Math.random() * 7)
      ];
    const color = u.get("color") || "";
    join(
      this.state,
      id,
      name,
      /^#[0-9a-f]{6}$/i.test(color) ? color : "#879b91",
    );
    this.clients.set(id, ws);
    let last = 0;
    ws.addEventListener("message", (e) => {
      if (
        typeof e.data !== "string" ||
        e.data.length > 512 ||
        !this.clients.has(id)
      )
        return;
      if (e.data === "ping") {
        ws.send("pong");
        return;
      }
      if (e.data === "start" && id === this.host() && !this.started) {
        this.started = true;
        this.last = Date.now();
        this.timer = setInterval(() => this.tick(), 80);
        this.broadcast();
        return;
      }
      if (!this.started || Date.now() - last < 12) return;
      last = Date.now();
      let m;
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (
        !m ||
        ![m.x, m.z, m.a, m.pitch].every(
          (x) => Number.isFinite(x) && Math.abs(x) < 10000,
        )
      )
        return;
      const old = this.inputs[id];
      this.inputs[id] = {
        x: m.x,
        z: m.z,
        a: m.a,
        pitch: m.pitch,
        low: !!m.low,
        lamp: !!m.lamp,
        run: !!m.run,
        held: !!m.held,
        fire: !!m.fire || old?.fire,
        key: (typeof m.key === "string" && m.key) || old?.key,
        time: last,
      };
    });
    const leave = () => {
      if (!this.clients.delete(id)) return;
      const p = this.state.players[id];
      for (const gun of p.inventory)
        if (!gun.starter)
          this.state.items.push({
            uid: ++this.state.seq,
            x: p.x,
            z: p.z,
            f: p.f,
            kind: "gun",
            gun,
          });
      delete this.inputs[id];
      delete this.state.players[id];
      if (!this.clients.size) {
        clearInterval(this.timer);
        this.state = null;
      } else this.broadcast();
    };
    ws.addEventListener("close", () => {
      try {
        ws.close();
      } catch {}
      leave();
    });
    ws.addEventListener("error", leave);
    this.broadcast(id);
    return new Response(null, { status: 101, webSocket: client });
  }
  host() {
    return this.clients.keys().next().value;
  }
  tick() {
    const now = Date.now();
    for (const [id, m] of Object.entries(this.inputs))
      if (now - m.time > 450) delete this.inputs[id];
    let dt = Math.min(0.25, (now - this.last) / 1000);
    this.last = now;
    while (dt > 0) {
      step(this.state, this.inputs, Math.min(0.04, dt));
      dt -= 0.04;
    }
    this.broadcast();
    if (this.state?.winner) clearInterval(this.timer);
  }
  broadcast(newcomer) {
    const payload = {
      host: this.host(),
      started: this.started,
      state: this.state,
    };
    const data = JSON.stringify(payload, wire);
    for (const [id, ws] of this.clients)
      try {
        ws.send(
          id +
            " " +
            (id === newcomer && this.marks.length
              ? JSON.stringify({ ...payload, marks: this.marks }, wire)
              : data),
        );
      } catch {}
    for (const e of this.state.events)
      if (e.kind === "impact" || e.kind === "boom") this.marks.push(e);
    this.state.events.length = 0;
  }
}

// The server keeps patrol plans, timers and hearing targets private.
const hidden = new Set([
  "activeFloors",
  "probe",
  "blastPlan",
  "checkSite",
  "restUntil",
  "areaScan",
  "pauseScan",
  "glimpse",
  "incidents",
  "wary",
  "contact",
  "duty",
  "protection",
  "calls",
  "lastLine",
  "speakAt",
  "quietUntil",
  "track",
  "scent",
  "lair",
  "stalkAt",
  "plan",
  "fear",
  "braveUntil",
  "lastThink",
  "nextThink",
  "offset",
  "barkIndex",
  "barkAt",
  "escort",
  "casings",
  "nextScan",
  "spottedUntil",
  "nextTune",
  "lightSpot",
  "painAt",
  "scare",
  "escapeAngle",
  "chooseAt",
  "fleeUntil",
  "volley",
  "panic",
  "weapon",
  "clips",
  "warnedId",
  "biteAt",
  "holdUntil",
  "nextBark",
  "lastSeen",
  "path",
  "roam",
  "turn",
  "squeak",
  "noise",
  "goal",
  "via",
  "wait",
  "cry",
  "cd",
  "burst",
  "gap",
  "shield",
  "slot",
  "moving",
  "starter",
]);
function wire(key, v) {
  if (hidden.has(key)) return;
  return typeof v === "number" ? Math.round(v * 1000) / 1000 : v;
}
