type Point = { x: number; y: number; time: number; distance: number };

const spacing = 4;
const lifetime = 1500;
const maxPoints = 360;
const colors = ["#bf92ff", "#7acaff", "#57ffcb", "#ffe39a", "#ff96b9"];

// Stamp a soft glow along the path without blurring the whole viewport.
function glow(color: string) {
  const stamp = document.createElement("canvas");
  stamp.width = stamp.height = 96;
  const ctx = stamp.getContext("2d")!;
  const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.38, color + "63");
  gradient.addColorStop(1, color + "00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  return stamp;
}

export function createTrail(canvas: HTMLCanvasElement, simple: boolean) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  const glows = simple ? [] : colors.map(glow);
  const points: Point[] = [];
  let frame = 0;
  let tip: Point | undefined;

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    tip = undefined;
    points.length = 0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function move(x: number, y: number) {
    const time = performance.now();
    if (!tip) {
      const scale = simple ? 1 : Math.min(devicePixelRatio, 1.5);
      const width = Math.round(innerWidth * scale);
      const height = Math.round(innerHeight * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.lineJoin = "round";

      tip = { x, y, time, distance: 0 };
      return;
    }
    const dx = x - tip.x;
    const dy = y - tip.y;
    const length = Math.hypot(dx, dy);
    if (!length) return;

    // Sample by distance so fast swipes and slow movements have the same pitch.
    const distance = tip.distance + length;
    const elapsed = Math.min(time - tip.time, 50);
    if (!points.length) points.push({ ...tip, time: time - elapsed });
    for (
      let d = points[points.length - 1].distance + spacing;
      d < distance;
      d += spacing
    ) {
      const f = (distance - d) / length;
      points.push({
        x: x - dx * f,
        y: y - dy * f,
        time: time - elapsed * f,
        distance: d,
      });
    }
    tip = { x, y, time, distance };
    if (points.length > maxPoints) points.splice(0, points.length - maxPoints);
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    frame = 0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    while (points.length && now - points[0].time > lifetime) points.shift();
    if (!points.length || !tip) return;
    points.push(tip);
    if (!simple) drawSmoke(ctx, points, glows, now);
    drawHelix(ctx, points, now);
    points.pop();
    if (simple && now - tip.time > 550) points.length = 0;
    else frame = requestAnimationFrame(draw);
  }

  return { move, reset };
}

function drawSmoke(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  glows: HTMLCanvasElement[],
  now: number,
) {
  ctx.globalCompositeOperation = "lighter";
  // Batch the wisps in short spans, carrying their endpoints into the next span.
  const ends = new Float32Array(26);
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const age = Math.max(0, now - p.time) / lifetime;
    const fade = (1 - age) ** 2 * Math.min(1, age * 12);
    const shade = p.distance / 170;
    const index = Math.floor(shade) % colors.length;
    const next = (index + 1) % colors.length;
    const mix = shade % 1;
    const spread = Math.sqrt(age);
    const angle = p.distance / 81;
    const sx = spread * Math.sin(angle),
      sy = spread * Math.cos(angle);

    // Nearby filaments bend through the same ripples as the smoke rises.
    for (let j = 0; j < ends.length; j += 2) {
      const offset = (j - 12) * 3.8 + Math.sin(j * 2) * 3;
      let x = p.x + offset * sx;
      let y = p.y + offset * sy - age * 42;
      for (let size = 46; size > 10; size /= 2) {
        x += spread * size * Math.sin(y / size + age * 5);
        y += spread * size * Math.cos(x / size - age * 4);
      }
      if (i) {
        ctx.moveTo(ends[j], ends[j + 1]);
        ctx.lineTo(x, y);
      }
      ends[j] = x;
      ends[j + 1] = y;
      if (j === 12 && Math.floor(p.distance / spacing) % 2 === 0) {
        const r = 46 + 42 * age;
        ctx.globalAlpha = fade * 0.14 * (1 - mix);
        ctx.drawImage(glows[index], x - r, y - r, r * 2, r * 2);
        ctx.globalAlpha = fade * 0.14 * mix;
        ctx.drawImage(glows[next], x - r, y - r, r * 2, r * 2);
      }
    }
    if (Math.floor(p.distance / spacing) % 8 === 0 || i === points.length - 1) {
      ctx.lineWidth = 6;
      ctx.globalAlpha = fade * 0.13;
      ctx.strokeStyle = colors[mix < 0.5 ? index : next];
      ctx.stroke();
      ctx.lineWidth = 1.25;
      ctx.globalAlpha = fade * 0.14;
      ctx.strokeStyle = "#e3eaff";
      ctx.stroke();
      ctx.beginPath();
    }
  }
}

function drawHelix(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  now: number,
) {
  const tip = points[points.length - 1];
  ctx.globalCompositeOperation = "source-over";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    for (let i = points.length - 2; i >= 0; i--) {
      const p = points[i];
      const distance = tip.distance - p.distance;
      const fade = Math.max(
        0,
        Math.min(1, (550 - (now - p.time)) / 220, (520 - distance) / 180),
      );
      // Offset both lines perpendicular to the local mouse direction.
      const a = points[Math.max(0, i - 2)];
      const b = points[Math.min(points.length - 1, i + 2)];
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const wave =
        (side * 6.5 * Math.sin((distance * Math.PI) / 40)) /
        (Math.hypot(dx, dy) || 1);
      const x = p.x - dy * wave,
        y = p.y + dx * wave;
      ctx.lineTo(x, y);
      if (fade < 1 || i === 0) {
        ctx.globalAlpha = fade;
        ctx.strokeStyle = "#9862ff32";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = side === 1 ? "#b99aff" : "#f8f6ff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        if (!fade) break;
        ctx.beginPath();
        ctx.moveTo(x, y);
      }
    }
  }
}
