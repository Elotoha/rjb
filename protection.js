// The same planner runs on the phone and on the room server. Only a
// confirmed sighting or a noise that actually reached the detail is shared.
import { hamlets, building } from "./village.js";
const { hypot, abs, min, max, sin, cos, atan2, PI, round } = Math;
const point = (p, x = p.x, z = p.z) => ({ x, z, f: p.f });
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => atan2(b.x - a.x, a.z - b.z);
const offset = (p, a, r) => point(p, p.x + sin(a) * r, p.z - cos(a) * r);
function clearance(a, b, p) {
  const x = b.x - a.x,
    z = b.z - a.z;
  const t = max(
    0,
    min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)),
  );
  return hypot(p.x - a.x - t * x, p.z - a.z - t * z);
}
export function shields(v, g, target) {
  if (!v?.hp || v.f !== g.f || v.duck > 0.65 || !g.escort) return false;
  return clearance(g, target, v) < 0.44;
}

// Rotate the collision volumes about the hips just like the prone mesh.
export function proneHit(b, scale, o, eye, dx, dz, slope, limit) {
  const angle = (b.duck * PI) / 2,
    lean = sin(angle);
  let nearest;
  for (const [y, r, region] of [
    [1.68, 0.18, "head"],
    [1.36, 0.265, "body"],
    [1.04, 0.245, "body"],
    [0.75, 0.22, "limb"],
    [0.45, 0.205, "limb"],
    [0.17, 0.19, "limb"],
  ]) {
    const displacement = (y - 0.86) * lean * scale;
    const x = b.x + sin(b.a) * displacement - o.x,
      z = b.z - cos(b.a) * displacement - o.z;
    const h = (0.235 * lean + y * cos(angle)) * scale - eye;
    const t = (dx * x + dz * z + slope * h) / (1 + slope * slope);
    if (
      t < 0 ||
      t > limit ||
      hypot(x - dx * t, z - dz * t, h - slope * t) > r * scale
    )
      continue;
    nearest = { t, region };
    limit = t;
  }
  return nearest;
}

