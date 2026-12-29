// An independent ray rendered from a deforming surface. Local X points forward,
// Y spans the fins and Z curls the tips. Bank in 3D before projecting to canvas.
window.SkyRay = (function () {
  const { cos, sin, abs, pow, PI } = Math;
  function draw(ctx, x, y, span, angle, bank, phase, alpha) {
    if (span < 2 || alpha < 0.003) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(span / 2, span / 2);
    ctx.globalAlpha = alpha;
    const scale = 2 / span,
      roll = cos(bank),
      lean = sin(bank);
    // Root motion leads the tips, with the trailing edge lagging the leading edge.
    function surface(side, u, v) {
      const bend = phase - u * 2.65 - v * 0.82;
      const reach = u * (1 - 0.12 * pow(sin(bend), 2) * u);
      const lateral = side * reach;
      const lead = 0.46 - 0.78 * pow(u, 1.8) + 0.095 * sin(PI * u);
      const chord = (1 - u) * (0.98 - 0.31 * sin(PI * u));
      const rise =
        pow(u, 1.52) * 0.59 * sin(bend) + 0.14 * sin(v * PI) * (1 - u);
      const a = lead - chord * v;
      const z = rise * roll + lateral * lean;
      const k = 3.2 / (3.2 - z * 0.65);
      return [(a + 0.18 * z) * k, (lateral * roll - rise * lean) * k];
    }
    function ribbon(points, ink, weight, fill) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (ink) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = weight;
        ctx.stroke();
      }
    }
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const tail = [];
    for (let i = 0; i <= 22; i++) {
      const u = i / 22;
      tail.push([
        -0.38 - u * 1.39,
        0.13 * u * sin(phase - u * 4) + 0.24 * u * u * sin(phase * 0.72),
      ]);
    }
    ribbon(tail, "#fbd482", 1.2 * scale);
    const first = lean > 0 ? -1 : 1;
    for (const side of [first, -first]) {
      const edge = (v, n = 24) =>
        Array.from({ length: n + 1 }, (_, i) => surface(side, i / n, v));
      const lead = edge(0),
        back = edge(1);
      const color = ctx.createLinearGradient(0, 0, ...lead[lead.length - 1]);
      color.addColorStop(0, "#142456");
      color.addColorStop(0.38, "#254884");
      color.addColorStop(0.77, side === first ? "#5074be" : "#395eb2");
      color.addColorStop(1, "#ffd187");
      ribbon([...lead, ...back.slice().reverse()], null, 0, color);
      const ridge = edge(0.09);
      ribbon([...lead, ...ridge.reverse()], null, 0, "#90d8ff50");
      for (const v of [0.23, 0.34, 0.68, 0.82]) {
        ribbon(edge(v, 14), "#b0e3ff44", 0.55 * scale);
      }
      ribbon(lead, "#ffefbc", 1.1 * scale);
      ribbon(back, "#ffbd6c", 0.9 * scale);
      // Paired cephalic fins curl in from either side of the mouth.
      const a = surface(side, 0.055, 0),
        b = surface(side, 0.23, 0.16);
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.quadraticCurveTo(0.59, side * 0.09 * roll, 0.61, side * 0.21 * roll);
      ctx.quadraticCurveTo(0.52, side * 0.13 * roll, ...b);
      ctx.fillStyle = "#284081";
      ctx.fill();
      ctx.strokeStyle = "#ffe1a0";
      ctx.stroke();
      if (span > 44) {
        const dots = [0.08, 0.21, 0.31, 0.44, 0.54, 0.67, 0.77].map((u, i) =>
          surface(side, u, 0.5 + 0.16 * sin(i * 6.94 + side)),
        );
        ribbon(dots, "#78efffc9", 0.55 * scale);
        for (const pt of dots) {
          ctx.fillStyle = "#e4fbff";
          ctx.beginPath();
          ctx.arc(...pt, 1.15 * scale, 0, 2 * PI);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  return draw;
})();
