// Unconfirmed contacts. A patrol can exchange an observed point, never
// a player reference. All timers use simulation time and survive a save.
import { hamlets } from "./village.js";
const { sin, cos, atan2, hypot, min, max } = Math;
const gap = (a, b) => (a.f === b.f ? hypot(a.x - b.x, a.z - b.z) : Infinity);
const bearing = (a, b) => atan2(b.x - a.x, a.z - b.z);
const point = (b) => ({ x: b.x, z: b.z, f: b.f });
const patrol = (b) => b.weapon && !b.escort && b.type !== "tower";
const faint = (n) => ["light", "lure", "step", "glimpse"].includes(n);
export function createVigilance({
  turn,
  ray,
  move,
  coverDoor,
  swing,
  say,
  emit,
}) {
  // Only a reported casualty changes the way later patrols cross the area.
  function remember(s, body) {
    const areas = (s.incidents ??= []);
    const near = areas.find((a) => gap(a, body) < 5);
    const data = { ...point(body), until: s.t + 180, reported: s.t };
    if (near) Object.assign(near, data);
    else areas.push(data);
  }
  function area(s, b) {
    if (!patrol(b)) return;
    if (!b.wary && !s.incidents?.length) return;
    if (b.areaScan > s.t) return;
    b.areaScan = s.t + 0.6;
    const site = s.incidents?.find((a) => a.until > s.t && gap(a, b) < 8);
    if (!site) {
      delete b.wary;
      return;
    }
    b.wary = true;
    delete b.song;
    if (
      b.alert ||
      b.plan ||
      b.probe ||
      b.noise?.until > s.t ||
      b.watch ||
      s.t - site.reported < 20 ||
      b.pauseScan > s.t
    )
      return;
    b.pauseScan = s.t + 14 + Math.random() * 12;
    b.checkSite = { ...point(site), until: s.t + 1.6 };
    if (!site.mentioned && say(s, b, "missing")) site.mentioned = true;
  }
  function cancel(b) {
    delete b.probe;
    delete b.unlit;
    delete b.listening;
    delete b.checkSite;
  }
  function recruit(s, b, spot) {
    let partner,
      best = 7.5;
    for (const g of s.bots) {
      if (
        g === b ||
        !g.hp ||
        !patrol(g) ||
        g.trip ||
        g.tiny ||
        g.panic ||
        g.fear ||
        g.watch ||
        g.alert ||
        g.plan ||
        g.probe ||
        g.restUntil > s.t
      )
        continue;
      if (g.noise?.until > s.t && !faint(g.noise.reason)) continue;
      const d = gap(g, b);
      if (d < best && ray(s, b, g.x - b.x, g.z - b.z, 1) >= 1) {
        partner = g;
        best = d;
      }
    }
    if (!partner) return;
    // Without a doorway, take the best side angle accessible from here.
    let post = coverDoor(s, partner, spot);
    if (!post) {
      let reach = 0;
      for (const sign of [-1, 1]) {
        const a = bearing(partner, spot) + sign * 1.35;
        const d = ray(s, partner, sin(a), -cos(a), 2.6, 0.37) - 0.08;
        if (d > reach) {
          post = {
            x: partner.x + d * sin(a),
            z: partner.z - d * cos(a),
            faceX: spot.x,
            faceZ: spot.z,
          };
          reach = d;
        }
      }
    }
    delete partner.song;
    partner.quietUntil = s.t + 28;
    partner.probe = {
      spot,
      post: post || { ...point(partner), faceX: spot.x, faceZ: spot.z },
      partner: b.id,
      reply: s.t + 1.65,
      moveAt: s.t + 1.15,
      end: s.t + 17 + Math.random() * 5,
    };
    return partner;
  }
  function start(s, b, n) {
    const spot = { x: n.x, z: n.z, f: b.f };
    const partner = recruit(s, b, spot);
    const off = s.t + 0.78 + Math.random() * 0.35;
    const resume = off + 2 + Math.random() * 2;
    b.probe = { spot, off, resume, end: resume + 5.6, partner: partner?.id };
    b.quietUntil = s.t + 20;
    delete b.song;
    delete b.via;
    const spoke = say(s, b, partner ? "listen" : b.wary ? "again" : "alone");
    if (partner && !spoke) delete partner.probe.reply;
  }
  function look(b, p, dt, yaw = 0) {
    const a = bearing(b, p) + yaw;
    turn(b, b.x + sin(a), b.z - cos(a), dt * 0.82);
  }
  function walk(s, b, goal, dt, speed) {
    const dx = goal.x - b.x,
      dz = goal.z - b.z,
      d = hypot(dx, dz);
    if (d < 0.16) return;
    turn(b, goal.x, goal.z, dt);
    const step = min(
      d,
      dt * speed * max(0, cos(bearing(b, goal) - b.a)),
      max(0, ray(s, b, dx / d, dz / d, d, 0.31) - 0.035),
    );
    move(s, b, (step * dx) / d, (step * dz) / d);
  }
  function inspect(s, b, q, dt) {
    const spot = q.spot;
    if (s.t < q.resume) {
      const dark = s.t >= q.off;
      if (dark && !b.unlit) emit(s, "switch", b);
      b.unlit = dark;
      b.listening = dark;
      look(
        b,
        spot,
        dt,
        dark ? 0.08 * sin(s.t * 2) : 0.28 * sin((q.off - s.t) * 6),
      );
      return;
    }
    if (b.unlit) emit(s, "switch", b);
    delete b.unlit;
    delete b.listening;
    const dx = spot.x - b.x,
      dz = spot.z - b.z,
      d = hypot(dx, dz);
    // Test the actual door on the approach. No opening through other walls.
    if (
      !b.f &&
      d > 0.2 &&
      ray(s, b, dx, dz, 1) < ray(s, b, dx, dz, 1, 0, true)
    ) {
      const i = hamlets[s.level].leaves.findIndex(
        (door, i) =>
          !s.doors[i] &&
          gap(door, b) < 1.55 &&
          (door.x - b.x) * dx + (door.z - b.z) * dz > 0 &&
          Math.abs((door.x - b.x) * dz - (door.z - b.z) * dx) <
            (d * door.width) / 2 &&
          ray(s, b, door.x - b.x, door.z - b.z, 1, 0, true) >= 1,
      );
      if (i >= 0) {
        if (!q.handle) {
          emit(s, "handle", hamlets[s.level].leaves[i]);
          q.handle = s.t + 0.62;
        }
        if (s.t >= q.handle) swing(s, i, true);
        else turn(b, spot.x, spot.z, dt);
        return;
      }
    }
    if (d > 0.8 && ray(s, b, dx, dz, 1, 0.31) * d > 0.22)
      walk(s, b, spot, dt, 1.3);
    else look(b, spot, dt, 0.93 * sin((s.t - q.resume) * 1.8));
  }
  function waitBehind(s, b, q, dt) {
    const { post } = q;
    if (q.reply && s.t >= q.reply) {
      const leader = s.bots.find((g) => g.id === q.partner);
      if (leader?.hp && leader.probe?.partner === b.id && !leader.alert)
        say(s, b, "answer");
      delete q.reply;
    }
    if (s.t < q.moveAt) look(b, q.spot, dt);
    else if (hypot(post.x - b.x, post.z - b.z) > 0.19)
      walk(s, b, post, dt, 1.52);
    else {
      if (!b.unlit) emit(s, "switch", b);
      b.unlit = b.listening = true;
      look(b, { x: post.faceX, z: post.faceZ }, dt, 0.19 * sin(s.t * 1.32));
    }
  }
  // Returns true only while this behaviour owns movement. A confirmed
  // target, a wound, a body report, a dog warning or a gunshot preempts it.
  function react(s, b, dt) {
    if (!patrol(b)) return false;
    const n = b.noise?.until > s.t ? b.noise : null;
    if (
      b.alert ||
      b.plan ||
      b.watch ||
      b.panic ||
      b.fear ||
      b.tiny ||
      (n && !faint(n.reason))
    ) {
      cancel(b);
      return false;
    }
    if (!b.probe && n && !(b.restUntil > s.t)) start(s, b, n);
    const q = b.probe;
    if (!q) {
      if (b.checkSite?.until > s.t) {
        look(b, b.checkSite, dt, 0.85 * sin((b.checkSite.until - s.t) * 3.2));
        return true;
      }
      return false;
    }
    if (s.t >= q.end) {
      cancel(b);
      b.restUntil = s.t + 4;
      b.wait = 0;
      return false;
    }
    if (q.post) {
      // A sentry stays put but can turn towards new footsteps behind him.
      if (
        n &&
        n.when > q.moveAt &&
        s.t - n.when < 1.15 &&
        hypot(b.x - n.x, b.z - n.z) < 5
      )
        look(b, n, dt);
      else waitBehind(s, b, q, dt);
    } else {
      if (n && n.when > q.off && hypot(n.x - q.spot.x, n.z - q.spot.z) > 0.85) {
        q.spot = { x: n.x, z: n.z, f: b.f };
        if (!q.followed) {
          q.followed = true;
          q.resume = min(q.resume, s.t + 0.45);
          say(s, b, "again");
        }
      }
      inspect(s, b, q, dt);
    }
    return true;
  }
  return { remember, area, react, cancel };
}