export function createProtection({
  ray,
  turn,
  move,
  swing,
  say,
  emit,
  sizeOf,
  unobstructed,
  walls,
}) {
  const clear = (s, a, b, r = 0.315) =>
    ray(s, a, b.x - a.x, b.z - a.z, 1, r, true) >= 1;
  // Half-metre cells in the local wing. Only terrain is cached, never
  // actors, doors or a breakable piece of furniture in the bunker.
  const surfaces = new Map();
  function grid(s, v) {
    const side = Math.sign(v.x),
      key = s.level * 10 + side;
    if (!v.f && surfaces.has(key)) return surfaces.get(key);
    const x0 = v.f ? -9.5 : side > 0 ? 13.5 : -36.5,
      z0 = v.f ? -85 : -40;
    const width = v.f ? 39 : 47,
      height = v.f ? 17 : 109;
    const cells = Array.from({ length: width * height }, (_, i) => {
      const p = point(v, x0 + (i % width) / 2, z0 + Math.floor(i / width) / 2);
      return !v.f || ray(s, p, 1, 1, 0.001, 0.36, true) > 0 ? p : null;
    });
    if (!v.f)
      for (const [x, z, w, d] of walls[s.level]) {
        const left = Math.ceil((x - w / 2 - 0.36 - x0) * 2),
          right = (x + w / 2 + 0.36 - x0) * 2;
        const top = Math.ceil((z - d / 2 - 0.36 - z0) * 2),
          bottom = (z + d / 2 + 0.36 - z0) * 2;
        for (let j = max(0, top); j <= min(height - 1, bottom); j++)
          for (let i = max(0, left); i <= min(width - 1, right); i++)
            cells[j * width + i] = null;
      }
    const map = { cells, width, height, x0, z0 };
    if (!v.f) surfaces.set(key, map);
    return map;
  }
  function path(s, from, to, threats = [], outside) {
    const risk = threats.map((p) => ({
      p,
      r: min(4, distance(from, p) - 0.3, distance(to, p) - 0.3),
    }));
    const safe = (a, b) => risk.every(({ p, r }) => clearance(a, b, p) >= r);
    const { cells, width, height, x0, z0 } = grid(s, from);
    const near = (p) =>
      max(0, min(width - 1, round((p.x - x0) * 2))) +
      width * max(0, min(height - 1, round((p.z - z0) * 2)));
    function snap(p) {
      const center = near(p);
      let best = -1,
        d = 1.8;
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++) {
          const id = center + j * width + i,
            c = cells[id];
          if (!c || distance(c, p) >= d || !clear(s, p, c, 0.31)) continue;
          d = distance(c, p);
          best = id;
        }
      return best;
    }
    const start = snap(from),
      goal = snap(to);
    if (start < 0 || goal < 0) return [];
    const queue = new Int16Array(cells.length),
      prev = new Int16Array(cells.length).fill(-1);
    let tail = 1;
    queue[0] = start;
    prev[start] = start;
    for (let i = 0; i < tail && prev[goal] < 0; i++) {
      const n = queue[i];
      for (const m of [n - width, n + width, n - 1, n + 1]) {
        const c = cells[m];
        if (
          !c ||
          prev[m] >= 0 ||
          abs(c.x - cells[n].x) > 0.51 ||
          !safe(cells[n], c)
        )
          continue;
        if (outside && abs(c.x - outside.x) < 6.4 && abs(c.z - outside.z) < 5.4)
          continue;
        queue[tail++] = m;
        prev[m] = n;
      }
    }
    if (prev[goal] < 0) return [];
    const raw = [];
    for (let n = goal; n !== start; n = prev[n]) raw.push(cells[n]);
    raw.push(cells[start]);
    // Never smooth a corner through a wall or back across a known line of fire.
    const route = [];
    let a = from;
    for (let i = raw.length - 1; i >= 0; ) {
      let j = 0;
      while (j < i && (!safe(a, raw[j]) || !clear(s, a, raw[j], 0.35))) j++;
      if (!clear(s, a, raw[j], 0.31)) return [];
      a = raw[j];
      route.push(a);
      i = j - 1;
    }
    return route;
  }
  function refuge(s, v, plan) {
    const danger = plan.threats,
      home = plan.home;
    const candidates = [];
    if (v.f) {
      for (const x of [-8, 8, -4, 4])
        for (const z of [-78, -84]) candidates.push(point(v, x, z));
    } else {
      for (const h of hamlets[s.level].houses) {
        if (h.side !== home.side || h.k === home.k) continue;
        for (const x of [-2.5, 2.5])
          for (const z of [-3.5, 3.5]) {
            const p = point(v, h.x + x, h.z + z);
            p.cost =
              (h.target ? 14 : 0) +
              (s.bots.some(
                (b) =>
                  b !== v &&
                  b.hp &&
                  b.type === "vip" &&
                  distance(b.protection?.goal || b, p) < 10,
              )
                ? 32
                : 0);
            candidates.push(p);
          }
      }
    }
    // A concealed corner away from the contact and other principals.
    const score = (p) =>
      (p.cost || 0) +
      distance(p, v) * 0.38 -
      min(18, ...danger.map((q) => distance(q, p))) +
      (danger.some((q) => clear(s, q, p, 0)) ? 12 : 0) +
      (distance(v, p) < 3 ? 30 : 0);
    candidates.sort((a, b) => score(a) - score(b));
    for (const avoid of [danger, []])
      for (const p of candidates) {
        const route = path(s, v, p, avoid);
        if (!route.length) continue;
        plan.route = route;
        plan.goal = route[route.length - 1];
        plan.recheck = s.t + 1.6;
        plan.known = danger.slice();
        plan.progress = point(v);
        plan.stuckAt = s.t + 2;
        return true;
      }
    return false;
  }
  function flank(s, g, plan) {
    const h = plan.home;
    if (!h) return [];
    const a = (round(bearing(h, plan.threats[0]) / (PI / 2)) * PI) / 2;
    // Leave through a different door, then stay outside round the corner.
    for (const sign of [-1, 1]) {
      const exit = offset(h, a + (sign * PI) / 2, 7.5),
        corner = offset(exit, a, 7);
      const approach = path(s, g, exit),
        lane = path(s, exit, corner, [], h);
      if (approach.length && lane.length) return approach.concat(lane);
    }
    return [];
  }
  function advance(s, b, p, speed, dt, look) {
    if (!p) return;
    const d = distance(b, p),
      x = p.x - b.x,
      z = p.z - b.z;
    if (look || d > 0.08) turn(b, (look || p).x, (look || p).z, dt * 2);
    if (d < 0.055) return;
    if (!b.f && ray(s, b, x, z, min(1, 1.3 / d), 0.31) < min(1, 1.3 / d)) {
      hamlets[s.level].leaves.forEach((door, i) => {
        if (
          !s.doors[i] &&
          distance(b, door) < 1.85 &&
          clearance(b, p, door) < 1.2 &&
          clear(s, b, door, 0)
        )
          swing(s, i, true);
      });
    }
    const k = min(1, (speed * dt * sizeOf(b)) / d);
    // Distant guards think less often. Subdivide long diagonal steps so
    // sliding along one axis cannot snag a shoulder on the door jamb.
    const steps = Math.ceil((d * k) / 0.11);
    for (let i = 0; i < steps; i++)
      move(s, b, (x * k) / steps, (z * k) / steps);
  }
  function trim(route, b) {
    while (route.length && distance(b, route[0]) < 0.09) route.shift();
  }
  function station(s, v, a, r) {
    // Slide the post around a corner instead of stacking guards on the VIP.
    let best = point(v),
      score = 0;
    const h = v.protection.phase === "hold" && building(s.level, v);
    for (const delta of [0, 0.48, -0.48, 0.96, -0.96, 1.56, -1.56]) {
      const reach = max(
        0,
        ray(
          s,
          v,
          sin(a + delta),
          -cos(a + delta),
          r + 0.05,
          0.34,
          v.protection.phase !== "hold",
        ) - 0.05,
      );
      const post = offset(v, a + delta, reach);
      if (h && (abs(post.x - h.x) > 5.45 || abs(post.z - h.z) > 4.45)) continue;
      const value = reach * (1 - abs(delta) * 0.48);
      if (value > score) {
        score = value;
        best = post;
        if (!delta && reach >= r - 0.01) break;
      }
    }
    return best;
  }
  function assign(s, v, team) {
    const plan = v.protection;
    const remaining = team.slice();
    const screen = station(s, v, bearing(v, plan.threats[0]), 1.12);
    for (const role of ["screen", "guide", "cover", "flank"]) {
      if (!remaining.length) break;
      remaining.sort((a, b) => distance(a, screen) - distance(b, screen));
      const g = remaining.find((g) => g.duty?.role === role) || remaining[0];
      remaining.splice(remaining.indexOf(g), 1);
      if (g.duty?.role !== role) {
        g.duty = { role };
        if (role === "flank") {
          g.duty.detour = flank(s, g, plan);
          g.duty.returnAt = s.t + 7;
        }
      }
      delete g.plan;
      delete g.song;
    }
    if (plan.count > team.length && team.length) plan.order = "replace";
    plan.count = team.length;
  }
  function guard(s, b, v, dt, target) {
    const d = b.duty,
      plan = v?.protection;
    if (!d || !v?.hp || !plan) return false;
    const danger = plan.threats[0],
      a = bearing(v, danger);
    let goal,
      look = target;
    if (d.detour?.length && s.t < d.returnAt && plan.phase !== "hold") {
      trim(d.detour, b);
      if (d.detour.length) {
        advance(s, b, d.detour[0], 4.3, dt, look);
        return true;
      }
    }
    const next = plan.route[0];
    if (
      d.role === "flank" &&
      !v.f &&
      s.t < d.returnAt &&
      plan.phase !== "hold"
    ) {
      const watch = target || danger;
      turn(b, watch.x, watch.z, dt * 2);
      return true;
    }
    if (d.role === "screen") goal = station(s, v, a, 1.14);
    if (d.role === "guide")
      goal = next
        ? station(s, v, bearing(v, next), min(2.1, distance(v, next)))
        : station(s, v, a - 1.6, 2.55);
    if (d.role === "cover")
      goal = station(
        s,
        v,
        plan.cross ? bearing(v, plan.threats[1]) : a + 1.12,
        2.55,
      );
    if (d.role === "flank") goal = station(s, v, a - 2.8, 2.85);
    if (
      plan.phase === "hold" &&
      !v.f &&
      (d.role === "flank" || (d.role === "cover" && !plan.cross))
    ) {
      const room = building(s.level, v);
      if (room) {
        const side = d.role === "flank" ? 1 : -1;
        goal = point(
          v,
          room.x + side * 2.15,
          room.z + (v.z > room.z ? -1.35 : 1.35),
        );
        if (!look && distance(b, goal) < 0.25)
          look = point(v, room.x + side * 6, room.z);
      }
    }
    if (d.role === "guide" && plan.entry) {
      const { post, i } = plan.entry,
        door = hamlets[s.level].leaves[i];
      goal = post;
      if (distance(b, post) < 0.4) {
        look = target || door;
        if (!plan.entry.done && plan.entry.ready) {
          if (s.doors[i]) swing(s, i, false);
          if (!s.doors[i]) plan.entry.done = true;
        }
      }
    }
    if (
      !look &&
      b.noise?.until > s.t &&
      ["step", "light", "lure", "bark"].includes(b.noise.reason)
    )
      look = b.noise;
    if (!look) {
      const watch = d.role === "cover" && plan.cross ? plan.threats[1] : danger;
      if (s.t - watch.at < 4 || d.role === "screen") look = watch;
      else if (distance(b, goal) < 0.25)
        look = offset(b, bearing(v, goal) + 0.77 * sin(s.t * 1.6), 2);
    }
    if (clear(s, b, goal, 0.31)) {
      delete d.route;
      delete d.check;
    } else {
      if (!(d.check > s.t)) {
        d.route = path(s, b, goal);
        d.check = s.t + 0.65;
      }
      if (d.route) {
        trim(d.route, b);
        goal = d.route[0] || goal;
      }
    }
    advance(s, b, goal, 4.55, dt, look);
    return true;
  }
  function lieDown(s, v) {
    // Put both head and feet on clear floor.
    for (let i = 0; i < 8; i++) {
      const a = v.a + (i * PI) / 8;
      if (
        clear(s, v, offset(v, a, 1.05), 0.24) &&
        clear(s, v, offset(v, a, -0.9), 0.24)
      ) {
        v.a = a;
        break;
      }
    }
  }
  function secureEntrance(s, v, team, plan) {
    if (v.f || !team.length || plan.entry?.done) return;
    const h = building(s.level, v);
    if (!h) return;
    if (!plan.entry) {
      let nearest = Infinity;
      hamlets[s.level].leaves.forEach((door, i) => {
        if (
          !s.doors[i] ||
          distance(door, h) > 6.1 ||
          distance(door, v) >= nearest
        )
          return;
        const post = offset(door, bearing(door, h), 1.04);
        if (!clear(s, post, door)) return;
        plan.entry = { i, post };
        nearest = distance(door, v);
      });
    }
    if (plan.entry)
      plan.entry.ready = team.every((g) => building(s.level, g) === h);
  }
  function order(s, team, plan) {
    if (!plan.order) return;
    const role = {
      down: "screen",
      escort: "guide",
      flank: "flank",
      hold: "guide",
      replace: "screen",
      crossfire: "cover",
    }[plan.order];
    const speaker = team.find((g) => g.duty.role === role) || team[0];
    if (speaker && say(s, speaker, plan.order)) delete plan.order;
  }
  function update(s, dt, players, leaders) {
    const teams = new Map();
    for (const b of s.bots)
      if (b.escort && b.hp) {
        const v = leaders.get(b.escort);
        if (!v?.hp || v.f !== b.f) {
          delete b.duty;
          continue;
        }
        if (!teams.has(v)) teams.set(v, []);
        teams.get(v).push(b);
      }
    for (const v of leaders.values()) {
      if (v.type !== "vip" || !v.hp) continue;
      let plan = v.protection;
      const team = teams.get(v) || [];
      if (!team.length && !plan) continue;
      const threats = plan?.threats || [];
      let fresh = false;
      function report(p) {
        const index = threats.findIndex((q) => q.id === p.id);
        if (index >= 0) threats.splice(index, 1);
        threats.push(p);
        fresh = true;
      }
      for (const g of team)
        if (g.contact) {
          if (s.t - g.contact.at < 1) report(g.contact);
          delete g.contact;
        }
      if (!plan)
        for (const p of players) {
          if (!p.hp || p.trip || p.f !== v.f) continue;
          const d = distance(p, v);
          if (
            d < 10 &&
            (d < 1.6 || cos(bearing(v, p) - v.a) > 0.46) &&
            unobstructed(s, v, p)
          )
            report({ ...point(p), id: p.id, at: s.t });
        }
      if (!plan && !fresh) continue;
      threats.sort(
        (a, b) =>
          (s.t - a.at > 2) - (s.t - b.at > 2) ||
          distance(a, v) - distance(b, v),
      );
      for (let i = threats.length - 1; i > 0; i--)
        if (s.t - threats[i].at > 3) threats.splice(i, 1);
      if (!plan) {
        const h = building(s.level, v);
        if (!v.f && (!h || h.k >= 6)) continue;
        plan = v.protection = {
          phase: "down",
          since: s.t,
          order: "down",
          threats,
          route: [],
          home: h ? { ...point(v, h.x, h.z), side: h.side, k: h.k } : null,
        };
        emit(s, "help", v);
        delete v.via;
        lieDown(s, v);
        refuge(s, v, plan);
      }
      if (plan.count !== team.length) assign(s, v, team);
      const cross =
        threats.length > 1 &&
        cos(bearing(v, threats[0]) - bearing(v, threats[1])) < -0.35;
      if (cross && !plan.cross && !plan.order) plan.order = "crossfire";
      plan.cross = cross;
      if (plan.phase === "down") {
        if (s.t - plan.since > 1.55 && !plan.order && !plan.announced) {
          plan.order = plan.cross
            ? "crossfire"
            : team.some((g) => g.duty.detour?.length)
              ? "flank"
              : "screen";
          plan.announced = true;
        }
        if (s.t - plan.since > 2.65) {
          plan.phase = "run";
          plan.since = s.t;
          plan.order = "escort";
          plan.stuckAt = s.t + 2;
        }
      }
      if (plan.phase === "run") {
        trim(plan.route, v);
        if (
          (plan.changes || 0) < 3 &&
          s.t >= plan.recheck &&
          plan.route.length &&
          threats.some(
            (q) =>
              s.t - q.at < 3 &&
              distance(v, q) > 1.2 &&
              !plan.known.some((p) => p.id === q.id && distance(p, q) < 1.25) &&
              (clearance(v, plan.route[0], q) < 2.3 ||
                (plan.route[1] &&
                  clearance(plan.route[0], plan.route[1], q) < 2.3)),
          )
        ) {
          const old = plan.route[0];
          if (refuge(s, v, plan) && distance(old, plan.route[0]) > 1) {
            plan.changes = (plan.changes || 0) + 1;
            plan.order = "reroute";
          }
        }
        if (distance(plan.progress || v, v) > 0.35) {
          plan.progress = point(v);
          plan.stuckAt = s.t + 2;
        }
        // A newly restored prop or a blocked corner must not leave the
        // escort running against a wall. Retry from the actual position.
        if (plan.route.length && s.t > plan.stuckAt) {
          if (!plan.retried && refuge(s, v, plan)) {
            plan.retried = true;
            plan.order = "reroute";
          } else plan.route = [];
        }
        if (!plan.route.length) {
          plan.phase = "hold";
          lieDown(s, v);
          plan.order = "hold";
        }
      }
      if (
        plan.phase === "hold" &&
        !v.f &&
        !plan.entry?.done &&
        !(plan.inspect > s.t)
      ) {
        secureEntrance(s, v, team, plan);
        plan.inspect = s.t + 0.4;
      }
      v.fleeing = plan.phase === "run";
      v.duck = max(0, min(1, (v.duck || 0) + dt * (v.fleeing ? -2.65 : 2.65)));
      if (v.fleeing && !v.duck) advance(s, v, plan.route[0], 3.54, dt);
      order(s, team, plan);
    }
  }
  return { guard, update };
}
