/* Paper style for Node Visualizer.
   Cut-paper skyline: layered sheets, dark cut edges, fibre, and printed marks.
   The papercraft notes informed the material rules. This scene keeps the sky,
   water, boat, ducks, and banner that the visualizer already uses. */
(function () {
  const PALETTES = {
    twilight: {
      sun: false,
      stars: 1,
      sky: ["#1a2740", "#243656", "#31486a"],
      haze: "rgba(70, 96, 130, 0.18)",
      cloud: ["#3d5270", "#516784"],
      far: "#2a3d58",
      mid: ["#3a4e68", "#33465e", "#415872"],
      near: ["#4a3d34", "#3f342e", "#56463a"],
      shade: "#2a211c",
      edge: "#2b1a12",
      lit: "#f3e2c4",
      idle: "#2c241e",
      water: ["#1c3348", "#122433"],
      shore: "#d7c4a4",
      moon: ["#f4ead2", "#e2d3b4"],
      sunFace: ["#f0c27a", "#e0a45a"],
      star: "#f6efe2",
      windowWarm: "#f0c98a",
      boat: ["#efe2c8", "#c45c48", "#3d6d8a"],
      duck: ["#f7f1e4", "#e7dcc8", "#e08a32"],
      mallard: ["#e0a03a", "#1f7a45", "#e2b23a"],
      banner: "#f3e6cc",
      ink: "#3a2a22",
      ufo: ["#d7c4a8", "#8aa0b4", "#f0c36a"],
      scrap: ["#f0c36a", "#7eb7d6", "#f6efe2", "#e08a6a"],
    },
    dawn: {
      sun: true,
      stars: 0.15,
      sky: ["#f0c2b0", "#f3d2b4", "#f7e4cc"],
      haze: "rgba(232, 168, 140, 0.2)",
      cloud: ["#f6e2d4", "#fff4ea"],
      far: "#c9a090",
      mid: ["#d7b09a", "#c9a08c", "#e0bba6"],
      near: ["#c4846a", "#b5745c", "#d09278"],
      shade: "#8a5648",
      edge: "#5a342c",
      lit: "#fff6ea",
      idle: "#8a6558",
      water: ["#d7b8b0", "#c4a098"],
      shore: "#f0dcc8",
      moon: ["#f7efe0", "#eadcc4"],
      sunFace: ["#f6d08a", "#efb86a"],
      star: "#fff8ee",
      windowWarm: "#f2c27a",
      boat: ["#fff4e4", "#d4654e", "#4d7c96"],
      duck: ["#fffaf2", "#f0e6d6", "#e08a32"],
      mallard: ["#e0a03a", "#1f7a45", "#e2b23a"],
      banner: "#fff4e6",
      ink: "#4a322c",
      ufo: ["#f0dcc8", "#9bb4c4", "#e0a45a"],
      scrap: ["#efb86a", "#7eb7d6", "#fff6ea", "#e08a6a"],
    },
    daylight: {
      sun: true,
      stars: 0,
      sky: ["#8eb8d4", "#b7d4e6", "#d7e8f2"],
      haze: "rgba(180, 210, 226, 0.22)",
      cloud: ["#f4f7f8", "#ffffff"],
      far: "#8aa4b4",
      mid: ["#c4b49a", "#b7a68c", "#d0c2aa"],
      near: ["#c47858", "#b56a4c", "#d08868"],
      shade: "#8a5a44",
      edge: "#4a3228",
      lit: "#fff8ee",
      idle: "#8a7864",
      water: ["#7eafc4", "#5e93aa"],
      shore: "#efe2cc",
      moon: ["#f7f1e4", "#e6dcc8"],
      sunFace: ["#f6d56a", "#efc04a"],
      star: "#ffffff",
      windowWarm: "#f0c36a",
      boat: ["#fff8ee", "#d4654e", "#3d7390"],
      duck: ["#fffaf2", "#f0e6d6", "#e08a32"],
      mallard: ["#e0a03a", "#1f7a45", "#e2b23a"],
      banner: "#fff8ee",
      ink: "#3a2c24",
      ufo: ["#efe2cc", "#8eacc0", "#e0a45a"],
      scrap: ["#efc04a", "#5aa0c4", "#fff8ee", "#d4654e"],
    },
    dusk: {
      sun: true,
      stars: 0.35,
      sky: ["#3a2a4a", "#8a4e58", "#d48462"],
      haze: "rgba(196, 110, 84, 0.2)",
      cloud: ["#c48478", "#e0a888"],
      far: "#6a4558",
      mid: ["#8a5a58", "#7a4e50", "#9a6860"],
      near: ["#6e4038", "#5c342e", "#824c40"],
      shade: "#3e2422",
      edge: "#2a1816",
      lit: "#f6dcc4",
      idle: "#4a302c",
      water: ["#4a3a58", "#2e2438"],
      shore: "#e0c4a8",
      moon: ["#f4ead2", "#e2d3b4"],
      sunFace: ["#f0b070", "#e09058"],
      star: "#f6efe2",
      windowWarm: "#f0c98a",
      boat: ["#f3e6d0", "#c45c48", "#3d647c"],
      duck: ["#f7f1e4", "#e7dcc8", "#e08a32"],
      mallard: ["#e0a03a", "#1f7a45", "#e2b23a"],
      banner: "#f6e6d0",
      ink: "#3a2420",
      ufo: ["#e4d0b8", "#8aa0b0", "#f0c36a"],
      scrap: ["#f0c36a", "#8eb8d4", "#f6efe2", "#e08a6a"],
    },
  };

  let width = 1;
  let height = 1;
  let ground = 0;
  let view = "desktop";
  let scheme = "twilight";
  let sky = null;
  let city = null;
  let fibre = null;
  let far = [];
  let mid = [];
  let near = [];
  const shells = [];
  const scraps = [];

  function palette() {
    return PALETTES[scheme] || PALETTES.twilight;
  }

  function hash(n) {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }

  function makeFibre() {
    const tile = document.createElement("canvas");
    tile.width = 96;
    tile.height = 96;
    const c = tile.getContext("2d");
    const image = c.createImageData(96, 96);
    for (let i = 0; i < image.data.length; i += 4) {
      const n = 210 + Math.floor(hash(i * 0.17) * 40);
      image.data[i] = n;
      image.data[i + 1] = n - 6;
      image.data[i + 2] = n - 14;
      image.data[i + 3] = 28;
    }
    c.putImageData(image, 0, 0);
    return tile;
  }

  function sheet(c, x, y, w, h, fill, tone) {
    c.fillStyle = tone.shade;
    c.fillRect(x + 3, y + 4, w, h);
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    c.strokeStyle = tone.edge;
    c.lineWidth = 1.4;
    c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    c.strokeStyle = tone.lit;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 2, y + h - 2);
    c.lineTo(x + 2, y + 2);
    c.lineTo(x + w - 2, y + 2);
    c.stroke();
  }

  function makeLayer(count, minH, maxH, minW, maxW, seed, scale) {
    const buildings = [];
    let x = -8;
    for (let i = 0; x < width + 20; i += 1) {
      const w = Math.round((minW + hash(seed + i * 3) * (maxW - minW)) * scale);
      const h = Math.round((minH + hash(seed + i * 7) * (maxH - minH)) * scale);
      const cols = Math.max(2, Math.floor(w / 14));
      const rows = Math.max(2, Math.floor(h / 16));
      buildings.push({
        x,
        w,
        h,
        cols,
        rows,
        heat: new Float32Array(cols * rows),
        hold: new Float32Array(cols * rows),
        tone: new Uint8Array(cols * rows),
        antenna: false,
        toneShift: hash(seed + i * 11),
      });
      x += w + 4 + Math.round(hash(seed + i * 5) * 10);
    }
    return buildings;
  }

  function layout(nextWidth, nextHeight, nextView) {
    width = Math.max(1, nextWidth);
    height = Math.max(1, nextHeight);
    view = nextView || "desktop";
    ground = Math.round(height * (view === "4:1" ? 0.84 : 0.86));
    const scale = view === "4:1" ? Math.min(1, height / 900) : 1;
    far = makeLayer(18, 70, 180, 28, 54, 3, scale);
    mid = makeLayer(16, 110, 280, 36, 70, 11, scale);
    near = makeLayer(12, 70, 190, 44, 86, 19, scale);
    const tallest = mid.filter((b) => b.x > 40 && b.x + b.w < width - 40).sort((a, b) => b.h - a.h).slice(0, 4);
    for (const building of tallest) building.antenna = true;
    sky = null;
    city = null;
  }

  function setScheme(next) {
    scheme = PALETTES[next] ? next : "twilight";
    sky = null;
    city = null;
  }

  function cloud(c, x, y, s, body, lit) {
    c.fillStyle = body;
    c.beginPath();
    c.ellipse(x, y + 8 * s, 28 * s, 12 * s, 0, 0, Math.PI * 2);
    c.ellipse(x + 22 * s, y, 20 * s, 14 * s, 0, 0, Math.PI * 2);
    c.ellipse(x + 42 * s, y + 8 * s, 24 * s, 11 * s, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = lit;
    c.beginPath();
    c.ellipse(x + 18 * s, y - 2 * s, 12 * s, 6 * s, 0, 0, Math.PI * 2);
    c.fill();
  }

  function buildSky() {
    const tone = palette();
    sky = document.createElement("canvas");
    sky.width = width;
    sky.height = height;
    const c = sky.getContext("2d");
    const wash = c.createLinearGradient(0, 0, 0, ground);
    wash.addColorStop(0, tone.sky[0]);
    wash.addColorStop(0.55, tone.sky[1]);
    wash.addColorStop(1, tone.sky[2]);
    c.fillStyle = wash;
    c.fillRect(0, 0, width, height);
    cloud(c, width * 0.12, height * 0.16, 1.15, tone.cloud[0], tone.cloud[1]);
    cloud(c, width * 0.46, height * 0.1, 0.9, tone.cloud[0], tone.cloud[1]);
    cloud(c, width * 0.74, height * 0.2, 1.25, tone.cloud[0], tone.cloud[1]);
    if (!fibre) fibre = makeFibre();
    c.globalAlpha = 0.18;
    c.fillStyle = c.createPattern(fibre, "repeat");
    c.fillRect(0, 0, width, ground);
    c.globalAlpha = 1;
  }

  function drawTower(c, b, fill, tone) {
    const top = ground - b.h;
    sheet(c, b.x, top, b.w, b.h, fill, tone);
    if (b.antenna) {
      c.strokeStyle = tone.edge;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(b.x + b.w * 0.5, top);
      c.lineTo(b.x + b.w * 0.5, top - 28);
      c.stroke();
      c.fillStyle = "#d4544a";
      c.beginPath();
      c.arc(b.x + b.w * 0.5, top - 30, 3.2, 0, Math.PI * 2);
      c.fill();
    }
  }

  function buildCity() {
    const tone = palette();
    city = document.createElement("canvas");
    city.width = width;
    city.height = height;
    const c = city.getContext("2d");
    far.forEach((b, i) => drawTower(c, b, i % 2 ? tone.far : tone.mid[0], tone));
    c.fillStyle = tone.haze;
    c.fillRect(0, ground - 70, width, 70);
    mid.forEach((b, i) => drawTower(c, b, tone.mid[i % tone.mid.length], tone));
    near.forEach((b, i) => drawTower(c, b, tone.near[i % tone.near.length], tone));
    c.fillStyle = tone.shore;
    c.fillRect(0, ground - 8, width, 10);
    c.fillStyle = tone.edge;
    c.fillRect(0, ground - 1, width, 2);
  }

  function windowColor(toneName, heat, tone) {
    if (heat <= 0.02) return tone.sun ? "#6d5a4c" : "#1c1814";
    if (toneName === 3) return "#f0c36a";
    if (toneName === 2) return "#8fd4f0";
    return "#7eb0d4";
  }

  function drawLights(layer) {
    const tone = palette();
    for (const b of layer) {
      const top = ground - b.h;
      for (let row = 0; row < b.rows; row += 1) {
        for (let col = 0; col < b.cols; col += 1) {
          const idx = row * b.cols + col;
          const x = b.x + 6 + col * ((b.w - 12) / b.cols);
          const y = top + 10 + row * ((b.h - 18) / b.rows);
          ctxFillWindow(x, y, windowColor(b.tone[idx], b.heat[idx], tone), tone);
        }
      }
    }
  }

  let paintCtx = null;
  function ctxFillWindow(x, y, color, tone) {
    paintCtx.fillStyle = color;
    paintCtx.fillRect(x, y, 6, 8);
    paintCtx.strokeStyle = tone.edge;
    paintCtx.lineWidth = 0.8;
    paintCtx.strokeRect(x + 0.4, y + 0.4, 5.2, 7.2);
  }

  function drawWater(ctx, t, reflections) {
    const tone = palette();
    const depth = height - ground;
    const wash = ctx.createLinearGradient(0, ground, 0, height);
    wash.addColorStop(0, tone.water[0]);
    wash.addColorStop(1, tone.water[1]);
    ctx.fillStyle = wash;
    ctx.fillRect(0, ground, width, depth);
    if (reflections !== "off" && city) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, ground, width, depth);
      ctx.clip();
      ctx.globalAlpha = reflections === "soft" ? 0.22 : 0.36;
      ctx.translate(0, ground);
      ctx.scale(1, -0.72);
      ctx.drawImage(city, 0, -ground);
      ctx.restore();
    }
    ctx.fillStyle = "rgba(255, 248, 236, 0.16)";
    for (let i = 0; i < 16; i += 1) {
      const y = ground + 10 + ((i * 13) % Math.max(8, depth - 12));
      const x = ((i * 70 + t * (12 + (i % 4) * 4)) % (width + 40)) - 20;
      ctx.fillRect(x, y, 18 + (i % 5) * 4, 2);
    }
  }

  function launch(kind) {
    const pool = near.length ? near : mid;
    const roof = pool[Math.floor(Math.random() * (pool.length || 1))];
    const x = roof ? roof.x + roof.w * 0.5 : width * 0.5;
    const y = ground - (roof ? roof.h : 120);
    shells.push({
      kind,
      x,
      y,
      vx: (Math.random() - 0.5) * 24,
      vy: kind === "huge" ? -280 : kind === "small" ? -230 : -190,
      target: height * (kind === "dud" ? 0.42 : kind === "small" ? 0.32 : 0.24),
      age: 0,
    });
  }

  function burst(x, y, count, colors) {
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const mag = 40 + Math.random() * 90;
      scraps.push({
        x,
        y,
        vx: Math.cos(ang) * mag,
        vy: Math.sin(ang) * mag,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 6,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        color: colors[i % colors.length],
        age: 0,
        life: 1.1 + Math.random() * 0.7,
      });
    }
  }

  function explode(shell) {
    const tone = palette();
    if (shell.kind === "dud") burst(shell.x, shell.y, 16, [tone.scrap[0], tone.scrap[2]]);
    else if (shell.kind === "small") burst(shell.x, shell.y, 28, [tone.scrap[1], tone.scrap[2]]);
    else burst(shell.x, shell.y, 48, tone.scrap);
  }

  function stepFire(ctx, dt) {
    const tone = palette();
    for (let i = shells.length - 1; i >= 0; i -= 1) {
      const shell = shells[i];
      shell.age += dt;
      shell.x += shell.vx * dt;
      shell.y += shell.vy * dt;
      shell.vy += 70 * dt;
      ctx.fillStyle = tone.scrap[2];
      ctx.fillRect(shell.x - 2, shell.y - 3, 4, 7);
      if (shell.y <= shell.target || shell.age > 2.4) {
        explode(shell);
        shells.splice(i, 1);
      }
    }
    for (let i = scraps.length - 1; i >= 0; i -= 1) {
      const bit = scraps[i];
      bit.age += dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.vy += 40 * dt;
      bit.rot += bit.spin * dt;
      if (bit.age >= bit.life) {
        scraps.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(bit.x, bit.y);
      ctx.rotate(bit.rot);
      ctx.globalAlpha = Math.max(0, 1 - bit.age / bit.life);
      ctx.fillStyle = bit.color;
      ctx.fillRect(-bit.w / 2, -bit.h / 2, bit.w, bit.h);
      ctx.strokeStyle = tone.edge;
      ctx.strokeRect(-bit.w / 2, -bit.h / 2, bit.w, bit.h);
      ctx.restore();
    }
  }

  function draw(ctx, opts) {
    scheme = opts.scheme || scheme;
    paintCtx = ctx;
    if (!sky) buildSky();
    if (!city) buildCity();
    ctx.drawImage(sky, 0, 0);
    const tone = palette();
    const starCount = Math.round(70 * tone.stars);
    for (let i = 0; i < starCount; i += 1) {
      const x = hash(i + 2) * width;
      const y = hash(i + 9) * ground * 0.62;
      ctx.fillStyle = tone.star;
      ctx.globalAlpha = 0.35 + hash(i + 4) * 0.5;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    if (opts.drawMoon) opts.drawMoon();
    ctx.drawImage(city, 0, 0);
    if (opts.beacon > 0.05) {
      for (const b of mid) {
        if (!b.antenna) continue;
        ctx.fillStyle = `rgba(212, 84, 74, ${0.35 + opts.beacon * 0.6})`;
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.5, ground - b.h - 30, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawLights(mid);
    drawLights(near);
    drawWater(ctx, opts.now / 1000, opts.reflections || "full");
    stepFire(ctx, opts.dt || 0.016);
  }

  function light(kind, amount) {
    const pool = near.concat(mid);
    if (amount <= 0 || !pool.length) return;
    const tone = kind === "proposal" ? 3 : kind === "cert" ? 2 : 1;
    const picks = Math.min(kind === "proposal" ? 10 : 20, Math.max(3, Math.ceil(amount / 6)));
    for (let n = 0; n < picks; n += 1) {
      const b = pool[Math.floor(Math.random() * pool.length)];
      const idx = Math.floor(Math.random() * b.heat.length);
      b.heat[idx] = 1;
      b.hold[idx] = 0.8;
      b.tone[idx] = tone;
    }
  }

  function decay(dt) {
    for (const layer of [mid, near]) {
      for (const b of layer) {
        for (let i = 0; i < b.heat.length; i += 1) {
          if (b.hold[i] > 0) b.hold[i] -= dt;
          else b.heat[i] = Math.max(0, b.heat[i] - dt * 0.7);
        }
      }
    }
  }

  function hugeCount() {
    return shells.filter((shell) => shell.kind === "huge").length;
  }

  function drawBoat(ctx, boat) {
    const tone = palette();
    ctx.save();
    ctx.globalAlpha = boat.alpha;
    ctx.translate(boat.x, boat.y);
    ctx.scale(boat.scale * 1.55, boat.scale * 1.55);
    if (boat.sink > 0.05) ctx.rotate(boat.sink * 0.5);
    ctx.fillStyle = "rgba(42, 26, 18, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 14, 24, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone.boat[0];
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.lineTo(22, 4);
    ctx.lineTo(14, 14);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = tone.edge;
    ctx.stroke();
    ctx.fillStyle = tone.boat[1];
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(0, 2);
    ctx.lineTo(16, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tone.boat[2];
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 0);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawDuck(ctx, duck, scale) {
    const tone = palette();
    const mallard = duck.mallard;
    const body = mallard ? tone.mallard[0] : tone.duck[0];
    const head = mallard ? tone.mallard[1] : tone.duck[0];
    const bill = mallard ? tone.mallard[2] : tone.duck[2];
    ctx.save();
    ctx.translate(duck.x, duck.y);
    ctx.scale((duck.turn > 0 ? 1 : duck.face) * scale * 0.95, scale * 0.95);
    ctx.fillStyle = tone.shade;
    ctx.beginPath();
    ctx.ellipse(3, 12, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tone.edge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-30, -8);
    ctx.lineTo(-16, 4);
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = head;
    ctx.beginPath();
    ctx.arc(14, -12, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bill;
    ctx.beginPath();
    ctx.moveTo(23, -12);
    ctx.lineTo(36, -9);
    ctx.lineTo(23, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tone.ink;
    ctx.beginPath();
    ctx.arc(16, -15, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMoon(ctx, spot, alpha, heart, beat) {
    if (alpha <= 0.01 && heart <= 0.01) return;
    const tone = palette();
    ctx.save();
    if (alpha > 0.01) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = tone.shade;
      ctx.beginPath();
      ctx.arc(spot.x + 3, spot.y + 4, spot.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tone.sun ? tone.sunFace[0] : tone.moon[0];
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tone.edge;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = tone.sun ? tone.sunFace[1] : tone.moon[1];
      ctx.beginPath();
      ctx.arc(spot.x - spot.r * 0.25, spot.y - spot.r * 0.1, spot.r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    if (heart > 0.01) {
      ctx.globalAlpha = heart;
      const s = spot.r * 1.15 * beat;
      ctx.fillStyle = "#d4544a";
      ctx.beginPath();
      ctx.moveTo(spot.x, spot.y + s * 0.7);
      ctx.bezierCurveTo(spot.x - s * 1.2, spot.y - s * 0.1, spot.x - s * 0.5, spot.y - s, spot.x, spot.y - s * 0.35);
      ctx.bezierCurveTo(spot.x + s * 0.5, spot.y - s, spot.x + s * 1.2, spot.y - s * 0.1, spot.x, spot.y + s * 0.7);
      ctx.fill();
      ctx.strokeStyle = tone.edge;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWinPlane(ctx, pose, banner) {
    const tone = palette();
    const text = pose.text;
    const fontSize = view === "4:1" ? 16 : 20;
    ctx.save();
    ctx.font = `700 ${fontSize}px Georgia, "Palatino Linotype", serif`;
    const bannerW = Math.ceil(ctx.measureText(text).width) + 28;
    const bannerH = fontSize + 16;
    const travel = width + bannerW + 160;
    const planeX = width + 40 - pose.t * travel;
    const y = height * (view === "4:1" ? 0.13 : 0.15) + pose.bob;
    const x = planeX + 78;
    ctx.strokeStyle = tone.edge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(planeX + 52, y + bannerH * 0.5);
    ctx.lineTo(x, y + bannerH * 0.5);
    ctx.stroke();
    sheet(ctx, x, y, bannerW, bannerH, tone.banner, tone);
    ctx.fillStyle = tone.ink;
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 14, y + bannerH * 0.52);
    ctx.fillStyle = tone.shade;
    ctx.beginPath();
    ctx.ellipse(planeX + 28, y + bannerH * 0.62, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone.ufo[0];
    ctx.beginPath();
    ctx.ellipse(planeX + 26, y + bannerH * 0.5, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tone.edge;
    ctx.stroke();
    ctx.fillStyle = tone.ufo[1];
    ctx.beginPath();
    ctx.ellipse(planeX + 26, y + bannerH * 0.28, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tone.ufo[2];
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(planeX + 10 + i * 8, y + bannerH * 0.58, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return banner;
  }

  function reset() {
    shells.length = 0;
    scraps.length = 0;
  }

  window.NodePaper = {
    layout,
    setScheme,
    draw,
    launch,
    light,
    decay,
    hugeCount,
    drawBoat,
    drawDuck,
    drawMoon,
    drawWinPlane,
    reset,
    ground() { return ground; },
  };
})();
