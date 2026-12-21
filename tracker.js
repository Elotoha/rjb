// Take one snapshot per pulse. Never retain references to live actors.
export function signals(state) {
  return [
    ...state.bots.filter((b) => b.hp && b.type === "vip"),
    ...state.items.filter((v) => v.kind === "fragment"),
  ].map(({ x, z, f }) => ({ x, z, f }));
}

export function relative(signal, p, yaw) {
  const dx = signal.x - p.x,
    dz = signal.z - p.z;
  return {
    x: Math.cos(yaw) * dx + Math.sin(yaw) * dz,
    y: Math.cos(yaw) * dz - Math.sin(yaw) * dx,
    vertical: Math.sign(signal.f - p.f),
  };
}

export function tracker(canvas) {
  const c = canvas.getContext("2d");
  let next = -1,
    frame = -1,
    echoes = [],
    floor = -1;
  function reset() {
    next = frame = -1;
  }
  function update(s, p, yaw) {
    if (s.t < frame && s.t > frame - 0.09 && floor === p.f) return;
    frame = s.t + 0.06;
    if (s.t >= next || floor !== p.f || s.t < next - 1.6) {
      next = s.t + 1.6;
      echoes = signals(s);
      floor = p.f;
    }
    const phase = 1 - (next - s.t) / 1.6;
    c.setTransform(1, 0, 0, 1, 128, 128);
    c.fillStyle = "#031715";
    c.fillRect(-128, -128, 256, 256);
    function ring(r, color, width) {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    for (const r of [36, 72, 108]) ring(r, "#195449", 1.5);
    c.fillStyle = "#337868";
    for (let i = 0; i < 36; i++) {
      c.fillRect(-1, -114, 2, i % 9 === 0 ? 13 : 5);
      c.rotate(Math.PI / 18);
    }
    ring(108 * phase, "rgba(92,255,190," + (1 - phase) + ")", 3);
    const points = echoes.map((e) => relative(e, p, yaw));
    const span = Math.max(12, ...points.map((a) => Math.hypot(a.x, a.y)));
    for (const { x, y, vertical } of points) {
      // Compress long distances while keeping both bearing and distance order.
      const distance = Math.hypot(x, y);
      const scale = 96 / Math.sqrt(span * Math.max(distance, 0.01));
      c.save();
      c.translate(x * scale, y * scale);
      c.shadowBlur = 10;
      c.shadowColor = "#ffba38";
      c.fillStyle = "#ffdc70";
      c.strokeStyle = "#162018";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, -11);
      c.lineTo(10, 0);
      c.lineTo(0, 11);
      c.lineTo(-10, 0);
      c.closePath();
      c.stroke();
      c.fill();
      if (vertical) {
        c.scale(1, vertical);
        c.shadowBlur = 0;
        c.beginPath();
        c.moveTo(-12, 13);
        c.lineTo(0, 25);
        c.lineTo(12, 13);
        c.lineWidth = 9;
        c.stroke();
        c.strokeStyle = "#faffde";
        c.lineWidth = 5;
        c.stroke();
      }
      c.restore();
    }
    return true;
  }
  return { reset, update };
}
