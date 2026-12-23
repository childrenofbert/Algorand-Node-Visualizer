/* Paper style for Node Visualizer.
   A cut-cardstock skyline: fibrous sheets, folded towers, punched windows,
   soft colored shadows, and slow paper motion. */
(function () {
  const PALETTES = {
    twilight: {
      sun: false,
      stars: 1,
      sky: ["#10182c", "#1a2744", "#2a3c5c"],
      band: ["#162238", "#213250", "#2c4060"],
      cloud: ["#c4b49a", "#e4d6c0"],
      far: ["#354860", "#2c3c52"],
      mid: ["#a88c6c", "#946e54", "#765642"],
      near: ["#b89470", "#a66c50", "#8a5640"],
      side: "#5a4032",
      shade: "rgba(16, 12, 22, 0.46)",
      edge: "#2c1c16",
      lip: "rgba(236, 214, 184, 0.42)",
      idle: "#1e1814",
      water: ["#122438", "#0a1624"],
      wave: ["#1c364c", "#c4b090"],
      ocean: ["#1d4d6c", "#14364e", "#0d2436", "#8ec4d8", "#e7f3f8"],
      shore: "#cbb898",
      moon: ["#f6edd8", "#e4d3b4"],
      sunFace: ["#f3c98a", "#e0a45c"],
      star: "#f7f0e2",
      boat: ["#a56a3a", "#c4513e", "#3d6d88"],
      boatWood: "#7a4a2c",
      duck: ["#f7f1e4", "#eadcc8", "#e08a32"],
      mallard: ["#e0a03a", "#1f7a45", "#e2b23a"],
      banner: "#f6ead4",
      ink: "#3a2a22",
      ufo: ["#efe2c8", "#8aa4b6", "#f0c36a"],
      scrap: ["#f0c36a", "#8eb8d4", "#f7f0e2", "#e08a6a"],
      glow: ["#f0c98a", "#8fd0ea", "#f0c36a"],
    },
    dawn: {
      sun: true,
      stars: 0.12,
      sky: ["#f0b8a8", "#f4ccb0", "#f8e2cc"],
      band: ["#f3c4b0", "#f6d4bc", "#f8e6d2"],
      cloud: ["#fff4ea", "#ffffff"],
      far: ["#d7b09c", "#c9a08c"],
      mid: ["#e2b89a", "#d4a084", "#c48c74"],
      near: ["#e8c4a4", "#d49274", "#c47c64"],
      side: "#a86a58",
      shade: "rgba(120, 64, 52, 0.28)",
      edge: "#6a4036",
      lip: "rgba(255, 248, 236, 0.7)",
      idle: "#8a6558",
      water: ["#e0c0b4", "#c9a49a"],
      wave: ["#f0d8cc", "#fff6ee"],
      ocean: ["#8ebfd0", "#6aa3b8", "#4e879c", "#f3e2d2", "#fff8f2"],
      shore: "#f6e6d2",
      moon: ["#f7efe0", "#eadcc4"],
      sunFace: ["#f6d08a", "#efb86a"],
      star: "#fff8ee",
      boat: ["#c4894a", "#d4654e", "#4d7c96"],
      boatWood: "#8a542c",
      duck: ["#fffaf2", "#f0e6d6", "#e08a32"],
      mallard: ["#e0a03a", "#1f7a45", "#e2b23a"],
      banner: "#fff6ea",
      ink: "#4a322c",
      ufo: ["#f4e4d0", "#9bb4c4", "#e0a45a"],
      scrap: ["#efb86a", "#7eb7d6", "#fff6ea", "#e08a6a"],
      glow: ["#f2c27a", "#7eb7d6", "#efb86a"],
    },
    daylight: {
      sun: true,
      stars: 0,
      sky: ["#8eb6d2", "#b7d4e6", "#dceaf2"],
      band: ["#a4c6dc", "#c5dcea", "#dceaf2"],
      cloud: ["#f7f4ee", "#ffffff"],
      far: ["#b7c4cc", "#a4b4be"],
      mid: ["#e0d0b4", "#d2bea0", "#c4ae90"],
      near: ["#e8c8a4", "#d49270", "#c47c5c"],
      side: "#a87858",
      shade: "rgba(90, 58, 40, 0.26)",
      edge: "#5a3c2e",
      lip: "rgba(255, 250, 240, 0.72)",
      idle: "#8a7864",
      water: ["#7eafc4", "#5e93aa"],
      wave: ["#d7e8ee", "#f4f7f6"],
      ocean: ["#7eb8d0", "#5a9cb8", "#3f7f9c", "#d7eef4", "#f7fcfd"],
      shore: "#f3e6d0",
      moon: ["#f7f1e4", "#e6dcc8"],
      sunFace: ["#f6d56a", "#efc04a"],
      star: "#ffffff",
      boat: ["#c9924c", "#d4654e", "#3d7390"],
      boatWood: "#8d5a30",
      duck: ["#fffaf2", "#f0e6d6", "#e08a32"],
      mallard: ["#e0a03a", "#1f7a45", "#e2b23a"],
      banner: "#fff8ee",
      ink: "#3a2c24",
      ufo: ["#f3e6d0", "#8eacc0", "#e0a45a"],
      scrap: ["#efc04a", "#5aa0c4", "#fff8ee", "#d4654e"],
      glow: ["#f0c36a", "#5aa0c4", "#efc04a"],
    },
    dusk: {
      sun: true,
      stars: 0.4,
      sky: ["#3a2a4e", "#8a4e5c", "#d48462"],
      band: ["#4a3458", "#9a5860", "#d49270"],
      cloud: ["#f0c8b0", "#f6dcc8"],
      far: ["#6e4a5c", "#5c3e50"],
      mid: ["#c4846c", "#a86858", "#8a544c"],
      near: ["#d49274", "#b86a54", "#9a5648"],
      side: "#6a3c34",
      shade: "rgba(42, 22, 28, 0.4)",
      edge: "#3a221e",
      lip: "rgba(255, 220, 190, 0.5)",
      idle: "#4a302c",
      water: ["#4a3a58", "#2c2438"],
      wave: ["#6a5470", "#e0c4a8"],
      ocean: ["#3d6280", "#2c4a64", "#1d3348", "#e0b898", "#f6e6d4"],
      shore: "#e8ccb0",
      moon: ["#f4ead2", "#e2d3b4"],
      sunFace: ["#f6c45c", "#ef9a42"],
      star: "#f6efe2",
      boat: ["#a86a3c", "#c4513e", "#3d647c"],
      boatWood: "#7a4528",
      duck: ["#f7f1e4", "#eadcc8", "#e08a32"],
      mallard: ["#e0a03a", "#1f7a45", "#e2b23a"],
      banner: "#f6ead4",
      ink: "#3a2420",
      ufo: ["#efe0c8", "#8aa0b0", "#f0c36a"],
      scrap: ["#f0c36a", "#8eb8d4", "#f6efe2", "#e08a6a"],
      glow: ["#f0c98a", "#8eb8d4", "#f0c36a"],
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
  let skyGrain = null;
  let far = [];
  let mid = [];
  let near = [];
  let clouds = [];
  const shells = [];
  const scraps = [];
  const birds = [];

  function palette() {
    return PALETTES[scheme] || PALETTES.twilight;
  }

  function hash(n) {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }

  function makeFibre() {
    const tile = document.createElement("canvas");
    tile.width = 192;
    tile.height = 192;
    const c = tile.getContext("2d");
    const image = c.createImageData(192, 192);
    for (let y = 0; y < 192; y += 1) {
      for (let x = 0; x < 192; x += 1) {
        const i = (y * 192 + x) * 4;
        const n = hash(x * 12.2 + y * 78.1);
        const blot = hash(Math.floor(x / 6) * 3.1 + Math.floor(y / 8) * 5.7);
        const pulp = hash(Math.floor(x / 3) * 9.4 + Math.floor(y / 4) * 2.8);
        const v = 112 + Math.floor(n * 36) + Math.floor(blot * 22) + Math.floor(pulp * 14);
        image.data[i] = v + 8;
        image.data[i + 1] = v;
        image.data[i + 2] = v - 10;
        image.data[i + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
    c.lineWidth = 0.8;
    for (let i = 0; i < 140; i += 1) {
      const x = hash(i + 3) * 192;
      const y = hash(i + 19) * 192;
      const len = 5 + hash(i + 41) * 12;
      const ang = hash(i + 8) * Math.PI;
      c.strokeStyle = hash(i + 27) > 0.45 ? "rgba(72, 48, 32, 0.28)" : "rgba(236, 220, 196, 0.26)";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      c.stroke();
    }
    for (let i = 0; i < 90; i += 1) {
      const x = hash(i + 61) * 192;
      const y = hash(i + 83) * 192;
      c.fillStyle = hash(i + 11) > 0.5 ? "rgba(64, 42, 28, 0.16)" : "rgba(244, 230, 208, 0.18)";
      c.fillRect(x, y, 1.4, 1.4);
    }
    return tile;
  }

  function paintFibre(c, x, y, w, h, alpha) {
    if (!fibre) fibre = makeFibre();
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.globalAlpha = alpha;
    c.globalCompositeOperation = "overlay";
    const pattern = c.createPattern(fibre, "repeat");
    c.fillStyle = pattern;
    c.fillRect(x, y, w, h);
    c.restore();
  }

  function makeSkyGrain() {
    const tile = document.createElement("canvas");
    tile.width = 128;
    tile.height = 128;
    const c = tile.getContext("2d");
    const image = c.createImageData(128, 128);
    for (let y = 0; y < 128; y += 1) {
      for (let x = 0; x < 128; x += 1) {
        const i = (y * 128 + x) * 4;
        const n = hash(x * 19.7 + y * 53.3);
        const speck = hash(x * 7.1 + y * 91.9);
        const v = 118 + Math.floor(n * 18) + (speck > 0.82 ? 8 : speck < 0.18 ? -8 : 0);
        image.data[i] = v + 3;
        image.data[i + 1] = v;
        image.data[i + 2] = v - 4;
        image.data[i + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
    return tile;
  }

  function paintSkyGrain(c, x, y, w, h, alpha) {
    if (!skyGrain) skyGrain = makeSkyGrain();
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.globalAlpha = alpha;
    c.globalCompositeOperation = "overlay";
    const pattern = c.createPattern(skyGrain, "repeat");
    c.fillStyle = pattern;
    c.fillRect(x, y, w, h);
    c.restore();
  }

  function cutRect(c, x, y, w, h, fill, tone) {
    c.fillStyle = tone.shade;
    c.fillRect(x + 4, y + 5, w, h);
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    paintFibre(c, x, y, w, h, 0.52);
    c.strokeStyle = tone.edge;
    c.lineWidth = 1.5;
    c.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
    c.strokeStyle = tone.lip;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x + 2, y + h - 2.5);
    c.lineTo(x + 2, y + 2);
    c.lineTo(x + w - 2.5, y + 2);
    c.stroke();
  }

  function windowGrid(faceW, faceH) {
    const marginX = Math.max(6, Math.round(faceW * 0.14));
    const marginTop = Math.max(10, Math.round(faceH * 0.1));
    const marginBot = Math.max(8, Math.round(faceH * 0.08));
    const innerW = faceW - marginX * 2;
    const innerH = faceH - marginTop - marginBot;
    if (innerW < 8 || innerH < 10) return { cols: 0, rows: 0, windows: [] };
    const winW = Math.max(4, Math.min(7, Math.floor(innerW / 5)));
    const winH = Math.max(5, Math.round(winW * 1.28));
    const gapX = Math.max(3, Math.round(winW * 0.7));
    const gapY = Math.max(4, Math.round(winH * 0.55));
    const cols = Math.max(1, Math.floor((innerW + gapX) / (winW + gapX)));
    const rows = Math.max(1, Math.floor((innerH + gapY) / (winH + gapY)));
    const gridW = cols * winW + (cols - 1) * gapX;
    const gridH = rows * winH + (rows - 1) * gapY;
    const originX = marginX + Math.floor((innerW - gridW) / 2);
    const originY = marginTop + Math.floor((innerH - gridH) / 2);
    const windows = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        windows.push({
          x: originX + col * (winW + gapX),
          y: originY + row * (winH + gapY),
          w: winW,
          h: winH,
        });
      }
    }
    return { cols, rows, windows };
  }

  function makeLayer(minH, maxH, minW, maxW, seed, scale, gap) {
    const buildings = [];
    let x = -12;
    for (let i = 0; x < width + 24; i += 1) {
      const w = Math.round((minW + hash(seed + i * 3.1) * (maxW - minW)) * scale);
      const h = Math.round((minH + hash(seed + i * 7.4) * (maxH - minH)) * scale);
      const face = Math.max(18, w - Math.round(w * 0.16));
      const grid = windowGrid(face, h);
      const kind = hash(seed + i * 13.2);
      buildings.push({
        x,
        w,
        face,
        h,
        side: w - face,
        kind: kind < 0.34 ? "peak" : "flat",
        windows: grid.windows,
        heat: new Float32Array(grid.windows.length),
        hold: new Float32Array(grid.windows.length),
        tone: new Uint8Array(grid.windows.length),
        antenna: false,
        fill: hash(seed + i * 11.5),
      });
      x += w + gap + Math.round(hash(seed + i * 5.2) * gap);
    }
    return buildings;
  }

  function layout(nextWidth, nextHeight, nextView) {
    width = Math.max(1, nextWidth);
    height = Math.max(1, nextHeight);
    view = nextView || "desktop";
    ground = Math.round(height * (view === "4:1" ? 0.82 : 0.84));
    const scale = view === "4:1" ? Math.min(1, height / 820) : Math.max(0.86, Math.min(1.15, height / 900));
    far = makeLayer(90, 210, 34, 62, 3, scale, 2);
    mid = makeLayer(140, 320, 46, 84, 11, scale, 8);
    near = makeLayer(88, 210, 58, 108, 19, scale, 14);
    const tallest = mid.filter((b) => b.x > 30 && b.x + b.w < width - 30).sort((a, b) => b.h - a.h).slice(0, 4);
    for (const building of tallest) building.antenna = true;
    const pace = [1.28, 2.12, 1.64, 2.48];
    clouds = [0, 1, 2, 3].map((i) => ({
      x: hash(i + 4) * width,
      y: height * (0.1 + hash(i + 9) * 0.16),
      s: 0.85 + hash(i + 15) * 0.7,
      speed: pace[i] + hash(i + 21) * 0.18,
    }));
    birds.length = 0;
    for (let i = 0; i < 3; i += 1) {
      birds.push({ x: hash(i + 30) * width, y: height * (0.18 + i * 0.05), speed: 18 + i * 6, phase: i });
    }
    sky = null;
    city = null;
  }

  function setScheme(next) {
    scheme = PALETTES[next] ? next : "twilight";
    sky = null;
    city = null;
  }

  function cloudPath(c) {
    c.beginPath();
    c.moveTo(-28, 10);
    c.bezierCurveTo(-42, 10, -40, -6, -22, -8);
    c.bezierCurveTo(-16, -22, 8, -24, 16, -10);
    c.bezierCurveTo(34, -16, 48, -2, 40, 10);
    c.bezierCurveTo(52, 12, 46, 24, 28, 22);
    c.lineTo(-16, 22);
    c.bezierCurveTo(-34, 24, -40, 16, -28, 10);
    c.closePath();
  }

  function cloudShape(c, x, y, s, fill, tone) {
    c.save();
    c.translate(x + 4, y + 5);
    c.scale(s, s);
    cloudPath(c);
    c.fillStyle = tone.shade;
    c.fill();
    c.restore();
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    cloudPath(c);
    c.fillStyle = fill;
    c.fill();
    c.save();
    cloudPath(c);
    c.clip();
    paintFibre(c, -44, -26, 96, 52, 0.4);
    c.restore();
    cloudPath(c);
    c.strokeStyle = tone.edge;
    c.lineWidth = 1.4;
    c.stroke();
    c.strokeStyle = tone.lip;
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-24, -6);
    c.bezierCurveTo(-16, -18, 6, -20, 14, -8);
    c.stroke();
    c.restore();
  }

  function buildSky() {
    const tone = palette();
    sky = document.createElement("canvas");
    sky.width = width;
    sky.height = height;
    const c = sky.getContext("2d");
    const wash = c.createLinearGradient(0, 0, 0, ground);
    wash.addColorStop(0, tone.sky[0]);
    wash.addColorStop(0.52, tone.sky[1]);
    wash.addColorStop(1, tone.sky[2]);
    c.fillStyle = wash;
    c.fillRect(0, 0, width, height);
    const bands = [
      [0, ground * 0.28, tone.band[0]],
      [ground * 0.26, ground * 0.3, tone.band[1]],
      [ground * 0.54, ground * 0.46, tone.band[2]],
    ];
    for (const [y, h, fill] of bands) {
      c.globalAlpha = 0.28;
      c.fillStyle = fill;
      c.fillRect(0, y, width, h);
      c.globalAlpha = 1;
      c.fillStyle = tone.edge;
      c.globalAlpha = 0.08;
      c.fillRect(0, y + h - 1, width, 1);
      c.globalAlpha = 1;
    }
    paintSkyGrain(c, 0, 0, width, ground, 0.34);
  }

  function drawTower(c, b, fill, tone, windows) {
    const top = ground - b.h;
    const side = Math.max(6, b.side);
    c.fillStyle = tone.shade;
    c.beginPath();
    c.moveTo(b.x + b.face + 5, top + 6);
    c.lineTo(b.x + b.face + side + 5, top + 12);
    c.lineTo(b.x + b.face + side + 5, ground + 4);
    c.lineTo(b.x + 5, ground + 4);
    c.closePath();
    c.fill();
    c.fillStyle = tone.side;
    c.beginPath();
    c.moveTo(b.x + b.face - 1, top);
    c.lineTo(b.x + b.face + side, top + 8);
    c.lineTo(b.x + b.face + side, ground);
    c.lineTo(b.x + b.face - 1, ground);
    c.closePath();
    c.fill();
    c.save();
    c.beginPath();
    c.moveTo(b.x + b.face - 1, top);
    c.lineTo(b.x + b.face + side, top + 8);
    c.lineTo(b.x + b.face + side, ground);
    c.lineTo(b.x + b.face - 1, ground);
    c.closePath();
    c.clip();
    paintFibre(c, b.x + b.face, top, side + 2, b.h, 0.44);
    c.restore();
    c.strokeStyle = tone.edge;
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(b.x + b.face, top);
    c.lineTo(b.x + b.face + side, top + 8);
    c.lineTo(b.x + b.face + side, ground);
    c.stroke();
    cutRect(c, b.x, top, b.face, b.h, fill, tone);
    if (b.kind === "peak") {
      c.fillStyle = tone.shade;
      c.beginPath();
      c.moveTo(b.x + 4, top + 4);
      c.lineTo(b.x + b.face * 0.5 + 4, top - 16);
      c.lineTo(b.x + b.face + 4, top + 4);
      c.closePath();
      c.fill();
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(b.x, top + 2);
      c.lineTo(b.x + b.face * 0.5, top - 18);
      c.lineTo(b.x + b.face, top + 2);
      c.closePath();
      c.fill();
      c.save();
      c.beginPath();
      c.moveTo(b.x, top + 2);
      c.lineTo(b.x + b.face * 0.5, top - 18);
      c.lineTo(b.x + b.face, top + 2);
      c.closePath();
      c.clip();
      paintFibre(c, b.x, top - 18, b.face, 22, 0.46);
      c.restore();
      c.beginPath();
      c.moveTo(b.x, top + 2);
      c.lineTo(b.x + b.face * 0.5, top - 18);
      c.lineTo(b.x + b.face, top + 2);
      c.closePath();
      c.strokeStyle = tone.edge;
      c.lineWidth = 1.4;
      c.stroke();
    } else {
      c.fillStyle = tone.lip;
      c.fillRect(b.x + 2, top, b.face - 4, 3);
    }
    if (b.antenna) {
      c.strokeStyle = tone.edge;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(b.x + b.face * 0.5, top - (b.kind === "peak" ? 16 : 0));
      c.lineTo(b.x + b.face * 0.5, top - 30);
      c.stroke();
      c.fillStyle = "#d4544a";
      c.beginPath();
      c.arc(b.x + b.face * 0.5, top - 32, 3.4, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = tone.edge;
      c.lineWidth = 1;
      c.stroke();
    }
    if (!windows) return;
    for (const win of b.windows) {
      c.fillStyle = tone.idle;
      c.fillRect(b.x + win.x, top + win.y, win.w, win.h);
      c.strokeStyle = tone.edge;
      c.lineWidth = 0.8;
      c.strokeRect(b.x + win.x + 0.4, top + win.y + 0.4, win.w - 0.8, win.h - 0.8);
    }
    paintFibre(c, b.x, top, b.face, b.h, 0.28);
  }

  function buildCity() {
    const tone = palette();
    city = document.createElement("canvas");
    city.width = width;
    city.height = height;
    const c = city.getContext("2d");
    far.forEach((b, i) => drawTower(c, b, tone.far[i % tone.far.length], tone, false));
    c.fillStyle = tone.sun ? "rgba(255, 244, 230, 0.16)" : "rgba(20, 28, 42, 0.18)";
    c.fillRect(0, ground - 80, width, 80);
    mid.forEach((b, i) => drawTower(c, b, tone.mid[i % tone.mid.length], tone, true));
  }

  function drawNear(c) {
    const tone = palette();
    near.forEach((b, i) => drawTower(c, b, tone.near[i % tone.near.length], tone, true));
    cutRect(c, -4, ground - 12, width + 8, 14, tone.shore, tone);
  }

  function drawLights(layer) {
    const tone = palette();
    for (const b of layer) {
      const top = ground - b.h;
      for (let i = 0; i < b.windows.length; i += 1) {
        const win = b.windows[i];
        const heat = b.heat[i];
        if (heat <= 0.02) continue;
        const color = tone.glow[Math.max(0, (b.tone[i] || 1) - 1)] || tone.glow[0];
        paintCtx.globalAlpha = 0.35 + heat * 0.65;
        paintCtx.fillStyle = color;
        paintCtx.fillRect(b.x + win.x + 1, top + win.y + 1, Math.max(1, win.w - 2), Math.max(1, win.h - 2));
        paintCtx.globalAlpha = 1;
      }
    }
  }

  let paintCtx = null;
  let plate = null;
  let reflections = "full";

  // "cut" is the new paper water. Set this to "reflective" to put the saved glassy water back.
  const paperWaterLook = "cut";

  function drawReflectiveWater(ctx, t, reflections, source) {
    const tone = palette();
    const depth = height - ground;
    const wash = ctx.createLinearGradient(0, ground, 0, height);
    wash.addColorStop(0, tone.water[0]);
    wash.addColorStop(0.45, tone.water[1]);
    wash.addColorStop(1, tone.water[1]);
    ctx.fillStyle = wash;
    ctx.fillRect(0, ground, width, depth);
    paintFibre(ctx, 0, ground, width, depth, 0.26);
    if (reflections !== "off" && source) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, ground + 1, width, depth);
      ctx.clip();
      const step = reflections === "soft" ? 3 : 2;
      const alpha = reflections === "soft" ? 0.22 : 0.38;
      for (let y = 0; y < depth; y += step) {
        const wobble = reflections === "full" ? Math.sin(y * 0.18 + t * 1.7) * (1.2 + y * 0.03) : 0;
        ctx.globalAlpha = alpha * (1 - y / (depth + 18));
        ctx.drawImage(source, 0, ground - 1 - y, width, 1, wobble, ground + y, width, step + 0.4);
      }
      ctx.restore();
    }
    ctx.fillStyle = tone.sun ? "rgba(255, 248, 236, 0.28)" : "rgba(186, 214, 230, 0.16)";
    for (let i = 0; i < 18; i += 1) {
      const y = ground + 8 + ((i * 17) % Math.max(10, depth - 10));
      const span = 16 + (i % 5) * 10;
      const x = ((i * 97 + t * (14 + (i % 4) * 5)) % (width + span)) - span;
      ctx.globalAlpha = 0.18 + (i % 3) * 0.06;
      ctx.beginPath();
      ctx.ellipse(x, y, span * 0.5, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = tone.shore;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, ground, width, 2);
    ctx.globalAlpha = 1;
  }

  function paperWaveY(x, base, amp, freq, phase) {
    return base
      + Math.sin(x * freq + phase) * amp
      + Math.sin(x * freq * 0.53 + phase * 1.4) * amp * 0.38;
  }

  function drawPaperWater(ctx, t) {
    const tone = palette();
    const ocean = tone.ocean || tone.water;
    const depth = height - ground;
    ctx.fillStyle = ocean[2] || ocean[1];
    ctx.fillRect(0, ground, width, depth);

    const layers = [
      { y: 0.08, amp: 3.2, freq: 0.012, speed: 0.14, fill: ocean[0], foam: ocean[3] },
      { y: 0.28, amp: 4.4, freq: 0.015, speed: -0.18, fill: ocean[1], foam: ocean[4] || ocean[3] },
      { y: 0.5, amp: 5.6, freq: 0.013, speed: 0.22, fill: ocean[2] || ocean[1], foam: ocean[3] },
      { y: 0.74, amp: 6.4, freq: 0.016, speed: -0.16, fill: ocean[1], foam: ocean[4] || ocean[3] },
    ];
    for (let i = 0; i < layers.length; i += 1) {
      const layer = layers[i];
      const base = ground + depth * layer.y;
      const phase = t * layer.speed + i * 1.7;
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, paperWaveY(0, base, layer.amp, layer.freq, phase));
      for (let x = 0; x <= width + 12; x += 12) {
        ctx.lineTo(x, paperWaveY(x, base, layer.amp, layer.freq, phase));
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = tone.shade;
      ctx.save();
      ctx.translate(0, 3);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = layer.fill;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, paperWaveY(0, base, layer.amp, layer.freq, phase));
      for (let x = 0; x <= width + 12; x += 12) {
        ctx.lineTo(x, paperWaveY(x, base, layer.amp, layer.freq, phase));
      }
      ctx.strokeStyle = layer.foam;
      ctx.lineWidth = i === layers.length - 1 ? 2.4 : 1.8;
      ctx.globalAlpha = 0.85;
      ctx.stroke();
      ctx.globalAlpha = 1;

      for (let n = 0; n < 7; n += 1) {
        const x = ((n * 173 + t * (7 + i * 2) + i * 40) % (width + 40)) - 20;
        const y = paperWaveY(x, base, layer.amp, layer.freq, phase) + 7 + (n % 3);
        ctx.fillStyle = layer.foam;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(x, y, 10 + (n % 3) * 3, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    paintFibre(ctx, 0, ground, width, depth, 0.3);
    ctx.fillStyle = tone.shore;
    ctx.fillRect(0, ground, width, 3);
    ctx.fillStyle = tone.edge;
    ctx.globalAlpha = 0.3;
    ctx.fillRect(0, ground + 3, width, 1);
    ctx.globalAlpha = 1;
  }

  function drawWater(ctx, t, reflections, source) {
    if (paperWaterLook === "reflective") drawReflectiveWater(ctx, t, reflections, source);
    else drawPaperWater(ctx, t);
  }

  function launch(kind) {
    const pool = near.length ? near : mid;
    const roof = pool[Math.floor(Math.random() * (pool.length || 1))];
    const x = roof ? roof.x + roof.face * 0.5 : width * 0.5;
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
      const mag = 26 + Math.random() * 58;
      scraps.push({
        x,
        y,
        vx: Math.cos(ang) * mag,
        vy: Math.sin(ang) * mag,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 6,
        w: 3.4 + Math.random() * 3.6,
        h: 2.2 + Math.random() * 2.2,
        color: colors[i % colors.length],
        age: 0,
        life: 1.2 + Math.random() * 0.8,
      });
    }
  }

  function explode(shell) {
    const tone = palette();
    if (shell.kind === "dud") burst(shell.x, shell.y, 16, [tone.scrap[0], tone.scrap[2]]);
    else if (shell.kind === "small") burst(shell.x, shell.y, 28, [tone.scrap[1], tone.scrap[2]]);
    else burst(shell.x, shell.y, 52, tone.scrap);
  }

  function stepFire(ctx, dt) {
    const tone = palette();
    for (let i = shells.length - 1; i >= 0; i -= 1) {
      const shell = shells[i];
      shell.age += dt;
      shell.x += shell.vx * dt;
      shell.y += shell.vy * dt;
      shell.vy += 70 * dt;
      ctx.save();
      ctx.translate(shell.x, shell.y);
      ctx.rotate(-0.4);
      ctx.fillStyle = tone.scrap[2];
      ctx.fillRect(-3, -6, 6, 12);
      ctx.strokeStyle = tone.edge;
      ctx.strokeRect(-3, -6, 6, 12);
      ctx.restore();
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
      bit.vy += 36 * dt;
      bit.vx *= 0.99;
      bit.rot += bit.spin * dt;
      if (bit.age >= bit.life) {
        scraps.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(bit.x, bit.y);
      ctx.rotate(bit.rot);
      ctx.globalAlpha = Math.max(0, 1 - bit.age / bit.life);
      ctx.fillStyle = tone.shade;
      ctx.fillRect(-bit.w / 2 + 1, -bit.h / 2 + 1, bit.w, bit.h);
      ctx.fillStyle = bit.color;
      ctx.fillRect(-bit.w / 2, -bit.h / 2, bit.w, bit.h);
      ctx.strokeStyle = tone.edge;
      ctx.lineWidth = 1;
      ctx.strokeRect(-bit.w / 2, -bit.h / 2, bit.w, bit.h);
      ctx.restore();
    }
  }

  function drawLife(ctx, t, dt) {
    const tone = palette();
    for (const cloud of clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x > width + 80) cloud.x = -90;
      cloudShape(ctx, cloud.x, cloud.y, cloud.s, tone.cloud[0], tone);
    }
    if (tone.sun) {
      ctx.strokeStyle = tone.edge;
      ctx.lineWidth = 1.4;
      for (const bird of birds) {
        bird.x += bird.speed * dt;
        if (bird.x > width + 20) bird.x = -20;
        const flap = Math.sin(t * 6 + bird.phase) * 3;
        ctx.beginPath();
        ctx.moveTo(bird.x - 7, bird.y + flap);
        ctx.quadraticCurveTo(bird.x - 2, bird.y - 3, bird.x, bird.y);
        ctx.quadraticCurveTo(bird.x + 2, bird.y - 3, bird.x + 7, bird.y + flap);
        ctx.stroke();
      }
    }
  }

  function draw(ctx, opts) {
    scheme = opts.scheme || scheme;
    reflections = opts.reflections || "full";
    paintCtx = ctx;
    if (!sky) buildSky();
    if (!city) buildCity();
    const tone = palette();
    const t = (opts.now || 0) / 1000;
    const dt = opts.dt || 0.016;
    ctx.drawImage(sky, 0, 0);
    const starCount = Math.round(64 * tone.stars);
    for (let i = 0; i < starCount; i += 1) {
      const x = hash(i + 2) * width;
      const y = hash(i + 9) * ground * 0.58;
      ctx.globalAlpha = 0.35 + (0.5 + 0.5 * Math.sin(t * 1.4 + i)) * 0.45;
      ctx.fillStyle = tone.star;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    if (opts.drawMoon) opts.drawMoon();
    drawLife(ctx, t, dt);
    ctx.drawImage(city, 0, 0);
    if (opts.beacon > 0.05) {
      for (const b of mid) {
        if (!b.antenna) continue;
        const top = ground - b.h - (b.kind === "peak" ? 16 : 0);
        ctx.fillStyle = `rgba(212, 84, 74, ${0.28 + opts.beacon * 0.55})`;
        ctx.beginPath();
        ctx.arc(b.x + b.face * 0.5, top - 32, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawLights(mid);
    drawNear(ctx);
    drawLights(near);
    if (!plate || plate.width !== width || plate.height !== ground) {
      plate = document.createElement("canvas");
      plate.width = width;
      plate.height = ground;
    }
    const scaleX = ctx.canvas.width / width;
    const scaleY = ctx.canvas.height / height;
    plate.getContext("2d").drawImage(
      ctx.canvas,
      0,
      0,
      ctx.canvas.width,
      ground * scaleY,
      0,
      0,
      width,
      ground,
    );
    drawWater(ctx, t, opts.reflections || "full", plate);
    stepFire(ctx, dt);
  }

  function light(kind, amount) {
    const pool = near.concat(mid);
    if (amount <= 0 || !pool.length) return;
    const tone = kind === "proposal" ? 3 : kind === "cert" ? 2 : 1;
    const picks = Math.min(kind === "proposal" ? 10 : 18, Math.max(3, Math.ceil(amount / 6)));
    for (let n = 0; n < picks; n += 1) {
      const b = pool[Math.floor(Math.random() * pool.length)];
      if (!b.heat.length) continue;
      const idx = Math.floor(Math.random() * b.heat.length);
      b.heat[idx] = 1;
      b.hold[idx] = 0.9;
      b.tone[idx] = tone;
    }
  }

  function decay(dt) {
    for (const layer of [mid, near]) {
      for (const b of layer) {
        for (let i = 0; i < b.heat.length; i += 1) {
          if (b.hold[i] > 0) b.hold[i] -= dt;
          else b.heat[i] = Math.max(0, b.heat[i] - dt * 0.65);
        }
      }
    }
  }

  function hugeCount() {
    return shells.filter((shell) => shell.kind === "huge").length;
  }

  function paperPiece(ctx, draw, fill, tone) {
    ctx.fillStyle = tone.shade;
    ctx.save();
    ctx.translate(2, 2.5);
    draw();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = fill;
    draw();
    ctx.fill();
    ctx.save();
    draw();
    ctx.clip();
    paintFibre(ctx, -30, -36, 64, 56, 0.42);
    ctx.restore();
    ctx.strokeStyle = tone.edge;
    ctx.lineWidth = 1.3;
    draw();
    ctx.stroke();
  }

  function paperSail(ctx, tone, mirror) {
    const hull = () => {
      ctx.beginPath();
      ctx.moveTo(-22, 2);
      ctx.lineTo(22, 2);
      ctx.lineTo(14, 13);
      ctx.lineTo(-14, 13);
      ctx.closePath();
    };
    const main = () => {
      ctx.beginPath();
      ctx.moveTo(1.5, -26);
      ctx.lineTo(1.5, 1);
      ctx.lineTo(17, 1);
      ctx.closePath();
    };
    const jib = () => {
      ctx.beginPath();
      ctx.moveTo(-1.5, -22);
      ctx.lineTo(-1.5, 0);
      ctx.lineTo(-13, 0);
      ctx.closePath();
    };
    paperPiece(ctx, hull, mirror ? (tone.boatWood || tone.side) : tone.boat[0], tone);
    ctx.save();
    hull();
    ctx.clip();
    ctx.strokeStyle = mirror ? "rgba(48, 24, 12, 0.4)" : "rgba(92, 48, 22, 0.38)";
    ctx.lineWidth = 1;
    for (let y = 4.2; y <= 12; y += 2.3) {
      ctx.beginPath();
      ctx.moveTo(-18, y);
      ctx.quadraticCurveTo(-4, y + 0.7, 8, y - 0.3);
      ctx.quadraticCurveTo(14, y - 0.6, 18, y + 0.2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = tone.edge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(0, 2);
    ctx.stroke();
    paperPiece(ctx, main, mirror ? tone.side : tone.boat[1], tone);
    paperPiece(ctx, jib, mirror ? tone.side : tone.boat[2], tone);
  }

  function drawBoat(ctx, boat, layer) {
    const tone = palette();
    ctx.save();
    ctx.globalAlpha = boat.alpha;
    ctx.translate(boat.x, boat.y);
    ctx.scale(boat.scale * 1.35, boat.scale * 1.35);
    if (boat.sink > 0.05) ctx.rotate(boat.sink * 0.5);
    if (layer !== "body") {
      ctx.fillStyle = tone.shade;
      ctx.beginPath();
      ctx.ellipse(2, 15, 22, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      if (paperWaterLook === "reflective" && reflections !== "off") {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-36, 13, 72, 42);
        ctx.clip();
        ctx.globalAlpha = boat.alpha * (reflections === "soft" ? 0.26 : 0.42);
        const wobble = reflections === "full" ? Math.sin(boat.t * 1.7) * 1.1 : 0;
        ctx.translate(wobble, 13);
        ctx.scale(1, -0.7);
        ctx.translate(0, -13);
        paperSail(ctx, tone, true);
        ctx.restore();
      }
    }
    if (layer !== "reflection") paperSail(ctx, tone, false);
    ctx.restore();
  }

  function duckBody(ctx, duck, tone, front) {
    const mallard = duck.mallard;
    const body = mallard ? tone.mallard[0] : tone.duck[0];
    const head = mallard ? tone.mallard[1] : tone.duck[0];
    const bill = mallard ? tone.mallard[2] : tone.duck[2];
    const bodyPath = () => {
      ctx.beginPath();
      if (front) ctx.ellipse(0, 2, 13, 10, 0, 0, Math.PI * 2);
      else ctx.ellipse(-1, 2, 16, 9, 0, 0, Math.PI * 2);
    };
    const headPath = () => {
      ctx.beginPath();
      ctx.arc(front ? 0 : 11, -9, 7.5, 0, Math.PI * 2);
    };
    ctx.fillStyle = tone.shade;
    ctx.beginPath();
    ctx.ellipse(2, 10, front ? 12 : 16, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!front) {
      paperPiece(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(-22, -7);
        ctx.lineTo(-11, 4);
        ctx.closePath();
      }, body, tone);
    }
    paperPiece(ctx, bodyPath, body, tone);
    if (!front) {
      paperPiece(ctx, () => {
        ctx.beginPath();
        ctx.ellipse(-2, 1, 7, 4.2, -0.3, 0, Math.PI * 2);
      }, mallard ? tone.mallard[0] : tone.duck[1], tone);
    }
    paperPiece(ctx, headPath, head, tone);
    ctx.fillStyle = bill;
    ctx.beginPath();
    if (front) ctx.ellipse(0, -5.5, 4.2, 2.2, 0, 0, Math.PI * 2);
    else {
      ctx.moveTo(17, -9);
      ctx.lineTo(25, -7);
      ctx.lineTo(17, -5);
      ctx.closePath();
    }
    ctx.fill();
    ctx.strokeStyle = tone.edge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = tone.ink;
    ctx.beginPath();
    if (front) {
      ctx.arc(-2.6, -11, 1.2, 0, Math.PI * 2);
      ctx.arc(2.6, -11, 1.2, 0, Math.PI * 2);
    } else {
      ctx.arc(12.5, -11, 1.2, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function drawDuck(ctx, duck, scale) {
    const tone = palette();
    const front = duck.turn > 0;
    ctx.save();
    ctx.translate(duck.x, duck.y);
    ctx.scale((front ? 1 : duck.face) * scale * 0.62, scale * 0.62);
    if (paperWaterLook === "reflective" && reflections !== "off") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-28, 11, 56, 28);
      ctx.clip();
      ctx.globalAlpha = reflections === "soft" ? 0.26 : 0.42;
      const wobble = reflections === "full" ? Math.sin(duck.phase * 1.7) * 1.1 : 0;
      ctx.translate(wobble, 11);
      ctx.scale(1, -0.68);
      ctx.translate(0, -11);
      duckBody(ctx, duck, tone, front);
      ctx.restore();
    }
    duckBody(ctx, duck, tone, front);
    ctx.restore();
  }

  function drawMoon(ctx, spot, alpha, heart, beat) {
    if (alpha <= 0.01 && heart <= 0.01) return;
    const tone = palette();
    ctx.save();
    if (alpha > 0.01) {
      ctx.globalAlpha = alpha;
      if (tone.sun) {
        ctx.fillStyle = tone.shade;
        for (let i = 0; i < 12; i += 1) {
          const ang = (Math.PI * 2 * i) / 12;
          ctx.save();
          ctx.translate(spot.x + 3, spot.y + 4);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(spot.r * 0.72, -spot.r * 0.16);
          ctx.lineTo(spot.r * 1.55, 0);
          ctx.lineTo(spot.r * 0.72, spot.r * 0.16);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = tone.sunFace[1];
        for (let i = 0; i < 12; i += 1) {
          const ang = (Math.PI * 2 * i) / 12;
          ctx.save();
          ctx.translate(spot.x, spot.y);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(spot.r * 0.7, -spot.r * 0.15);
          ctx.lineTo(spot.r * 1.48, 0);
          ctx.lineTo(spot.r * 0.7, spot.r * 0.15);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = tone.edge;
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = tone.sunFace[0];
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, spot.r * 0.92, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = tone.edge;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = tone.sunFace[1];
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, spot.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, spot.r * 0.92, 0, Math.PI * 2);
        ctx.clip();
        paintFibre(ctx, spot.x - spot.r, spot.y - spot.r, spot.r * 2, spot.r * 2, 0.4);
        ctx.restore();
      } else {
        ctx.fillStyle = tone.shade;
        ctx.beginPath();
        ctx.arc(spot.x + 4, spot.y + 5, spot.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = tone.moon[0];
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = tone.edge;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.strokeStyle = tone.lip;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, spot.r - 2.2, Math.PI * 1.05, Math.PI * 1.7);
        ctx.stroke();
        ctx.fillStyle = tone.moon[1];
        ctx.beginPath();
        ctx.arc(spot.x - spot.r * 0.28, spot.y - spot.r * 0.12, spot.r * 0.16, 0, Math.PI * 2);
        ctx.arc(spot.x + spot.r * 0.18, spot.y + spot.r * 0.22, spot.r * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
        ctx.clip();
        paintFibre(ctx, spot.x - spot.r, spot.y - spot.r, spot.r * 2, spot.r * 2, 0.38);
        ctx.restore();
      }
    }
    if (heart > 0.01) {
      ctx.globalAlpha = heart;
      const s = spot.r * 1.15 * beat;
      ctx.fillStyle = tone.shade;
      ctx.beginPath();
      ctx.moveTo(spot.x + 3, spot.y + s * 0.7 + 3);
      ctx.bezierCurveTo(spot.x - s * 1.2 + 3, spot.y - s * 0.1 + 3, spot.x - s * 0.5 + 3, spot.y - s + 3, spot.x + 3, spot.y - s * 0.35 + 3);
      ctx.bezierCurveTo(spot.x + s * 0.5 + 3, spot.y - s + 3, spot.x + s * 1.2 + 3, spot.y - s * 0.1 + 3, spot.x + 3, spot.y + s * 0.7 + 3);
      ctx.fill();
      ctx.fillStyle = "#d4544a";
      ctx.beginPath();
      ctx.moveTo(spot.x, spot.y + s * 0.7);
      ctx.bezierCurveTo(spot.x - s * 1.2, spot.y - s * 0.1, spot.x - s * 0.5, spot.y - s, spot.x, spot.y - s * 0.35);
      ctx.bezierCurveTo(spot.x + s * 0.5, spot.y - s, spot.x + s * 1.2, spot.y - s * 0.1, spot.x, spot.y + s * 0.7);
      ctx.fill();
      ctx.strokeStyle = tone.edge;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWinPlane(ctx, pose) {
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
    cutRect(ctx, x, y, bannerW, bannerH, tone.banner, tone);
    ctx.fillStyle = tone.ink;
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 14, y + bannerH * 0.52);
    ctx.fillStyle = tone.shade;
    ctx.beginPath();
    ctx.ellipse(planeX + 30, y + bannerH * 0.64, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone.ufo[0];
    ctx.beginPath();
    ctx.ellipse(planeX + 26, y + bannerH * 0.5, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tone.edge;
    ctx.stroke();
    ctx.fillStyle = tone.ufo[2];
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(planeX + 10 + i * 8, y + bannerH * 0.58, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = tone.ufo[1];
    ctx.beginPath();
    ctx.ellipse(planeX + 26, y + bannerH * 0.26, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tone.edge;
    ctx.stroke();
    ctx.restore();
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
