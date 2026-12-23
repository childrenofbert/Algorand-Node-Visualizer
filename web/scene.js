(() => {
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d", { alpha: false });
  const banner = document.getElementById("banner");
  const buffer = document.createElement("canvas");
  const pctx = buffer.getContext("2d", { alpha: false });
  const savedStyle = localStorage.getItem("nodeSkyStyle");
  let style = savedStyle === "pixel" || savedStyle === "voxel" || savedStyle === "paper" ? savedStyle : "default";
  const savedView = localStorage.getItem("nodeSkyView");
  const aspect = innerWidth / Math.max(1, innerHeight);
  let view = normalizeView(savedView) || (aspect >= 3 ? "banner" : "desktop");
  const wallpaperMode = new URLSearchParams(location.search).get("wallpaper") === "1";
  let scheme = "twilight";
  let schemeFade = null;
  let scenePainted = false;
  const SCHEME_FADE_MS = 6000;
  let schemeMode = "manual";
  let schemeTimes = {
    dawn: { start: "06:00", end: "09:00" },
    daylight: { start: "09:00", end: "17:00" },
    dusk: { start: "17:00", end: "20:00" },
    twilight: { start: "20:00", end: "06:00" },
  };
  let fxScale = 1;
  let seenTest = null;
  let seenHeartbeatTest = null;
  let noBlock = null;
  let boatX = 0;
  let boatReady = false;
  let boatSink = 0;
  const ducks = [];
  let duckPeriodStart = null;
  let duckWanted = new Map();
  let heart = null;
  let winPlane = null;
  let pendingBanner = null;
  let winShow = null;
  const WIN_PLANE_LIFE = 14;

  const shells = [];
  const sparks = [];
  let far = [];
  let mid = [];
  let near = [];
  let beacon = 0;
  let last = performance.now();
  let hidden = document.hidden;
  let pixel = 4;
  let pw = 0;
  let ph = 0;
  let waterTop = 0;
  let shore = 0;
  let pixelSky = null;
  let voxels = [];
  let voxelCells = [];
  let voxelSlots = [];
  let voxelLamps = [];
  let voxelBeacons = [];
  let voxelWin = { heat: new Float32Array(0), hold: new Float32Array(0), tone: new Uint8Array(0) };
  let voxelSky = null;
  let voxelRefl = null;
  let voxelCity = null;
  let voxelDirty = true;
  let voxelMoon = { x: 0, y: 0, r: 16 };
  let voxelWaterY = 0;
  let voxelWaterTop = 0;
  let voxelFlash = 0;
  let voxelFlashAt = { x: 0, y: 0, color: "255, 205, 140" };
  let isoA = 40;
  let isoOx = 0;
  let isoOy = 0;
  let defaultScale = 1;
  let defaultGround = 0;
  let defaultHScale = 1;
  let defaultMoon = null;
  let defaultMoonGlow = null;
  let defaultHeartGlow = null;
  let defaultHeartSprite = null;
  let defaultReflBuf = null;
  let defaultWaterBuf = null;
  let defaultCache = null;
  let defaultSky = null;
  let defaultCity = null;
  let defaultWaterFill = null;
  let defaultWaterFade = null;
  let defaultTwinkleLimit = 0;
  let pixelWaterSrc = null;
  let voxelMoonSprite = null;
  let voxelMoonGlow = null;
  let voxelHeartSprite = null;
  let voxelHeartGlow = null;
  let quality = 1;
  let targetFps = 30;
  let particleLevel = "normal";
  let reflectionLevel = "full";
  let lastPaint = 0;
  let slowScore = 0;
  let fastScore = 0;
  let adaptIgnore = 90;
  let defaultFar = [];
  let defaultMid = [];
  let defaultNear = [];
  const voxelShells = [];
  const voxelSparks = [];
  const voxelRings = [];
  const defaultShells = [];
  const defaultSparks = [];
  const defaultRings = [];
  const defaultFlashes = [];
  const defaultStars = Array.from({ length: 90 }, (_, i) => ({
    x: ((i * 47) % 100) / 100,
    y: ((i * 19) % 58) / 100,
    r: 0.4 + (i % 5) * 0.18,
    a: 0.18 + (i % 7) * 0.08,
  }));

  const SCHEMES = {
    twilight: {
      sun: false,
      stars: 1,
      pixelCel: [0.78, 0.16],
      voxelCel: [0.17, 0.15],
      defaultCel: [0.2, 0.15],
      pixelBands: ["#04080f", "#060c15", "#08101b", "#0a1421", "#0c1927", "#0f1f2f", "#132738", "#182f42", "#1e3648", "#263b4c"],
      pixelClouds: [["#122334", "#1e3448"], ["#0f1d2c", "#1a2d40"], ["#142638", "#2a4256"]],
      pixelFar: "#17293a",
      pixelHaze: "rgba(30, 52, 70, 0.28)",
      pixelFarPal: { body: "#1b3244", shade: "#16293a", edge: "#2b4a60", window: "#3d6d86" },
      pixelBodies: ["#12283a", "#132536", "#15293f", "#112a36"],
      pixelNear: { shade: "#0b1824", edge: "#3e6884", window: "#d7c27a" },
      pixelSide: "#1c3a50",
      pixelIdle: "#0b1620",
      pixelAntenna: "#9ec4d8",
      pixelQuay: "#0b1722",
      pixelQuayEdge: "#2a4a60",
      pixelLampPost: "#0b1722",
      pixelLampHead: "#5a4630",
      pixelLamp: "#ffd9a0",
      pixelWater: "#08141f",
      pixelWaterTint: "rgba(6, 16, 26, 0.42)",
      pixelWaterDeep: "rgba(4, 10, 18, 0.16)",
      pixelSparkle: "rgba(110, 160, 190, 0.22)",
      pixelPath: ["#c9d6a8", "#7f8f74"],
      pixelMoon: ["#e7f0c8", "#cfdcb0", "#bccb9e"],
      pixelMoonHalo: ["#1d3346", "#1a2e41", "#16293a"],
      pixelStars: ["#e2eef8", "#a9c2d6", "#6f8ba2", "#5d7890", "#ffffff"],
      voxelSky: ["#02040a", "#070e1a", "#0f1b2a", "#1a2636"],
      voxelGlow: ["rgba(90, 70, 110, 0.16)", "rgba(40, 70, 100, 0.08)"],
      voxelStar: "205, 222, 238",
      voxelCloud: ["rgba(120, 150, 175, 0.07)", "rgba(10, 16, 26, 0.45)", "rgba(8, 13, 22, 0.55)"],
      voxelFar: "#101c29",
      voxelHaze: "26, 38, 54",
      voxelWater: ["#0b1724", "#02060b"],
      voxelFacades: ["#20384a", "#1d3243", "#26304a", "#1b3640", "#28394a", "#232d44", "#1d3c4a"],
      voxelFog: [22, 34, 50],
      voxelLight: [160, 190, 212],
      voxelDeep: [5, 11, 18],
      voxelTrees: [30, 64, 54],
      voxelLand: [17, 26, 35],
      voxelPark: [18, 34, 32],
      voxelWallZ: [22, 36, 48],
      voxelWallX: [12, 22, 31],
      voxelWallZm: [9, 18, 26],
      voxelWallXm: [6, 12, 18],
      voxelRim: "175, 210, 230",
      voxelEdge: "150, 190, 215",
      voxelLip: "185, 215, 235",
      voxelGlass: [70, 100, 125],
      voxelMist: "60, 90, 115",
      voxelRefl: ["rgba(4, 10, 18, 0.12)", "rgba(3, 7, 12, 0.72)"],
      voxelSparkle: "120, 160, 190",
      voxelPath: "200, 220, 232",
      voxelLamp: 1,
      voxelMoonGlow: ["rgba(170, 200, 220, 0.22)", "rgba(120, 150, 180, 0.07)"],
      voxelMoon: ["#eef3f2", "#b4c3c9"],
      defaultSky: ["#02040a", "#060d18", "#0c1826", "#13202c"],
      defaultHaze: ["rgba(90, 150, 185, 0.18)", "rgba(80, 70, 110, 0.07)", "rgba(70, 150, 190, 0)"],
      defaultStar: "220, 232, 245",
      defaultFar: { fill: "#111d2a", edge: "rgba(90, 130, 160, 0.14)", windows: 0.06 },
      defaultMid: { fill: "#0d1722", edge: "rgba(110, 165, 195, 0.2)", windows: 0.16 },
      defaultNear: { fill: "#0b121a", edge: "rgba(126, 196, 220, 0.26)", windows: 0.3 },
      defaultShade: "#0a121a",
      defaultGlass: ["rgba(120, 160, 190, 0.06)", "rgba(0, 0, 0, 0.32)"],
      defaultSheen: "150, 195, 225",
      defaultIdle: "70, 100, 120",
      defaultFarHaze: "14, 26, 38",
      defaultMidHaze: "10, 18, 28",
      defaultWater: ["#08121b", "#03070b"],
      defaultWaterFade: ["rgba(6, 12, 18, 0.08)", "rgba(3, 6, 10, 0.7)"],
      defaultSparkle: "120, 170, 200",
      defaultPath: "215, 225, 220",
      defaultShore: "rgba(120, 170, 200, 0.22)",
      defaultMoon: ["#f4f6ee", "#c8d2d2"],
      defaultMoonGlow: ["rgba(190, 210, 225, 0.16)", "rgba(130, 160, 190, 0.05)"],
      boatHull: ["#4d7390", "#1b3244"],
      boatHullMirror: ["#3a5c74", "#1a3040"],
      boatMast: "#cfdcb0",
      boatMastMirror: "#8aa090",
      boatSail: "#e7f0c8",
      boatSailMirror: "#9aaf96",
      boatSail2: "#cfdcb0",
      boatSail2Mirror: "#84967e",
      boatFlag: "#f0c36a",
      boatFlagMirror: "#b08948",
      boatShadow: "rgba(4, 10, 16, 0.34)",
      boatSplash: "#9ec4d8",
      boatMirror: 1,
    },
    dawn: {
      sun: true,
      stars: 0.28,
      pixelCel: [0.2, 0.46],
      voxelCel: [0.16, 0.42],
      defaultCel: [0.18, 0.28],
      pixelBands: ["#6d7eae", "#7e86b4", "#9a88ae", "#c4929c", "#e0a08c", "#f0b484", "#f6c494", "#f8d2a6", "#f2c49c", "#e4b48c"],
      pixelClouds: [["#d8a8a4", "#f0c8b4"], ["#c898a0", "#e8b8b0"], ["#e0b0a0", "#f4d0b8"]],
      pixelFar: "#c48878",
      pixelHaze: "rgba(232, 170, 140, 0.28)",
      pixelFarPal: { body: "#c4a090", shade: "#a88878", edge: "#e0c0a8", window: "#8aa0b0" },
      pixelBodies: ["#d2b09a", "#c8a690", "#d8b8a0", "#c4a48e"],
      pixelNear: { shade: "#a88874", edge: "#f0d4bc", window: "#7a90a0" },
      pixelSide: "#b89884",
      pixelIdle: "#4a5c68",
      pixelAntenna: "#6a5848",
      pixelQuay: "#8a6a58",
      pixelQuayEdge: "#c4a088",
      pixelLampPost: "#6a5040",
      pixelLampHead: "#8a6848",
      pixelLamp: "#e8c090",
      pixelWater: "#c4a090",
      pixelWaterTint: "rgba(196, 140, 110, 0.28)",
      pixelWaterDeep: "rgba(120, 80, 70, 0.12)",
      pixelSparkle: "rgba(255, 220, 180, 0.28)",
      pixelPath: ["#ffe2b0", "#e0b080"],
      pixelMoon: ["#ffe7a8", "#f0c878", "#e0a858"],
      pixelMoonHalo: ["#f0c090", "#e8b080", "#d89870"],
      pixelStars: ["#fff6ea", "#f0d8c8", "#d8c0b0", "#c8b0a0", "#ffffff"],
      voxelSky: ["#6a78a8", "#c4929a", "#f0b488", "#f6d0a4"],
      voxelGlow: ["rgba(255, 170, 120, 0.28)", "rgba(255, 190, 140, 0.12)"],
      voxelStar: "255, 236, 220",
      voxelCloud: ["rgba(255, 210, 180, 0.16)", "rgba(232, 170, 150, 0.28)", "rgba(210, 150, 140, 0.22)"],
      voxelFar: "#c48878",
      voxelHaze: "232, 176, 148",
      voxelWater: ["#d4a888", "#8a6858"],
      voxelFacades: ["#c4a898", "#b89888", "#d0b4a0", "#c0a090", "#d4b8a4", "#c8aa98", "#bca090"],
      voxelFog: [220, 176, 156],
      voxelLight: [255, 214, 170],
      voxelDeep: [62, 48, 52],
      voxelTrees: [62, 110, 72],
      voxelLand: [168, 132, 112],
      voxelPark: [92, 128, 86],
      voxelWallZ: [150, 116, 98],
      voxelWallX: [128, 98, 84],
      voxelWallZm: [110, 84, 72],
      voxelWallXm: [96, 74, 64],
      voxelRim: "255, 230, 200",
      voxelEdge: "240, 200, 170",
      voxelLip: "255, 236, 210",
      voxelGlass: [58, 52, 56],
      voxelMist: "232, 180, 150",
      voxelRefl: ["rgba(180, 120, 90, 0.1)", "rgba(90, 60, 50, 0.45)"],
      voxelSparkle: "255, 214, 170",
      voxelPath: "255, 226, 180",
      voxelLamp: 0.35,
      voxelMoonGlow: ["rgba(255, 210, 140, 0.34)", "rgba(255, 170, 100, 0.12)"],
      voxelMoon: ["#fff1c4", "#f0c070"],
      defaultSky: ["#6a78a8", "#b8889c", "#f0b080", "#f6d0a0"],
      defaultHaze: ["rgba(255, 180, 120, 0.28)", "rgba(255, 150, 130, 0.12)", "rgba(255, 190, 140, 0)"],
      defaultStar: "255, 236, 220",
      defaultFar: { fill: "#c4a090", edge: "rgba(255, 220, 190, 0.28)", windows: 0.04 },
      defaultMid: { fill: "#b89080", edge: "rgba(255, 226, 200, 0.32)", windows: 0.05 },
      defaultNear: { fill: "#a88070", edge: "rgba(255, 232, 210, 0.36)", windows: 0.06 },
      defaultShade: "#8a6858",
      defaultGlass: ["rgba(255, 230, 200, 0.12)", "rgba(80, 50, 40, 0.18)"],
      defaultSheen: "255, 220, 180",
      defaultIdle: "90, 110, 124",
      defaultFarHaze: "232, 176, 148",
      defaultMidHaze: "210, 150, 128",
      defaultWater: ["#d0a484", "#8a6454"],
      defaultWaterFade: ["rgba(180, 120, 90, 0.08)", "rgba(80, 50, 40, 0.42)"],
      defaultSparkle: "255, 214, 170",
      defaultPath: "255, 226, 180",
      defaultShore: "rgba(255, 214, 170, 0.35)",
      defaultMoon: ["#fff4cc", "#f0c878"],
      defaultMoonGlow: ["rgba(255, 210, 140, 0.32)", "rgba(255, 170, 100, 0.1)"],
      boatHull: ["#6a90a8", "#3d5c70"],
      boatHullMirror: ["#8a6848", "#6a5040"],
      boatMast: "#6a5840",
      boatMastMirror: "#8a7050",
      boatSail: "#fff6e4",
      boatSailMirror: "#e0c8a8",
      boatSail2: "#f0e0c4",
      boatSail2Mirror: "#d0b898",
      boatFlag: "#e07040",
      boatFlagMirror: "#c06038",
      boatShadow: "rgba(80, 50, 40, 0.22)",
      boatSplash: "#f0d0b0",
      boatMirror: 0.72,
    },
    daylight: {
      sun: true,
      stars: 0,
      pixelCel: [0.74, 0.13],
      voxelCel: [0.78, 0.14],
      defaultCel: [0.78, 0.13],
      pixelBands: ["#3d86c8", "#4a90cc", "#5898d0", "#68a2d4", "#78acd8", "#8ab6dc", "#9cc0e0", "#aecae6", "#c0d6ec", "#d0e0f0"],
      pixelClouds: [["#e8f2fa", "#ffffff"], ["#dceaf6", "#f4f8fc"], ["#e4f0f8", "#ffffff"]],
      pixelFar: "#8aadc4",
      pixelHaze: "rgba(180, 210, 230, 0.22)",
      pixelFarPal: { body: "#8aa0b0", shade: "#748898", edge: "#c0d0dc", window: "#6a8494" },
      pixelBodies: ["#c4b8a4", "#b8ac98", "#d0c4b0", "#b0a490"],
      pixelNear: { shade: "#9a8c78", edge: "#efe6d4", window: "#6a8494" },
      pixelSide: "#a89884",
      pixelIdle: "#3d5464",
      pixelAntenna: "#5a5048",
      pixelQuay: "#8a8478",
      pixelQuayEdge: "#c8c0b0",
      pixelLampPost: "#6a6458",
      pixelLampHead: "#7a7468",
      pixelLamp: "#c8c0b0",
      pixelWater: "#3d7eae",
      pixelWaterTint: "rgba(40, 110, 160, 0.22)",
      pixelWaterDeep: "rgba(20, 60, 100, 0.12)",
      pixelSparkle: "rgba(230, 244, 255, 0.32)",
      pixelPath: ["#fff4c8", "#e8d890"],
      pixelMoon: ["#fff4b0", "#ffe070", "#f0c840"],
      pixelMoonHalo: ["#ffe9a0", "#f0d070", "#e0c050"],
      pixelStars: ["#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff"],
      voxelSky: ["#3d86c8", "#5a9ad0", "#8ab8dc", "#c4dcf0"],
      voxelGlow: ["rgba(255, 244, 200, 0.22)", "rgba(180, 214, 240, 0.1)"],
      voxelStar: "255, 255, 255",
      voxelCloud: ["rgba(255, 255, 255, 0.28)", "rgba(230, 240, 248, 0.45)", "rgba(210, 226, 238, 0.35)"],
      voxelFar: "#8aadc4",
      voxelHaze: "180, 206, 224",
      voxelWater: ["#3d7eae", "#1d4e74"],
      voxelFacades: ["#c8c0b4", "#b8b0a4", "#d0c8bc", "#c0b8ac", "#d4ccc0", "#c4bcb0", "#b4aca0"],
      voxelFog: [176, 198, 214],
      voxelLight: [255, 244, 214],
      voxelDeep: [32, 48, 64],
      voxelTrees: [54, 122, 68],
      voxelLand: [168, 160, 146],
      voxelPark: [78, 132, 74],
      voxelWallZ: [140, 132, 118],
      voxelWallX: [118, 112, 100],
      voxelWallZm: [90, 110, 124],
      voxelWallXm: [74, 96, 112],
      voxelRim: "255, 255, 255",
      voxelEdge: "230, 236, 240",
      voxelLip: "255, 255, 255",
      voxelGlass: [42, 58, 72],
      voxelMist: "190, 214, 230",
      voxelRefl: ["rgba(40, 100, 140, 0.08)", "rgba(16, 48, 78, 0.4)"],
      voxelSparkle: "230, 244, 255",
      voxelPath: "255, 244, 200",
      voxelLamp: 0,
      voxelMoonGlow: ["rgba(255, 236, 160, 0.38)", "rgba(255, 210, 90, 0.12)"],
      voxelMoon: ["#fff8d0", "#ffe070"],
      defaultSky: ["#3d86c8", "#5a9ad0", "#8ab8dc", "#c8def0"],
      defaultHaze: ["rgba(255, 244, 200, 0.2)", "rgba(180, 214, 240, 0.1)", "rgba(200, 224, 240, 0)"],
      defaultStar: "255, 255, 255",
      defaultFar: { fill: "#b0b8c0", edge: "rgba(255, 255, 255, 0.28)", windows: 0.03 },
      defaultMid: { fill: "#c4b8a4", edge: "rgba(255, 250, 240, 0.34)", windows: 0.04 },
      defaultNear: { fill: "#b0a490", edge: "rgba(255, 252, 244, 0.4)", windows: 0.05 },
      defaultShade: "#8a8070",
      defaultGlass: ["rgba(255, 255, 255, 0.16)", "rgba(40, 60, 80, 0.16)"],
      defaultSheen: "255, 255, 255",
      defaultIdle: "70, 100, 120",
      defaultFarHaze: "180, 206, 224",
      defaultMidHaze: "160, 190, 210",
      defaultWater: ["#3d7eae", "#1d4e74"],
      defaultWaterFade: ["rgba(40, 100, 140, 0.06)", "rgba(16, 48, 78, 0.38)"],
      defaultSparkle: "230, 244, 255",
      defaultPath: "255, 244, 200",
      defaultShore: "rgba(230, 244, 255, 0.4)",
      defaultMoon: ["#fff8d4", "#ffe070"],
      defaultMoonGlow: ["rgba(255, 236, 160, 0.36)", "rgba(255, 210, 90, 0.12)"],
      boatHull: ["#7aa0b8", "#4a6c80"],
      boatHullMirror: ["#3d6a88", "#2a4c64"],
      boatMast: "#5a5040",
      boatMastMirror: "#4a6880",
      boatSail: "#ffffff",
      boatSailMirror: "#d0e0ea",
      boatSail2: "#eef4f8",
      boatSail2Mirror: "#c0d4e0",
      boatFlag: "#e07040",
      boatFlagMirror: "#c06038",
      boatShadow: "rgba(20, 50, 70, 0.2)",
      boatSplash: "#e8f4fc",
      boatMirror: 0.7,
    },
    dusk: {
      sun: true,
      stars: 0.42,
      pixelCel: [0.8, 0.44],
      voxelCel: [0.84, 0.4],
      defaultCel: [0.82, 0.27],
      pixelBands: ["#1c1434", "#2c1840", "#4a2048", "#6e2850", "#9a3450", "#c44844", "#e0683c", "#f08844", "#e07040", "#c45038"],
      pixelClouds: [["#6a3058", "#a05060"], ["#5a2848", "#8a4058"], ["#7a3850", "#b05858"]],
      pixelFar: "#6a3048",
      pixelHaze: "rgba(180, 70, 60, 0.26)",
      pixelFarPal: { body: "#5a3850", shade: "#3e2840", edge: "#8a5060", window: "#6a4860" },
      pixelBodies: ["#4a3048", "#422c44", "#523450", "#3e2a42"],
      pixelNear: { shade: "#2e2034", edge: "#8a5060", window: "#6a4860" },
      pixelSide: "#3a2840",
      pixelIdle: "#241828",
      pixelAntenna: "#c8a090",
      pixelQuay: "#2a1c28",
      pixelQuayEdge: "#6a4050",
      pixelLampPost: "#2a1c28",
      pixelLampHead: "#6a4838",
      pixelLamp: "#ffd0a0",
      pixelWater: "#2a1830",
      pixelWaterTint: "rgba(80, 30, 40, 0.32)",
      pixelWaterDeep: "rgba(20, 8, 16, 0.16)",
      pixelSparkle: "rgba(255, 170, 120, 0.22)",
      pixelPath: ["#ffc090", "#c07058"],
      pixelMoon: ["#ffd0a0", "#f0a060", "#e08040"],
      pixelMoonHalo: ["#c06050", "#a04848", "#803848"],
      pixelStars: ["#ffe8dc", "#e0c0c8", "#b090a8", "#907088", "#ffffff"],
      voxelSky: ["#1c1434", "#4a2048", "#c44844", "#f08844"],
      voxelGlow: ["rgba(255, 120, 70, 0.26)", "rgba(180, 60, 80, 0.12)"],
      voxelStar: "255, 220, 210",
      voxelCloud: ["rgba(255, 150, 110, 0.12)", "rgba(80, 30, 50, 0.4)", "rgba(50, 20, 40, 0.45)"],
      voxelFar: "#5a3048",
      voxelHaze: "120, 50, 60",
      voxelWater: ["#3a2038", "#120810"],
      voxelFacades: ["#5a3c52", "#4e344c", "#644460", "#523850", "#5e4058", "#483048", "#563c54"],
      voxelFog: [90, 48, 64],
      voxelLight: [255, 170, 120],
      voxelDeep: [18, 8, 16],
      voxelTrees: [36, 64, 48],
      voxelLand: [48, 32, 42],
      voxelPark: [32, 52, 40],
      voxelWallZ: [58, 38, 50],
      voxelWallX: [40, 26, 36],
      voxelWallZm: [28, 16, 24],
      voxelWallXm: [20, 12, 18],
      voxelRim: "255, 180, 140",
      voxelEdge: "220, 140, 120",
      voxelLip: "255, 190, 150",
      voxelGlass: [90, 60, 80],
      voxelMist: "140, 60, 70",
      voxelRefl: ["rgba(60, 20, 30, 0.14)", "rgba(12, 6, 10, 0.7)"],
      voxelSparkle: "255, 160, 110",
      voxelPath: "255, 190, 140",
      voxelLamp: 0.7,
      voxelMoonGlow: ["rgba(255, 160, 90, 0.3)", "rgba(220, 90, 60, 0.1)"],
      voxelMoon: ["#ffe0b0", "#f0a060"],
      defaultSky: ["#1c1434", "#4a2048", "#c44844", "#f08844"],
      defaultHaze: ["rgba(255, 120, 70, 0.26)", "rgba(180, 60, 90, 0.12)", "rgba(255, 140, 80, 0)"],
      defaultStar: "255, 220, 210",
      defaultFar: { fill: "#3a2840", edge: "rgba(255, 160, 120, 0.18)", windows: 0.05 },
      defaultMid: { fill: "#2e2036", edge: "rgba(255, 170, 130, 0.22)", windows: 0.1 },
      defaultNear: { fill: "#241828", edge: "rgba(255, 180, 140, 0.26)", windows: 0.16 },
      defaultShade: "#140c18",
      defaultGlass: ["rgba(255, 160, 120, 0.08)", "rgba(0, 0, 0, 0.34)"],
      defaultSheen: "255, 170, 130",
      defaultIdle: "90, 60, 70",
      defaultFarHaze: "90, 36, 48",
      defaultMidHaze: "60, 24, 36",
      defaultWater: ["#2a1830", "#10080e"],
      defaultWaterFade: ["rgba(60, 20, 30, 0.1)", "rgba(10, 4, 8, 0.68)"],
      defaultSparkle: "255, 160, 110",
      defaultPath: "255, 190, 140",
      defaultShore: "rgba(255, 160, 110, 0.28)",
      defaultMoon: ["#ffe4b8", "#f0a060"],
      defaultMoonGlow: ["rgba(255, 160, 90, 0.28)", "rgba(220, 90, 60, 0.08)"],
      boatHull: ["#6a4860", "#2a1830"],
      boatHullMirror: ["#4a3048", "#241828"],
      boatMast: "#e0c0a8",
      boatMastMirror: "#8a6070",
      boatSail: "#f4e0d0",
      boatSailMirror: "#a08088",
      boatSail2: "#e0c8b8",
      boatSail2Mirror: "#886878",
      boatFlag: "#f0c36a",
      boatFlagMirror: "#b08948",
      boatShadow: "rgba(16, 8, 12, 0.34)",
      boatSplash: "#e0b0a0",
      boatMirror: 0.85,
    },
  };

  function look() {
    return SCHEMES[scheme] || SCHEMES.twilight;
  }

  function blitCanvas(src) {
    const smoothing = ctx.imageSmoothingEnabled;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
    ctx.restore();
    ctx.imageSmoothingEnabled = smoothing;
  }

  function canvasScale() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1);
    const maxWidth = wallpaperMode ? innerWidth : style === "voxel" ? 2560 : 1920;
    const fit = Math.min(1, maxWidth / Math.max(1, innerWidth));
    return dpr * fit * quality;
  }

  function resizeCanvas() {
    const scale = canvasScale();
    canvas.width = Math.max(1, Math.floor(innerWidth * scale));
    canvas.height = Math.max(1, Math.floor(innerHeight * scale));
    ctx.setTransform(canvas.width / innerWidth, 0, 0, canvas.height / innerHeight, 0, 0);
    ctx.imageSmoothingEnabled = style !== "pixel";
    defaultCache = null;
    defaultSky = null;
    defaultCity = null;
    defaultReflBuf = null;
    defaultWaterBuf = null;
    defaultWaterFill = null;
    defaultWaterFade = null;
    voxelDirty = true;
    voxelMoonSprite = null;
    voxelMoonGlow = null;
    voxelHeartSprite = null;
    voxelHeartGlow = null;
    canvas.style.imageRendering = style === "pixel" ? "pixelated" : "auto";
    adaptIgnore = 90;
    slowScore = 0;
    fastScore = 0;
  }

  function normalizeView(value) {
    if (value === "banner" || value === "4:1" || value === "wide") return "banner";
    if (value === "desktop" || value === "21:9" || value === "16:9" || value === "standard") return "desktop";
    return "";
  }

  function layoutView() {
    if (view === "banner") return "4:1";
    return innerWidth / Math.max(1, innerHeight) >= 2.05 ? "21:9" : "16:9";
  }

  function resize() {
    resizeCanvas();
    const wide = layoutView() === "4:1";
    const ultra = layoutView() === "21:9";
    fxScale = wide ? 0.6 : 1;
    pixel = wide ? 3 : innerWidth > 1600 ? 4 : 3;
    defaultScale = ultra
      ? Math.max(0.92, Math.min(1.18, innerHeight / 1012))
      : Math.max(0.92, Math.min(1.18, innerWidth / 1800));
    pw = Math.ceil(innerWidth / pixel);
    ph = Math.ceil(innerHeight / pixel);
    buffer.width = pw;
    buffer.height = ph;
    pctx.imageSmoothingEnabled = false;
    waterTop = Math.floor(ph * (wide ? 0.8 : ultra ? 0.76 : 0.78));
    shore = waterTop;
    if (style === "pixel") layoutSkyline();
    else if (style === "voxel") layoutVoxels();
    else if (style === "paper" && window.NodePaper) {
      NodePaper.setScheme(scheme);
      NodePaper.layout(innerWidth, innerHeight, layoutView());
    }
    else layoutDefaultSkyline();
    canvas.style.imageRendering = style === "pixel" ? "pixelated" : "auto";
  }

  function clearEffects() {
    shells.length = 0;
    sparks.length = 0;
    voxelShells.length = 0;
    voxelSparks.length = 0;
    voxelRings.length = 0;
    defaultShells.length = 0;
    defaultSparks.length = 0;
    defaultRings.length = 0;
    defaultFlashes.length = 0;
    if (window.NodePaper) NodePaper.reset();
  }

  function setStyle(next) {
    const chosen = next === "voxel" || next === "pixel" || next === "paper" ? next : "default";
    if (chosen === style) return;
    style = chosen;
    localStorage.setItem("nodeSkyStyle", style);
    clearEffects();
    quality = 1;
    targetFps = 30;
    ctx.imageSmoothingEnabled = style !== "pixel";
    canvas.style.imageRendering = style === "pixel" ? "pixelated" : "auto";
    scenePainted = false;
    schemeFade = null;
    resize();
  }

  function clockMinutes(value) {
    if (typeof value !== "string") return null;
    const parts = value.split(":");
    if (parts.length !== 2) return null;
    const hour = Number(parts[0]);
    const minute = Number(parts[1]);
    if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
    return hour * 60 + minute;
  }

  function schemeForNow() {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    for (const name of ["dawn", "daylight", "dusk", "twilight"]) {
      const span = schemeTimes[name];
      const start = clockMinutes(span && span.start);
      const end = clockMinutes(span && span.end);
      if (start === null || end === null || start === end) continue;
      const inside = start < end ? mins >= start && mins < end : mins >= start || mins < end;
      if (inside) return name;
    }
    return "twilight";
  }

  function beginSchemeFade() {
    if (!scenePainted || canvas.width < 2 || canvas.height < 2) return;
    const snap = document.createElement("canvas");
    snap.width = canvas.width;
    snap.height = canvas.height;
    snap.getContext("2d").drawImage(canvas, 0, 0);
    schemeFade = { snap, start: performance.now() };
  }

  function drawSchemeFade(now) {
    if (!schemeFade) return;
    const t = Math.min(1, (now - schemeFade.start) / SCHEME_FADE_MS);
    if (t >= 1) {
      schemeFade = null;
      return;
    }
    const fade = t * t * (3 - 2 * t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1 - fade;
    ctx.drawImage(schemeFade.snap, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  function setScheme(next) {
    const chosen = next === "dawn" || next === "daylight" || next === "dusk" ? next : "twilight";
    if (chosen === scheme) return;
    beginSchemeFade();
    scheme = chosen;
    if (window.NodePaper) NodePaper.setScheme(scheme);
    pixelSky = null;
    defaultCache = null;
    defaultSky = null;
    defaultCity = null;
    defaultMoon = null;
    defaultMoonGlow = null;
    defaultHeartGlow = null;
    defaultHeartSprite = null;
    defaultWaterFill = null;
    defaultWaterFade = null;
    voxelDirty = true;
    voxelMoonSprite = null;
    voxelMoonGlow = null;
    voxelHeartSprite = null;
    voxelHeartGlow = null;
    resize();
  }

  function setView(next) {
    const chosen = normalizeView(next) || "desktop";
    if (chosen === view) return;
    view = chosen;
    localStorage.setItem("nodeSkyView", view);
    clearEffects();
    resize();
  }

  function applySettings(data) {
    if (!data || typeof data !== "object") return;
    if (data.style === "default" || data.style === "pixel" || data.style === "voxel" || data.style === "paper") setStyle(data.style);
    if (normalizeView(data.view)) setView(data.view);
    if (data.fps === 15 || data.fps === 30 || data.fps === 60 || data.fps === 120) targetFps = data.fps;
    if (data.particles === "few" || data.particles === "normal" || data.particles === "many") particleLevel = data.particles;
    if (data.reflections === "off" || data.reflections === "soft" || data.reflections === "full") reflectionLevel = data.reflections;
    if (data.schemeMode === "manual" || data.schemeMode === "clock") schemeMode = data.schemeMode;
    if (data.schemeTimes && typeof data.schemeTimes === "object") schemeTimes = data.schemeTimes;
    if (schemeMode === "clock") setScheme(schemeForNow());
    else if (data.scheme === "twilight" || data.scheme === "dawn" || data.scheme === "daylight" || data.scheme === "dusk") setScheme(data.scheme);
    const test = Number(data.test) || 0;
    if (seenTest === null) seenTest = test;
    else if (test > seenTest) {
      seenTest = test;
      startWinShow();
      if (pendingBanner) {
        launchWinPlane(pendingBanner);
        pendingBanner = null;
      } else {
        fetch("/api/banner").then((r) => r.json()).then(launchWinPlane).catch(() => {});
      }
    }
    const heartbeatTest = Number(data.heartbeatTest) || 0;
    if (seenHeartbeatTest === null) seenHeartbeatTest = heartbeatTest;
    else if (heartbeatTest > seenHeartbeatTest) {
      seenHeartbeatTest = heartbeatTest;
      launchHeart();
    }
    applyDucks(data.ducks);
  }

  function pollSettings() {
    fetch("/api/settings").then((r) => r.json()).then((data) => {
      if (!data.style || !data.view || data.fps == null || !data.particles || !data.reflections) {
        fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ style, view, fps: targetFps, particles: particleLevel, reflections: reflectionLevel }),
        }).catch(() => {});
      }
      applySettings(data);
    }).catch(() => {});
  }

  function rect(x, y, w, h, color) {
    pctx.fillStyle = color;
    pctx.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0));
  }

  function makeBuilding(x, spec, seed, layer) {
    const w = spec.w;
    const h = spec.h;
    const cols = Math.max(2, Math.floor((w - 3) / 3));
    const rows = Math.max(3, Math.floor((h - 5) / 4));
    return {
      x,
      w,
      h,
      kind: spec.kind,
      layer,
      antenna: false,
      seed,
      cols,
      rows,
      heat: new Float32Array(cols * rows),
      hold: new Float32Array(cols * rows),
      tone: new Uint8Array(cols * rows),
    };
  }

  function placeLayer(layer, baseH, recipes) {
    const buildings = [];
    let x = -2;
    let i = 0;
    let lastGap = true;
    while (x < pw) {
      let spec = recipes[Math.floor(cellHash(i, layer, 1) * recipes.length)];
      if (spec.kind === "gap" && lastGap) spec = recipes.find((r) => r.kind !== "gap");
      if (spec.kind === "gap") {
        x += Math.round(spec.w * (0.6 + cellHash(i, layer, 2) * 0.8));
        lastGap = true;
        i += 1;
        continue;
      }
      lastGap = false;
      const t = Math.max(0, Math.min(1, x / Math.max(1, pw)));
      const cluster = 0.45 * Math.exp(-(((t - 0.3) / 0.12) ** 2)) + 0.35 * Math.exp(-(((t - 0.72) / 0.1) ** 2));
      const skyline = layer === 0 ? 0.85 + cluster * 0.5 : 0.72 + cluster;
      const w = Math.max(6, Math.round(spec.w * (0.85 + cellHash(i, layer, 4) * 0.35)));
      const h = Math.max(10, Math.min(Math.round(shore * 0.66), Math.round(spec.h * baseH * (0.8 + cellHash(i, layer, 3) * 0.4) * skyline)));
      buildings.push(makeBuilding(x, { ...spec, w, h }, i + layer * 17, layer));
      x += w + Math.round((spec.gap || 3) * (0.5 + cellHash(i, layer, 5)));
      i += 1;
    }
    return buildings;
  }

  function layoutSkyline() {
    const hs = layoutView() === "4:1" ? 0.62 : layoutView() === "21:9" ? 0.88 : 1;
    far = placeLayer(0, 0.72 * hs, [
      { kind: "block", w: 10, h: 28, gap: 2 },
      { kind: "tower", w: 8, h: 46, gap: 3 },
      { kind: "gap", w: 5 },
      { kind: "slab", w: 14, h: 24, gap: 2 },
      { kind: "setback", w: 11, h: 40, gap: 3 },
      { kind: "block", w: 9, h: 32, gap: 4 },
      { kind: "tower", w: 7, h: 52, gap: 2 },
      { kind: "gap", w: 6 },
    ]);
    mid = placeLayer(1, hs, [
      { kind: "slab", w: 18, h: 32, gap: 5 },
      { kind: "gap", w: 6 },
      { kind: "needle", w: 8, h: 92, gap: 4 },
      { kind: "block", w: 12, h: 24, gap: 4 },
      { kind: "setback", w: 15, h: 58, gap: 5 },
      { kind: "gap", w: 7 },
      { kind: "twin", w: 20, h: 46, gap: 4 },
      { kind: "tower", w: 10, h: 70, gap: 5 },
      { kind: "slab", w: 16, h: 36, gap: 4 },
      { kind: "gap", w: 5 },
      { kind: "setback", w: 13, h: 64, gap: 4 },
      { kind: "block", w: 14, h: 22, gap: 6 },
      { kind: "needle", w: 9, h: 80, gap: 4 },
      { kind: "gap", w: 6 },
    ]);
    near = [];
    const tallest = [...mid].filter((b) => b.x > 8 && b.x + b.w < pw - 8).sort((a, b) => b.h - a.h).slice(0, 4);
    for (const building of tallest) building.antenna = true;
    pixelSky = null;
  }

  function launch(kind) {
    if (style === "voxel") {
      launchVoxel(kind);
      return;
    }
    if (style === "default") {
      launchDefault(kind);
      return;
    }
    if (style === "paper" && window.NodePaper) {
      NodePaper.launch(kind);
      return;
    }
    const pool = mid.length ? mid : near;
    const open = pool.filter((b) => b.x > pw * 0.18 && b.x < pw * 0.78);
    const roof = (open.length ? open : pool)[Math.floor(Math.random() * (open.length || pool.length || 1))];
    const x = roof ? roof.x + roof.w * 0.5 : pw * 0.5;
    const y = shore - (roof ? roof.h : 20);
    shells.push({
      kind,
      x,
      y,
      vx: (Math.random() - 0.5) * 8,
      vy: kind === "huge" ? -78 : kind === "small" ? -64 : -52,
      target: ph * (kind === "dud" ? 0.4 : kind === "small" ? 0.3 : 0.22),
      age: 0,
    });
  }

  function addSpark(x, y, vx, vy, color, life) {
    sparks.push({ x, y, vx, vy, color, life, age: 0 });
    const sparkCap = Math.round(700 * particleScale());
    if (sparks.length > sparkCap) sparks.splice(0, sparks.length - sparkCap);
  }

  function burst(x, y, count, color, speed, life) {
    const scale = layoutView() === "4:1" ? 0.8 : 1;
    count = scaledCount(count);
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const mag = speed * scale * (0.45 + Math.random() * 0.7);
      addSpark(x, y, Math.cos(ang) * mag, Math.sin(ang) * mag, color, life);
    }
  }

  function explode(shell) {
    if (shell.kind === "dud") {
      burst(shell.x, shell.y, 10, "#f0d7a2", 13, 0.8);
      return;
    }
    if (shell.kind === "small") {
      burst(shell.x, shell.y, 32, "#7ee0ff", 25, 1.2);
      burst(shell.x, shell.y, 14, "#eaf9ff", 14, 0.9);
      return;
    }
    burst(shell.x, shell.y, 56, "#f0c36a", 37, 1.8);
    burst(shell.x, shell.y, 28, "#fff4d2", 23, 1.5);
    burst(shell.x, shell.y, 22, "#7ee0ff", 29, 1.4);
    window.setTimeout(() => {
      burst(shell.x - 13, shell.y + 4, 16, "#f0c36a", 17, 1);
      burst(shell.x + 14, shell.y - 3, 16, "#fff4d2", 17, 1);
    }, 160);
  }

  function applyStatus(status) {
    if (!status) return;
    if (typeof status.noBlock === "number") noBlock = status.noBlock;
    else if (status.noBlock === null) noBlock = null;
    if (status.banner) {
      banner.hidden = false;
      banner.textContent = status.banner;
    } else if (status.banner === null) {
      banner.hidden = true;
    }
  }

  function waterBand() {
    if (style === "voxel") {
      const top = voxelWaterY || innerHeight * 0.76;
      return { top, bottom: innerHeight, depth: innerHeight - top };
    }
    if (style === "default") {
      const top = defaultGround || innerHeight * 0.86;
      return { top, bottom: innerHeight, depth: innerHeight - top };
    }
    if (style === "paper") {
      const top = window.NodePaper ? NodePaper.ground() : innerHeight * 0.86;
      return { top: top || innerHeight * 0.86, bottom: innerHeight, depth: innerHeight - (top || innerHeight * 0.86) };
    }
    const top = innerHeight * (waterTop / Math.max(1, ph));
    return { top, bottom: innerHeight, depth: innerHeight - top };
  }

  function waterLine() {
    return waterBand().top;
  }

  function boatWaterY() {
    const band = waterBand();
    return band.top + band.depth * 0.58;
  }

  function boatTarget() {
    if (typeof noBlock !== "number") return null;
    if (noBlock <= 0) return 1;
    const clamped = Math.max(1, Math.min(100, noBlock));
    return (100 - clamped) / 99;
  }

  function heartAge() {
    return heart ? (performance.now() - heart.start) / 1000 : 0;
  }

  function launchHeart() {
    const now = performance.now();
    if (heart && heartAge() < heart.fade + heart.hold) {
      heart.start = now - Math.min(heartAge(), heart.fade) * 1000;
      return;
    }
    heart = { start: now, fade: 2.6, hold: 60 };
  }

  function heartPoint(t, scale) {
    const s = Math.sin(t);
    return {
      x: 16 * s * s * s * scale,
      y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale,
    };
  }

  function moonMix() {
    if (!heart) return { moon: 1, heart: 0, beat: 1 };
    const age = heartAge();
    const fade = heart.fade;
    const holdEnd = fade + heart.hold;
    let heartA = 0;
    if (age < fade) heartA = age / fade;
    else if (age < holdEnd) heartA = 1;
    else if (age < holdEnd + fade) heartA = 1 - (age - holdEnd) / fade;
    const phase = age % 1.18;
    const beat = heartA < 0.08 ? 1
      : phase < 0.12 ? 1 + phase * 0.38
        : phase < 0.26 ? 1.046 - (phase - 0.12) * 0.28
          : phase < 0.4 ? 1.007 + (phase - 0.26) * 0.22
            : 1;
    return { moon: 1 - heartA, heart: heartA, beat };
  }

  function traceHeart(c, x, y, scale) {
    c.beginPath();
    for (let i = 0; i <= 72; i += 1) {
      const p = heartPoint((Math.PI * 2 * i) / 72, scale);
      if (i === 0) c.moveTo(x + p.x, y + p.y);
      else c.lineTo(x + p.x, y + p.y);
    }
    c.closePath();
  }

  function defaultMoonSpot() {
    const place = look().defaultCel;
    const twilight = scheme === "twilight";
    return {
      x: innerWidth * (twilight ? (layoutView() === "21:9" ? 0.14 : 0.2) : place[0]),
      y: innerHeight * (twilight ? (layoutView() === "4:1" ? 0.2 : layoutView() === "21:9" ? 0.16 : 0.15) : place[1]),
      r: Math.round(20 * defaultScale * (layoutView() === "21:9" ? 1.15 : 1)),
    };
  }

  function boatPose(dt) {
    const target = boatTarget();
    if (target === null) return null;
    const w = innerWidth;
    const water = boatWaterY();
    const margin = Math.max(36, w * 0.04);
    const dest = margin + target * (w - margin * 2);
    if (!boatReady) {
      boatX = dest;
      boatReady = true;
    } else {
      const gap = dest - boatX;
      const follow = gap * Math.min(1, dt * 0.35);
      const span = Math.max(1, w - margin * 2);
      const maxSpeed = gap < 0 ? Math.max(42, span / 18) : Math.max(80, span / 9);
      const maxStep = maxSpeed * dt;
      boatX += Math.max(-maxStep, Math.min(maxStep, follow));
    }
    const sinking = typeof noBlock === "number" && noBlock <= 0;
    boatSink += ((sinking ? 1 : 0) - boatSink) * Math.min(1, dt * (sinking ? 0.55 : 1.4));
    if (boatSink > 0.98 && sinking) return null;
    const t = performance.now() / 1000;
    const bob = Math.sin(t * 1.4) * (style === "pixel" ? 1.2 : 2.2);
    const scale = layoutView() === "4:1" ? 0.72 : Math.max(0.85, Math.min(1.25, w / 1600));
    return {
      x: boatX,
      y: water + bob + boatSink * 46 * scale,
      scale,
      alpha: 1 - boatSink * 0.92,
      sink: boatSink,
      t,
      water,
    };
  }

  const PIXEL_BOAT_SPRITE = [
    ".........................",
    "...........mnff..........",
    "...........mnf...........",
    "...........mn............",
    "...........mn............",
    "..........tmnusssss......",
    ".........ttmnussssss.....",
    "........tttmnusuuuuuu....",
    "........tttmnusssssss....",
    ".......stttmnussssssss...",
    "......tttttmnusuuuuuus...",
    ".....ssstttmnussssssss...",
    "....sssstttmnussssssss...",
    "...ttttttttmnusuuuuuus...",
    "...ssssstttmnusssssss....",
    "..sssssstttmnusssssss....",
    "..kkkkkkkkkmnkkkkkkkk....",
    "...........mn............",
    "..kkkkkkkkkmnkkkkkkkkk...",
    "...........mn............",
    "...........mn............",
    ".....kkkkkkmnkkkkkk......",
    "....khHHHHHHHHHHHHHhhk...",
    "...khhhhhhhhhhhhhhhhhhk..",
    "....kddddddddddddddddk...",
    ".....kkDDDDDDDDDDDDDkk...",
    ".......kkkkkkkkkkkkk.....",
    ".........................",
  ];
  const PIXEL_BOAT_COLORS = {
    k: "#2a1a10",
    m: "#d6c4a4",
    n: "#9c764a",
    s: "#f0e6d2",
    t: "#c4b094",
    u: "#d6c6a8",
    h: "#a86a38",
    H: "#d09258",
    d: "#6e4124",
    D: "#4a2c18",
    f: "#f0c36a",
  };
  const PIXEL_BOAT_REFLECT = {
    k: "#1a2834",
    m: "#6a7c88",
    n: "#4a5c68",
    s: "#9aafbc",
    t: "#8498a6",
    u: "#8aa4b4",
    h: "#6a5848",
    H: "#7a6854",
    d: "#4a3c32",
    D: "#3a3028",
    f: "#8a7040",
  };

  function paintPixelBoatSprite(ox, oy, palette, flip, wobble) {
    const rows = PIXEL_BOAT_SPRITE;
    const height = rows.length;
    const width = rows[0].length;
    for (let row = 0; row < height; row += 1) {
      const src = flip ? height - 1 - row : row;
      const line = rows[src];
      const shift = wobble ? Math.round(Math.sin(row * 0.65 + performance.now() / 420)) : 0;
      for (let col = 0; col < width; col += 1) {
        const color = palette[line[col]];
        if (!color) continue;
        rect(ox + col + shift, oy + row, 1, 1, color);
      }
    }
  }

  function drawPixelBoat(boat, layer) {
    const x = Math.round(boat.x / pixel);
    const y = Math.round(boat.y / pixel);
    const width = PIXEL_BOAT_SPRITE[0].length;
    const ox = x - Math.floor(width / 2);
    const oy = y - 21;
    pctx.save();
    pctx.globalAlpha = boat.alpha;
    if (layer !== "body") {
      if (reflectionLevel !== "off") {
        pctx.globalAlpha = boat.alpha * (reflectionLevel === "soft" ? 0.34 : 0.55);
        paintPixelBoatSprite(ox, y + 6, PIXEL_BOAT_REFLECT, true, reflectionLevel === "full");
      }
    }
    if (layer !== "reflection") {
      pctx.globalAlpha = boat.alpha;
      paintPixelBoatSprite(ox, oy, PIXEL_BOAT_COLORS, false, false);
      if (boat.sink > 0.15) {
        pctx.globalAlpha = 0.45 * boat.sink;
        for (let i = 0; i < 5; i += 1) {
          rect(x - 6 + i * 3, y + 7 + ((boat.t * 8 + i) % 4), 1, 1, look().boatSplash);
        }
      }
    }
    pctx.restore();
  }

  const VOXEL_FISH_BOAT = [
    [0.4, 1.2, 0, 0.5, 0.55, 1.4, 78, 48, 28],
    [1.2, 4.3, 0, 0.65, 0.3, 1.65, 132, 82, 46],
    [4.3, 5.1, 0, 0.5, 0.55, 1.4, 78, 48, 28],
    [1.2, 4.3, 0.65, 0.82, 0.4, 1.55, 176, 116, 68],
    [2.7, 4.15, 0.82, 1.7, 0.5, 1.45, 46, 68, 86],
    [3.15, 3.55, 1.05, 1.4, 1.45, 1.58, 240, 195, 106],
    [0.85, 1.15, 0.82, 2.5, 0.9, 1.12, 206, 184, 146],
    [1.15, 2.5, 1.7, 1.95, 0.92, 1.1, 220, 204, 168],
    [0.5, 1.5, 0.82, 1.05, 0.45, 1.5, 96, 70, 46],
  ];

  function voxelBoatShade(rgb, face, mirror) {
    let r = rgb[0];
    let g = rgb[1];
    let b = rgb[2];
    if (face === "top") {
      r += 34;
      g += 36;
      b += 40;
    } else if (face === "side") {
      r += 8;
      g += 10;
      b += 12;
    } else {
      r -= 16;
      g -= 12;
      b -= 8;
    }
    if (mirror) {
      const fade = look().boatMirror;
      r *= 0.42 * fade;
      g *= 0.48 * fade;
      b *= 0.56 * fade;
    }
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return `rgb(${ch(r)}, ${ch(g)}, ${ch(b)})`;
  }

  function voxelBoatPoint(x, y, z, a, mirror) {
    const yy = mirror ? -y : y;
    return [x * a + z * a * 0.28, z * a * 0.22 - yy * a * 1.05];
  }

  function drawVoxelBoatBox(box, a, mirror) {
    const x0 = box[0];
    const x1 = box[1];
    const y0 = box[2];
    const y1 = box[3];
    const z0 = box[4];
    const z1 = box[5];
    const rgb = [box[6], box[7], box[8]];
    const p = (x, y, z) => voxelBoatPoint(x, y, z, a, mirror);
    const top = [p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1)];
    const side = [p(x0, y1, z1), p(x1, y1, z1), p(x1, y0, z1), p(x0, y0, z1)];
    const end = [p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1), p(x1, y0, z0)];
    const poly = (pts, fill) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    poly(side, voxelBoatShade(rgb, "side", mirror));
    poly(end, voxelBoatShade(rgb, "end", mirror));
    if (!mirror) {
      poly(top, voxelBoatShade(rgb, "top", false));
      ctx.strokeStyle = scheme === "twilight" ? "rgba(170, 205, 225, 0.45)" : "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(top[0][0], top[0][1]);
      for (let i = 1; i < top.length; i += 1) ctx.lineTo(top[i][0], top[i][1]);
      ctx.closePath();
      ctx.stroke();
    }
  }

  function drawVoxelBoatShape(a, mirror) {
    const boxes = VOXEL_FISH_BOAT.slice().sort((p, q) => p[4] - q[4] || p[0] - q[0] || p[2] - q[2]);
    for (const box of boxes) drawVoxelBoatBox(box, a, mirror);
  }

  function drawVoxelBoat(boat, layer) {
    const size = 1.5;
    const a = Math.max(7, (isoA || 28) * 0.22) * boat.scale * size;
    const ox = boat.x - 2.7 * a;
    const oy = boat.y + a * 0.2;
    ctx.save();
    ctx.globalAlpha = boat.alpha;
    ctx.translate(ox, oy);
    if (boat.sink > 0.05) ctx.rotate(boat.sink * 0.4);
    if (layer !== "body" && reflectionLevel !== "off") {
      ctx.save();
      ctx.globalAlpha = boat.alpha * (reflectionLevel === "soft" ? 0.32 : 0.5);
      const wobble = reflectionLevel === "full" ? Math.sin(boat.t * 1.7) * 1.4 : 0;
      ctx.translate(wobble, Math.max(1, a * 0.06));
      drawVoxelBoatShape(a, true);
      ctx.restore();
    }
    if (layer !== "reflection") drawVoxelBoatShape(a, false);
    ctx.restore();

    if (layer !== "reflection" && boat.sink > 0.15) {
      ctx.save();
      ctx.globalAlpha = 0.4 * boat.sink;
      ctx.fillStyle = look().boatSplash;
      for (let i = 0; i < 5; i += 1) {
        const s = (3 + (i % 2)) * size;
        ctx.fillRect(boat.x - 14 * size + i * 7 * size, boat.water + 10 * size + ((boat.t * 18 + i * 7) % 14), s, s);
      }
      ctx.restore();
    }
  }

  function drawDefaultNightSail(mirror) {
    const tone = look();
    const hull = ctx.createLinearGradient(0, 0, 0, 12);
    if (mirror) {
      hull.addColorStop(0, tone.boatHullMirror[0]);
      hull.addColorStop(1, tone.boatHullMirror[1]);
    } else {
      hull.addColorStop(0, tone.boatHull[0]);
      hull.addColorStop(1, tone.boatHull[1]);
    }
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(-24, 1);
    ctx.quadraticCurveTo(-8, 4, 22, 1);
    ctx.quadraticCurveTo(16, 12, 0, 13);
    ctx.quadraticCurveTo(-16, 12, -24, 1);
    ctx.fill();
    ctx.strokeStyle = mirror ? tone.boatMastMirror : tone.boatMast;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(0, -30);
    ctx.stroke();
    ctx.fillStyle = mirror ? tone.boatSailMirror : tone.boatSail;
    ctx.beginPath();
    ctx.moveTo(1.5, -28);
    ctx.quadraticCurveTo(16, -16, 18, -6);
    ctx.quadraticCurveTo(8, -8, 1.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mirror ? tone.boatSail2Mirror : tone.boatSail2;
    ctx.beginPath();
    ctx.moveTo(-1.5, -25);
    ctx.quadraticCurveTo(-13, -16, -15, -8);
    ctx.quadraticCurveTo(-6, -9, -1.5, -7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mirror ? tone.boatFlagMirror : tone.boatFlag;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(7, -30);
    ctx.lineTo(0, -28);
    ctx.closePath();
    ctx.fill();
  }

  function drawDefaultBoat(boat, layer) {
    ctx.save();
    ctx.globalAlpha = boat.alpha;
    ctx.translate(boat.x, boat.y);
    ctx.scale(boat.scale, boat.scale);
    if (boat.sink > 0.05) ctx.rotate(boat.sink * 0.55);

    if (layer !== "body") {
      ctx.fillStyle = look().boatShadow;
      ctx.beginPath();
      ctx.ellipse(0, 14, 22, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      if (reflectionLevel !== "off") {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-40, 13, 80, 62);
        ctx.clip();
        ctx.globalAlpha = boat.alpha * (reflectionLevel === "soft" ? 0.34 : 0.52);
        const wobble = reflectionLevel === "full" ? Math.sin(boat.t * 1.7) * 1.2 : 0;
        ctx.translate(wobble, 13);
        ctx.scale(1, reflectionLevel === "soft" ? -0.9 : -1.15);
        ctx.translate(0, -13);
        drawDefaultNightSail(true);
        ctx.restore();
      }
    }

    if (layer !== "reflection") drawDefaultNightSail(false);
    ctx.restore();

    if (layer !== "reflection" && boat.sink > 0.15) {
      ctx.save();
      ctx.globalAlpha = 0.35 * boat.sink;
      ctx.strokeStyle = look().boatSplash;
      for (let i = 0; i < 5; i += 1) {
        const bx = boat.x - 16 + i * 8;
        const by = boat.water + 10 + ((boat.t * 18 + i * 7) % 16);
        ctx.beginPath();
        ctx.arc(bx, by, 2 + (i % 2), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawBoat(boat, layer) {
    if (!boat) return;
    if (style === "pixel") drawPixelBoat(boat, layer);
    else if (style === "voxel") drawVoxelBoat(boat, layer);
    else if (style === "paper" && window.NodePaper) NodePaper.drawBoat(ctx, boat, layer);
    else drawDefaultBoat(boat, layer);
  }

  function pixelCelestial() {
    const place = look().pixelCel;
    return { x: Math.floor(pw * place[0]), y: Math.floor(ph * place[1]) };
  }

  function drawPixelMoon(alpha) {
    if (alpha <= 0.01) return;
    const tone = look();
    const { x: mx, y: my } = pixelCelestial();
    pctx.save();
    pctx.globalAlpha = alpha;
    for (let dy = -14; dy <= 14; dy += 1) {
      for (let dx = -14; dx <= 14; dx += 1) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 10) rect(mx + dx, my + dy, 1, 1, tone.pixelMoonHalo[0]);
        else if (d < 12.5 && (dx + dy) % 2 === 0) rect(mx + dx, my + dy, 1, 1, tone.pixelMoonHalo[1]);
        else if (d < 14.5 && Math.abs(dx % 2) === 1 && Math.abs(dy % 2) === 1 && (dx + dy) % 4 === 0) rect(mx + dx, my + dy, 1, 1, tone.pixelMoonHalo[2]);
      }
    }
    if (tone.sun) {
      rect(mx - 4, my - 4, 9, 9, tone.pixelMoon[0]);
      rect(mx - 5, my - 3, 11, 7, tone.pixelMoon[0]);
      rect(mx - 3, my - 5, 7, 11, tone.pixelMoon[0]);
      rect(mx - 2, my - 2, 5, 5, tone.pixelMoon[1]);
      rect(mx + 1, my + 1, 2, 2, tone.pixelMoon[2]);
    } else {
      rect(mx - 3, my - 6, 7, 13, tone.pixelMoon[0]);
      rect(mx - 5, my - 4, 11, 9, tone.pixelMoon[0]);
      rect(mx - 6, my - 2, 13, 5, tone.pixelMoon[0]);
      rect(mx + 2, my - 4, 3, 9, tone.pixelMoon[1]);
      rect(mx + 4, my - 2, 2, 5, tone.pixelMoon[1]);
      rect(mx - 2, my - 3, 3, 3, tone.pixelMoon[2]);
      rect(mx + 1, my + 2, 2, 2, tone.pixelMoon[2]);
      rect(mx - 4, my + 1, 2, 1, tone.pixelMoon[2]);
    }
    pctx.restore();
  }

  function pixelHeartInside(dx, dy, scale) {
    const x = dx / (16 * scale);
    const y = -dy / (16 * scale);
    const a = x * x + y * y - 1;
    return a * a * a - x * x * y * y * y <= 0;
  }

  function drawPixelHeartMoon(alpha, beat) {
    if (alpha <= 0.01) return;
    const { x: mx, y: my } = pixelCelestial();
    const scale = 0.54 * beat;
    pctx.save();
    pctx.globalAlpha = alpha;
    for (let dy = -12; dy <= 12; dy += 1) {
      for (let dx = -12; dx <= 12; dx += 1) {
        if (!pixelHeartInside(dx, dy + 1, scale)) continue;
        const shade = dx > 2 ? "#ff8fab" : dy > 3 ? "#ff4d6d" : "#ffd6de";
        rect(mx + dx, my + dy, 1, 1, shade);
      }
    }
    pctx.restore();
  }

  function buildVoxelMoonSprites() {
    const mr = voxelMoon.r;
    const glowR = mr * 8;
    voxelMoonGlow = document.createElement("canvas");
    voxelMoonGlow.width = Math.ceil(glowR * 2);
    voxelMoonGlow.height = Math.ceil(glowR * 2);
    const glow = voxelMoonGlow.getContext("2d");
    const tone = look();
    const halo = glow.createRadialGradient(glowR, glowR, mr * 0.8, glowR, glowR, glowR);
    halo.addColorStop(0, tone.voxelMoonGlow[0]);
    halo.addColorStop(0.35, tone.voxelMoonGlow[1]);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    glow.fillStyle = halo;
    glow.fillRect(0, 0, voxelMoonGlow.width, voxelMoonGlow.height);

    const size = Math.ceil(mr * 2 + 4);
    voxelMoonSprite = document.createElement("canvas");
    voxelMoonSprite.width = size;
    voxelMoonSprite.height = size;
    const moon = voxelMoonSprite.getContext("2d");
    const disc = moon.createRadialGradient(size / 2 - mr * 0.3, size / 2 - mr * 0.3, 0, size / 2, size / 2, mr);
    disc.addColorStop(0, tone.voxelMoon[0]);
    disc.addColorStop(1, tone.voxelMoon[1]);
    moon.fillStyle = disc;
    moon.beginPath();
    moon.arc(size / 2, size / 2, mr, 0, Math.PI * 2);
    moon.fill();
    if (!tone.sun) {
      moon.fillStyle = "rgba(110, 130, 142, 0.22)";
      for (const [dx, dy, rr] of [[-0.3, 0.1, 0.22], [0.25, -0.25, 0.15], [0.2, 0.35, 0.12]]) {
        moon.beginPath();
        moon.arc(size / 2 + dx * mr, size / 2 + dy * mr, rr * mr, 0, Math.PI * 2);
        moon.fill();
      }
    }

    voxelHeartGlow = document.createElement("canvas");
    voxelHeartGlow.width = Math.ceil(glowR * 2);
    voxelHeartGlow.height = Math.ceil(glowR * 2);
    const heartGlow = voxelHeartGlow.getContext("2d");
    const heartHalo = heartGlow.createRadialGradient(glowR, glowR, mr * 0.6, glowR, glowR, glowR);
    heartHalo.addColorStop(0, "rgba(255, 120, 150, 0.28)");
    heartHalo.addColorStop(0.35, "rgba(255, 80, 120, 0.08)");
    heartHalo.addColorStop(1, "rgba(0, 0, 0, 0)");
    heartGlow.fillStyle = heartHalo;
    heartGlow.fillRect(0, 0, voxelHeartGlow.width, voxelHeartGlow.height);

    const heartSize = Math.ceil(mr * 4);
    voxelHeartSprite = document.createElement("canvas");
    voxelHeartSprite.width = heartSize;
    voxelHeartSprite.height = heartSize;
    const heartCtx = voxelHeartSprite.getContext("2d");
    const heartDisc = heartCtx.createRadialGradient(heartSize / 2 - mr * 0.3, heartSize / 2 - mr * 0.35, 0, heartSize / 2, heartSize / 2, mr * 1.15);
    heartDisc.addColorStop(0, "#ffd0db");
    heartDisc.addColorStop(1, "#ff4d6d");
    heartCtx.fillStyle = heartDisc;
    traceHeart(heartCtx, heartSize / 2, heartSize / 2 + mr * 0.08, mr / 15);
    heartCtx.fill();
    heartCtx.fillStyle = "rgba(180, 30, 70, 0.22)";
    heartCtx.beginPath();
    heartCtx.arc(heartSize / 2 - mr * 0.22, heartSize / 2 + mr * 0.05, mr * 0.16, 0, Math.PI * 2);
    heartCtx.fill();
  }

  function drawVoxelMoon(alpha) {
    if (alpha <= 0.01) return;
    if (!voxelMoonSprite) buildVoxelMoonSprites();
    const { x: mx, y: my } = voxelMoon;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(voxelMoonGlow, mx - voxelMoonGlow.width / 2, my - voxelMoonGlow.height / 2);
    ctx.drawImage(voxelMoonSprite, mx - voxelMoonSprite.width / 2, my - voxelMoonSprite.height / 2);
    ctx.restore();
  }

  function drawVoxelHeartMoon(alpha, beat) {
    if (alpha <= 0.01) return;
    if (!voxelHeartSprite) buildVoxelMoonSprites();
    const { x: mx, y: my } = voxelMoon;
    const size = voxelHeartSprite.width * beat;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(voxelHeartGlow, mx - voxelHeartGlow.width / 2, my - voxelHeartGlow.height / 2);
    ctx.drawImage(voxelHeartSprite, mx - size / 2, my - size / 2, size, size);
    ctx.restore();
  }

  function drawDefaultMoonLive(alpha) {
    if (alpha <= 0.01) return;
    if (!defaultMoon) buildDefaultMoon();
    const spot = defaultMoonSpot();
    const mr = defaultMoon.width / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(defaultMoonGlow, spot.x - defaultMoonGlow.width / 2, spot.y - defaultMoonGlow.height / 2);
    ctx.drawImage(defaultMoon, spot.x - mr, spot.y - mr, mr * 2, mr * 2);
    ctx.restore();
  }

  function drawDefaultHeartMoon(alpha, beat) {
    if (alpha <= 0.01) return;
    if (!defaultHeartSprite) buildDefaultHeartSprite();
    const spot = defaultMoonSpot();
    const size = defaultHeartSprite.width * beat;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(defaultHeartGlow, spot.x - defaultHeartGlow.width / 2, spot.y - defaultHeartGlow.height / 2);
    ctx.drawImage(defaultHeartSprite, spot.x - size / 2, spot.y - size / 2, size, size);
    ctx.restore();
  }

  function tickHeart() {
    if (!heart) return;
    if (heartAge() >= heart.fade + heart.hold + heart.fade) heart = null;
  }

  function particleScale() {
    if (particleLevel === "few") return 0.45;
    if (particleLevel === "many") return 1.4;
    return 1;
  }

  function scaledCount(count) {
    return Math.max(4, Math.round(count * particleScale()));
  }

  function drawMoonLayer() {
    const mix = moonMix();
    if (style === "pixel") {
      drawPixelMoon(mix.moon);
      drawPixelHeartMoon(mix.heart, mix.beat);
      return;
    }
    if (style === "voxel") {
      drawVoxelMoon(mix.moon);
      drawVoxelHeartMoon(mix.heart, mix.beat);
      return;
    }
    if (style === "paper" && window.NodePaper) {
      NodePaper.drawMoon(ctx, defaultMoonSpot(), mix.moon, mix.heart, mix.beat);
      return;
    }
    drawDefaultMoonLive(mix.moon);
    drawDefaultHeartMoon(mix.heart, mix.beat);
  }

  function winBurstGap() {
    if (particleLevel === "few") return 2800;
    if (particleLevel === "many") return 1800;
    return 2200;
  }

  function hugeShellCount() {
    if (style === "voxel") return voxelShells.filter((shell) => shell.kind === "huge").length;
    if (style === "default") return defaultShells.filter((shell) => shell.kind === "huge").length;
    if (style === "paper" && window.NodePaper) return NodePaper.hugeCount();
    return shells.filter((shell) => shell.kind === "huge").length;
  }

  function startWinShow() {
    const now = performance.now();
    if (winShow && now < winShow.until) {
      winShow.until = Math.max(winShow.until, now + WIN_PLANE_LIFE * 1000);
      return;
    }
    winShow = { until: now + WIN_PLANE_LIFE * 1000, next: now };
  }

  function extendWinShow() {
    if (!winPlane) return;
    const end = winPlane.start + winPlane.life * 1000;
    if (!winShow) winShow = { until: end, next: performance.now() };
    else winShow.until = Math.max(winShow.until, end);
  }

  function tickWinShow(now) {
    if (!winShow) return;
    if (now >= winShow.until) {
      winShow = null;
      return;
    }
    if (now < winShow.next) return;
    if (hugeShellCount() >= 2) {
      winShow.next = now + 250;
      return;
    }
    launch("huge");
    winShow.next = now + winBurstGap();
  }

  function launchWinPlane(info) {
    winPlane = { start: performance.now(), life: WIN_PLANE_LIFE, info: info || {} };
    extendWinShow();
  }

  function winBannerText(info) {
    const round = info && info.round ? String(info.round) : "—";
    const algo = typeof info.algo === "number" ? info.algo.toFixed(2) + " ALGO" : "— ALGO";
    const usd = typeof info.usd === "number" ? "$" + info.usd.toFixed(2) : "$—";
    return "BLOCK " + round + "   " + algo + "   " + usd;
  }

  const PIXEL_FONT = {
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
    "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
    A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
    D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
    K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  };

  function pixelTextWidth(text, scale) {
    return text.length * 6 * scale - scale;
  }

  function drawPixelText(text, x, y, scale, color) {
    let cx = x;
    for (const ch of text) {
      const glyph = PIXEL_FONT[ch] || PIXEL_FONT["-"];
      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < 5; col += 1) {
          if (glyph[row][col] === "1") rect(cx + col * scale, y + row * scale, scale, scale, color);
        }
      }
      cx += 6 * scale;
    }
  }

  function drawBlockText(text, x, y, scale, color) {
    let cx = x;
    ctx.fillStyle = color;
    for (const ch of text) {
      const glyph = PIXEL_FONT[ch] || PIXEL_FONT["-"];
      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < 5; col += 1) {
          if (glyph[row][col] === "1") ctx.fillRect(cx + col * scale, y + row * scale, scale, scale);
        }
      }
      cx += 6 * scale;
    }
  }

  const PIXEL_UFO = [
    "........................",
    "...........kk...........",
    "..........kssk..........",
    ".........kssssk.........",
    "........kstssssk........",
    "........kssssuuk........",
    ".........kuuuuk.........",
    ".....kkkkkkkkkkkkkk.....",
    "....kssssssssssssssk....",
    "...ksttttttttttttttsk...",
    "..ksHffHffHffHffHffHsk..",
    "...khhhhhhhhhhhhhhhhk...",
    "....kddddddddddddddk....",
    ".....kkDDDDDDDDDDkk.....",
    ".......kkkkkkkkkk.......",
    ".........f.ff.f.........",
    "........................",
  ];
  const PIXEL_UFO_COLORS = {
    k: "#2a1a10",
    s: "#e8eef2",
    t: "#b7c2cc",
    u: "#d0d8de",
    H: "#d5dde4",
    h: "#8e9aa6",
    d: "#5c6874",
    D: "#3a4450",
    f: "#f0c36a",
  };

  function winPlanePose() {
    if (!winPlane) return null;
    const age = (performance.now() - winPlane.start) / 1000;
    if (age >= winPlane.life) {
      winPlane = null;
      return null;
    }
    const t = age / winPlane.life;
    const bob = Math.sin(age * 2.1) * (style === "pixel" ? 1 : 6);
    return { t, age, bob, info: winPlane.info, text: winBannerText(winPlane.info) };
  }

  function drawPixelWinPlane(pose) {
    const text = pose.text;
    const bannerW = pixelTextWidth(text, 1) + 8;
    const bannerH = 11;
    const planeW = PIXEL_UFO[0].length;
    const travel = pw + bannerW + planeW + 24;
    const planeX = Math.round(pw + 16 - pose.t * travel);
    const planeY = Math.round(ph * (layoutView() === "4:1" ? 0.12 : 0.14) + pose.bob);
    const ropeY = planeY + 10;
    const x = planeX + planeW + 8;
    const y = ropeY - 5;
    pctx.fillStyle = "#d6c4a4";
    for (let i = 0; i < 8; i += 1) {
      const rx = planeX + planeW + i;
      const ry = ropeY + Math.round(Math.sin(pose.age * 6 + i) * 1);
      pctx.fillRect(rx, ry, 1, 1);
    }
    pctx.fillStyle = "#102030";
    pctx.fillRect(x, y, bannerW, bannerH);
    pctx.fillStyle = "#7ee0ff";
    pctx.fillRect(x, y, bannerW, 1);
    pctx.fillRect(x, y + bannerH - 1, bannerW, 1);
    pctx.fillRect(x, y, 1, bannerH);
    pctx.fillRect(x + bannerW - 1, y, 1, bannerH);
    drawPixelText(text, x + 4, y + 2, 1, "#e7f0c8");
    for (let row = 0; row < PIXEL_UFO.length; row += 1) {
      const line = PIXEL_UFO[row];
      for (let col = 0; col < line.length; col += 1) {
        const color = PIXEL_UFO_COLORS[line[col]];
        if (color) rect(planeX + col, planeY + row, 1, 1, color);
      }
    }
  }

  function drawVoxelSaucer(cx, cy, s) {
    const rx = 76 * s;
    const ry = 16 * s;
    const ellipse = (x, y, erx, ery, fill) => {
      ctx.beginPath();
      ctx.ellipse(x, y, erx, ery, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    ellipse(cx, cy + 7 * s, rx - 6 * s, ry + 4 * s, "#445664");
    ellipse(cx, cy, rx, ry, "#a8b8c4");
    ellipse(cx, cy - 3 * s, rx - 4 * s, ry - 4 * s, "#d6e2ea");
    ellipse(cx, cy - 2 * s, rx - 10 * s, ry - 7 * s, "#b0c0cc");
    const dw = rx * 0.62;
    const dh = ry * 2.4;
    const dy = cy - ry - dh * 0.15;
    ellipse(cx, dy, dw / 2, dh / 2, "#badcd6");
    ellipse(cx - dw * 0.12, dy - dh * 0.12, dw * 0.18, dh * 0.16, "#e6f4f0");
    for (const px of [cx - 10 * s, cx, cx + 10 * s]) {
      ellipse(px, cy - ry - 4 * s, 3 * s, 3 * s, "#1c2a38");
    }
    ctx.strokeStyle = "#d6e2ea";
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.beginPath();
    ctx.moveTo(cx, dy - dh / 2);
    ctx.lineTo(cx, dy - dh / 2 - 12 * s);
    ctx.stroke();
    ellipse(cx, dy - dh / 2 - 14 * s, 3 * s, 3 * s, "#f0c36a");
    for (let i = 0; i < 6; i += 1) {
      const t = (i + 0.5) / 6;
      const lx = cx - rx + 16 * s + t * (rx * 2 - 32 * s);
      ellipse(lx, cy + ry * 0.15, 3 * s, 3 * s, "#f0c36a");
    }
    return rx;
  }

  function drawVoxelWinPlane(pose) {
    const W = innerWidth;
    const H = innerHeight;
    const text = pose.text;
    const scale = layoutView() === "4:1" ? 2 : 3;
    const bannerW = pixelTextWidth(text, scale) + 18;
    const bannerH = 7 * scale + 14;
    const s = layoutView() === "4:1" ? 0.42 : 0.58;
    const planeSpan = 76 * s * 2;
    const travel = W + bannerW + planeSpan + 80;
    const planeX = W + 40 - pose.t * travel;
    const y = H * (layoutView() === "4:1" ? 0.14 : 0.16) + pose.bob;
    const cx = planeX + planeSpan * 0.5;
    const cy = y + bannerH * 0.55;
    const x = planeX + planeSpan + 28;
    ctx.save();
    ctx.strokeStyle = "#d6c4a4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(planeX + planeSpan, cy);
    ctx.lineTo(x, y + bannerH * 0.5);
    ctx.stroke();
    ctx.fillStyle = "#1b3244";
    ctx.fillRect(x + 4, y + 4, bannerW, bannerH);
    ctx.fillStyle = "#243e52";
    ctx.fillRect(x, y, bannerW, bannerH);
    ctx.fillStyle = "#f0c36a";
    ctx.fillRect(x, y, bannerW, 3);
    ctx.fillRect(x, y + bannerH - 3, bannerW, 3);
    drawBlockText(text, x + 9, y + 7, scale, "#e7f0c8");
    drawVoxelSaucer(cx, cy, s);
    ctx.restore();
  }

  function drawDefaultWinPlane(pose) {
    const W = innerWidth;
    const H = innerHeight;
    const text = pose.text;
    const fontSize = Math.round((layoutView() === "4:1" ? 16 : 20) * Math.max(0.9, defaultScale));
    ctx.save();
    ctx.font = `600 ${fontSize}px "Trebuchet MS", "Segoe UI", sans-serif`;
    const bannerW = Math.ceil(ctx.measureText(text).width) + 28;
    const bannerH = fontSize + 16;
    const boatScale = layoutView() === "4:1" ? 0.72 : Math.max(0.85, Math.min(1.25, innerWidth / 1600));
    const ufoScale = boatScale * 0.5;
    const rx = 52 * ufoScale;
    const ry = 12 * ufoScale;
    const travel = W + bannerW + rx * 2 + 90;
    const planeX = W + 40 - pose.t * travel;
    const y = H * (layoutView() === "4:1" ? 0.13 : 0.15) + pose.bob;
    const cx = planeX + rx;
    const cy = y + bannerH * 0.52;
    const x = planeX + rx * 2 + 26;
    const wave = Math.sin(pose.age * 3.2) * 3;

    ctx.strokeStyle = "rgba(214, 196, 164, 0.9)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(planeX + rx * 2, cy);
    ctx.quadraticCurveTo(planeX + rx * 2 + 14, y + bannerH * 0.5 + wave, x, y + bannerH * 0.5);
    ctx.stroke();

    ctx.fillStyle = "rgba(8, 16, 24, 0.28)";
    ctx.beginPath();
    ctx.ellipse(x + bannerW * 0.5, y + bannerH + 8, bannerW * 0.42, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e7f0c8";
    ctx.beginPath();
    ctx.moveTo(x, y + 3);
    ctx.quadraticCurveTo(x + bannerW * 0.5, y + wave, x + bannerW, y + 2);
    ctx.lineTo(x + bannerW, y + bannerH - 2);
    ctx.quadraticCurveTo(x + bannerW * 0.5, y + bannerH + wave, x, y + bannerH - 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#cfdcb0";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#1b3244";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 14, y + bannerH * 0.52);

    const ellipse = (ex, ey, erx, ery, fill) => {
      ctx.beginPath();
      ctx.ellipse(ex, ey, erx, ery, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    ellipse(cx, cy + 10 * ufoScale, rx - 6 * ufoScale, 5 * ufoScale, "rgba(8, 16, 24, 0.35)");
    ellipse(cx, cy + 3 * ufoScale, rx - 3 * ufoScale, ry + 2 * ufoScale, "#1b3244");
    const hull = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
    hull.addColorStop(0, "#6f93ad");
    hull.addColorStop(1, "#1b3244");
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = hull;
    ctx.fill();
    ellipse(cx, cy - 3 * ufoScale, rx - 4 * ufoScale, ry - 5 * ufoScale, "#6f93ad");
    const dw = 34 * ufoScale;
    const dh = 28 * ufoScale;
    const dy = cy - ry - dh * 0.22;
    ellipse(cx, dy, dw / 2, dh / 2, "#bad6ce");
    ellipse(cx - 6 * ufoScale, dy - 4 * ufoScale, 7 * ufoScale, 5 * ufoScale, "#e7f0dc");
    for (const px of [cx - 8 * ufoScale, cx, cx + 8 * ufoScale]) {
      ellipse(px, cy - ry - 3 * ufoScale, 2.6 * ufoScale, 2.6 * ufoScale, "#1b3244");
    }
    ctx.strokeStyle = "#cfdcb0";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, dy - dh / 2);
    ctx.lineTo(cx, dy - dh / 2 - 10 * ufoScale);
    ctx.stroke();
    ellipse(cx, dy - dh / 2 - 12 * ufoScale, 2.4 * ufoScale, 2.4 * ufoScale, "#f0c36a");
    for (let i = 0; i < 6; i += 1) {
      const t = (i + 0.5) / 6;
      const lx = cx - rx + 12 * ufoScale + t * (rx * 2 - 24 * ufoScale);
      ellipse(lx, cy + 2 * ufoScale, 2.2 * ufoScale, 2.2 * ufoScale, "#f0c36a");
    }
    ctx.restore();
  }

  function drawWinPlane() {
    const pose = winPlanePose();
    if (!pose) return;
    if (style === "pixel") drawPixelWinPlane(pose);
    else if (style === "voxel") drawVoxelWinPlane(pose);
    else if (style === "paper" && window.NodePaper) NodePaper.drawWinPlane(ctx, pose);
    else drawDefaultWinPlane(pose);
  }

  function applyDucks(payload) {
    if (!payload || typeof payload !== "object") return;
    const period = Number(payload.periodStart) || 0;
    const list = Array.isArray(payload.ducks) ? payload.ducks : [];
    const next = new Map();
    for (const item of list) {
      const round = Number(item.round) || 0;
      if (!round) continue;
      next.set(round, {
        round,
        index: Number(item.index) || next.size + 1,
        mallard: Boolean(item.mallard),
      });
    }
    const reset = duckPeriodStart !== null && period && period !== duckPeriodStart;
    duckPeriodStart = period || duckPeriodStart;
    duckWanted = next;
    for (const duck of ducks) {
      const want = next.get(duck.round);
      if (!want || reset) duck.leaving = true;
      else {
        duck.leaving = false;
        duck.index = want.index;
        duck.mallard = want.mallard;
      }
    }
    const present = new Set(ducks.map((duck) => duck.round));
    let delay = 0;
    for (const want of next.values()) {
      if (present.has(want.round)) continue;
      ducks.push(makeDuck(want, delay));
      delay += 0.7;
    }
  }

  function makeDuck(want, delay) {
    const band = waterBand();
    const lane = (want.index - 1) % 4;
    return {
      round: want.round,
      index: want.index,
      mallard: want.mallard,
      x: innerWidth + 40 + delay * 36,
      y: band.top + band.depth * (0.38 + lane * 0.12),
      vx: -18,
      vy: 0,
      face: -1,
      nextFace: -1,
      turn: 0,
      wait: delay,
      leaving: false,
      phase: want.round % 17,
    };
  }

  function duckScale() {
    const w = innerWidth;
    return layoutView() === "4:1" ? 0.72 : Math.max(0.85, Math.min(1.25, w / 1600));
  }

  function aimDuck(duck, want, dt) {
    if (duck.turn > 0) {
      duck.turn -= dt;
      if (duck.turn <= 0) {
        duck.turn = 0;
        duck.face = duck.nextFace || duck.face;
      }
      return;
    }
    if (want !== duck.face) {
      duck.nextFace = want;
      duck.turn = 0.34;
    }
  }

  function duckSwimBounds() {
    const band = waterBand();
    const margin = Math.max(18, 22 * duckScale());
    return {
      left: margin,
      right: innerWidth - margin,
      top: band.top + Math.max(10, band.depth * 0.12),
      bottom: band.bottom - Math.max(14, band.depth * 0.08),
    };
  }

  function boatHullKeepOut(bounds) {
    const scale = duckScale();
    const boatScale = layoutView() === "4:1" ? 0.72 : Math.max(0.85, Math.min(1.25, innerWidth / 1600));
    let rx;
    let ry;
    if (style === "pixel") {
      rx = 19 * pixel;
      ry = 7 * pixel;
    } else if (style === "voxel") {
      rx = 58 * boatScale;
      ry = 18 * boatScale;
    } else if (style === "paper") {
      rx = 42 * boatScale;
      ry = 16 * boatScale;
    } else {
      rx = 40 * boatScale;
      ry = 16 * boatScale;
    }
    const boatY = boatWaterY();
    const lane = Math.max(12, 14 * scale);
    const room = Math.min(boatY - bounds.top, bounds.bottom - boatY);
    ry = Math.min(ry, Math.max(8, room - lane));
    return { x: boatX, y: boatY, rx, ry };
  }

  function duckHitsHull(x, y, hull, pad) {
    const rx = hull.rx + pad;
    const ry = hull.ry + pad;
    const dx = (x - hull.x) / rx;
    const dy = (y - hull.y) / ry;
    return dx * dx + dy * dy < 1;
  }

  function duckPathHitsHull(x1, y1, x2, y2, hull, pad) {
    for (let i = 0; i <= 10; i += 1) {
      const t = i / 10;
      if (duckHitsHull(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, hull, pad)) return true;
    }
    return false;
  }

  function clampDuckPoint(x, y, bounds) {
    return {
      x: Math.max(bounds.left, Math.min(bounds.right, x)),
      y: Math.max(bounds.top, Math.min(bounds.bottom, y)),
    };
  }

  function duckAroundSpots(hull, bounds) {
    const gap = 12;
    const raw = [
      { x: hull.x - hull.rx - gap, y: hull.y },
      { x: hull.x + hull.rx + gap, y: hull.y },
      { x: hull.x, y: hull.y - hull.ry - gap },
      { x: hull.x, y: hull.y + hull.ry + gap },
      { x: hull.x - hull.rx - gap, y: hull.y - hull.ry - gap },
      { x: hull.x + hull.rx + gap, y: hull.y - hull.ry - gap },
      { x: hull.x - hull.rx - gap, y: hull.y + hull.ry + gap },
      { x: hull.x + hull.rx + gap, y: hull.y + hull.ry + gap },
    ];
    const spots = [];
    for (const point of raw) {
      const clamped = clampDuckPoint(point.x, point.y, bounds);
      if (!duckHitsHull(clamped.x, clamped.y, hull, 2)) spots.push(clamped);
    }
    return spots;
  }

  function nudgeDuckDestOffBoat(duck, bounds) {
    if (!boatReady || duck.destX == null) return;
    const hull = boatHullKeepOut(bounds);
    if (!duckHitsHull(duck.destX, duck.destY, hull, 8)) return;
    const spots = duckAroundSpots(hull, bounds);
    let best = null;
    let bestDist = Infinity;
    for (const spot of spots) {
      const dist = Math.hypot(spot.x - duck.destX, spot.y - duck.destY);
      if (dist < bestDist) {
        best = spot;
        bestDist = dist;
      }
    }
    if (best) {
      duck.destX = best.x;
      duck.destY = best.y;
    }
  }

  function duckRouteTarget(duck, destX, destY, bounds) {
    if (!boatReady) {
      duck.viaX = null;
      return { x: destX, y: destY };
    }
    const hull = boatHullKeepOut(bounds);
    const pad = 6;
    const pathClear = !duckHitsHull(duck.x, duck.y, hull, pad) && !duckPathHitsHull(duck.x, duck.y, destX, destY, hull, pad);
    if (pathClear) {
      duck.viaX = null;
      return { x: destX, y: destY };
    }
    if (
      duck.viaX != null
      && Math.hypot(duck.viaX - duck.x, duck.viaY - duck.y) > 16
      && !duckPathHitsHull(duck.x, duck.y, duck.viaX, duck.viaY, hull, 2)
    ) {
      return { x: duck.viaX, y: duck.viaY };
    }
    const spots = duckAroundSpots(hull, bounds);
    let best = null;
    let bestScore = Infinity;
    for (const spot of spots) {
      if (Math.hypot(spot.x - duck.x, spot.y - duck.y) < 16) continue;
      if (duckPathHitsHull(duck.x, duck.y, spot.x, spot.y, hull, 2)) continue;
      const onward = duckPathHitsHull(spot.x, spot.y, destX, destY, hull, pad) ? 70 : 0;
      const score = Math.hypot(spot.x - duck.x, spot.y - duck.y) * 0.55 + Math.hypot(destX - spot.x, destY - spot.y) + onward;
      if (score < bestScore) {
        best = spot;
        bestScore = score;
      }
    }
    if (!best) {
      duck.viaX = null;
      return { x: destX, y: destY };
    }
    duck.viaX = best.x;
    duck.viaY = best.y;
    return best;
  }

  function separateDuckFromBoat(duck, bounds) {
    if (!boatReady) return;
    const hull = boatHullKeepOut(bounds);
    const rx = hull.rx + 1;
    const ry = hull.ry + 1;
    let dx = duck.x - hull.x;
    let dy = duck.y - hull.y;
    if (dx === 0 && dy === 0) dy = 1;
    const nx = dx / rx;
    const ny = dy / ry;
    const depth = Math.hypot(nx, ny);
    if (depth >= 1) return;
    const push = (1 - depth) * 0.5;
    duck.x += (nx / depth) * push * rx;
    duck.y += (ny / depth) * push * ry * 0.7;
    const inward = duck.vx * nx + duck.vy * ny;
    if (inward < 0) {
      duck.vx -= nx * inward * 0.65;
      duck.vy -= ny * inward * 0.65;
    }
  }

  function pickDuckDest(duck, bounds) {
    const spanX = Math.max(40, bounds.right - bounds.left);
    const spanY = Math.max(16, bounds.bottom - bounds.top);
    const roll = Math.random();
    if (roll < 0.34) duck.destX = bounds.right - Math.random() * spanX * 0.12;
    else if (roll < 0.58) duck.destX = bounds.left + Math.random() * spanX * 0.18;
    else duck.destX = bounds.left + Math.random() * spanX;
    duck.destY = bounds.top + Math.random() * spanY;
    nudgeDuckDestOffBoat(duck, bounds);
    duck.destUntil = duck.phase + 5 + Math.random() * 6;
  }

  function stepDucks(dt) {
    const bounds = duckSwimBounds();
    for (let i = ducks.length - 1; i >= 0; i -= 1) {
      const duck = ducks[i];
      if (duck.wait > 0) {
        duck.wait -= dt;
        continue;
      }
      duck.phase += dt;
      if (duck.leaving) {
        const exit = duckRouteTarget(duck, innerWidth + 60, duck.y, {
          left: bounds.left,
          right: innerWidth + 80,
          top: bounds.top,
          bottom: bounds.bottom,
        });
        aimDuck(duck, exit.x >= duck.x ? 1 : -1, dt);
        duck.vx += ((exit.x - duck.x) * 0.7 - duck.vx) * Math.min(1, dt * 1.4);
        duck.vy += ((exit.y - duck.y) * 0.8 - duck.vy) * Math.min(1, dt * 1.4);
        duck.vx = Math.max(-58, Math.min(58, duck.vx));
        duck.vy = Math.max(-22, Math.min(22, duck.vy));
        duck.x += duck.vx * dt;
        duck.y += duck.vy * dt + Math.sin(duck.phase * 1.3) * 6 * dt;
        separateDuckFromBoat(duck, {
          left: bounds.left,
          right: innerWidth + 80,
          top: bounds.top,
          bottom: bounds.bottom,
        });
        if (duck.x > innerWidth + 80) ducks.splice(i, 1);
        continue;
      }
      if (duck.destX == null || duck.phase >= duck.destUntil || Math.hypot(duck.destX - duck.x, duck.destY - duck.y) < 18) {
        pickDuckDest(duck, bounds);
      }
      const target = duckRouteTarget(duck, duck.destX, duck.destY, bounds);
      duck.vx += ((target.x - duck.x) * 0.42 - duck.vx) * Math.min(1, dt * 1.1);
      duck.vy += ((target.y - duck.y) * 0.5 - duck.vy) * Math.min(1, dt * 1.1);
      duck.vx = Math.max(-58, Math.min(58, duck.vx));
      duck.vy = Math.max(-22, Math.min(22, duck.vy));
      duck.x += duck.vx * dt;
      duck.y += duck.vy * dt + Math.sin(duck.phase * 1.6) * 3 * dt;
      if (duck.x < bounds.left) duck.x += (bounds.left - duck.x) * Math.min(1, dt * 2);
      if (duck.x > bounds.right && duck.x < innerWidth) duck.x += (bounds.right - duck.x) * Math.min(1, dt * 2);
      separateDuckFromBoat(duck, bounds);
      if (Math.abs(duck.vx) > 2) aimDuck(duck, duck.vx < 0 ? -1 : 1, dt);
      else if (duck.turn > 0) aimDuck(duck, duck.nextFace, dt);
    }
    const gap = (style === "pixel" ? 46 : 40) * duckScale();
    for (let i = 0; i < ducks.length; i += 1) {
      const a = ducks[i];
      if (a.wait > 0 || a.leaving) continue;
      for (let j = i + 1; j < ducks.length; j += 1) {
        const b = ducks[j];
        if (b.wait > 0 || b.leaving) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist >= gap) continue;
        const push = (gap - dist) * 0.5;
        a.x -= (dx / dist) * push;
        b.x += (dx / dist) * push;
        a.y -= (dy / dist) * push * 0.45;
        b.y += (dy / dist) * push * 0.45;
      }
      separateDuckFromBoat(a, bounds);
      a.x = Math.max(bounds.left, Math.min(bounds.right, a.x));
      a.y = Math.max(bounds.top, Math.min(bounds.bottom, a.y));
      separateDuckFromBoat(a, bounds);
    }
  }

  function drawDucks(dt) {
    stepDucks(dt);
    const ordered = ducks.slice().sort((a, b) => a.y - b.y);
    for (const duck of ordered) {
      if (duck.wait > 0) continue;
      if (style === "pixel") drawPixelDuck(duck);
      else if (style === "voxel") drawVoxelDuck(duck);
      else if (style === "paper" && window.NodePaper) NodePaper.drawDuck(ctx, duck, duckScale());
      else drawDefaultDuck(duck);
    }
  }

  function drawDefaultDuck(duck) {
    const scale = duckScale() * 0.5;
    const mallard = duck.mallard;
    const body = mallard ? "#e0a03a" : "#fffaf2";
    const bodyDark = mallard ? "#c9842a" : "#f4efe4";
    const head = mallard ? "#1f7a45" : "#fffaf2";
    const bill = mallard ? "#e2b23a" : "#e08a32";
    const tail = mallard ? "#b56d22" : "#e7dcc8";
    const eye = mallard ? "#102018" : "#2a241c";
    ctx.save();
    ctx.translate(duck.x, duck.y);
    const turning = duck.turn > 0;
    ctx.scale((turning ? 1 : duck.face) * scale * 0.68, scale * 0.68);
    const paintFront = (mirror) => {
      ctx.fillStyle = mirror ? (mallard ? "#8a6230" : "#c5d0d6") : bodyDark;
      ctx.beginPath();
      ctx.ellipse(0, 8, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mirror ? (mallard ? "#a67a38" : "#d5dee4") : body;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mirror ? (mallard ? "#1a5a38" : "#d5dee4") : head;
      ctx.beginPath();
      ctx.arc(0, -14, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mirror ? (mallard ? "#b89240" : "#c48448") : bill;
      ctx.beginPath();
      ctx.ellipse(0, -8, 6, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!mirror) {
        ctx.fillStyle = eye;
        ctx.beginPath();
        ctx.arc(-4.5, -16, 1.5, 0, Math.PI * 2);
        ctx.arc(4.5, -16, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const paint = (mirror) => {
      ctx.fillStyle = mirror ? (mallard ? "#8a6230" : "#c5d0d6") : bodyDark;
      ctx.beginPath();
      ctx.ellipse(0, 8, 31, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mirror ? (mallard ? "#a67a38" : "#d5dee4") : body;
      ctx.beginPath();
      ctx.ellipse(-4, 0, 24, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mirror ? (mallard ? "#1a5a38" : "#d5dee4") : head;
      ctx.beginPath();
      ctx.arc(21, -12, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mirror ? (mallard ? "#b89240" : "#c48448") : bill;
      ctx.beginPath();
      ctx.ellipse(32, -9, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!mirror) {
        ctx.fillStyle = eye;
        ctx.beginPath();
        ctx.arc(24, -15, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = mirror ? (mallard ? "#6e4e28" : "#b7c4cc") : tail;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, 1);
      ctx.quadraticCurveTo(-32, -6, -20, 7);
      ctx.stroke();
    };
    if (reflectionLevel !== "off") {
      const water = 18;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-40, water, 84, 52);
      ctx.clip();
      ctx.globalAlpha = reflectionLevel === "soft" ? 0.32 : 0.5;
      const wobble = reflectionLevel === "full" ? Math.sin(duck.phase * 1.7) * 1.1 : 0;
      ctx.translate(wobble, water);
      ctx.scale(1, -0.72);
      ctx.translate(0, -water);
      if (turning) paintFront(true);
      else paint(true);
      ctx.restore();
    }
    if (turning) paintFront(false);
    else paint(false);
    ctx.restore();
  }

  const PIXEL_DUCK_WHITE = [
    "......www..",
    "......wewoo",
    ".wwwwwww...",
    "tWWWWWW....",
    ".WWWWWWW...",
  ];
  const PIXEL_DUCK_MALLARD = [
    "......ggg..",
    "......gEgyy",
    ".bbbbbbb...",
    "nBBBBBB....",
    ".BBBBBBB...",
  ];
  const PIXEL_DUCK_WHITE_FRONT = [
    "...www...",
    "..wewew..",
    "...ooo...",
    ".wwwwwww.",
    "WWWWWWWWW",
    ".WWWWWWW.",
  ];
  const PIXEL_DUCK_MALLARD_FRONT = [
    "...ggg...",
    "..gEgEg..",
    "...yyy...",
    ".bbbbbbb.",
    "BBBBBBBBB",
    ".BBBBBBB.",
  ];
  const PIXEL_DUCK_COLORS = {
    w: "#fffaf2",
    W: "#f4efe4",
    o: "#e08a32",
    t: "#e7dcc8",
    g: "#1f7a45",
    y: "#e2b23a",
    b: "#e0a03a",
    B: "#c9842a",
    n: "#b56d22",
    e: "#2a241c",
    E: "#102018",
  };
  const PIXEL_DUCK_REFLECT = {
    w: "#d5dee4",
    W: "#c5d0d6",
    o: "#c48448",
    t: "#b7c4cc",
    g: "#1a5a38",
    y: "#b89240",
    b: "#a67a38",
    B: "#8a6230",
    n: "#6e4e28",
    e: "#2a241c",
    E: "#102018",
  };

  function paintPixelDuck(ox, oy, rows, palette, flip) {
    for (let row = 0; row < rows.length; row += 1) {
      const src = flip ? rows.length - 1 - row : row;
      const line = rows[src];
      for (let col = 0; col < line.length; col += 1) {
        const color = palette[line[col]];
        if (!color) continue;
        const x = duckFaceFlip(ox, col, line.length);
        rect(x, oy + row, 1, 1, color);
      }
    }
  }

  let pixelDuckFace = 1;

  function duckFaceFlip(ox, col, width) {
    return pixelDuckFace < 0 ? ox + (width - 1 - col) : ox + col;
  }

  function drawPixelDuck(duck) {
    const turning = duck.turn > 0;
    const rows = turning
      ? (duck.mallard ? PIXEL_DUCK_MALLARD_FRONT : PIXEL_DUCK_WHITE_FRONT)
      : (duck.mallard ? PIXEL_DUCK_MALLARD : PIXEL_DUCK_WHITE);
    const width = rows[0].length;
    const x = Math.round(duck.x / pixel);
    const y = Math.round(duck.y / pixel);
    const ox = x - Math.floor(width / 2);
    const oy = y - (turning ? 4 : 3);
    pixelDuckFace = turning ? 1 : duck.face;
    pctx.save();
    if (reflectionLevel !== "off") {
      pctx.globalAlpha = reflectionLevel === "soft" ? 0.32 : 0.5;
      paintPixelDuck(ox, oy + rows.length, rows, PIXEL_DUCK_REFLECT, true);
      pctx.globalAlpha = 1;
    }
    paintPixelDuck(ox, oy, rows, PIXEL_DUCK_COLORS, false);
    pctx.restore();
  }

  function drawVoxelDuckBox(box, a, mirror) {
    drawVoxelBoatBox(box, a, mirror);
  }

  function voxelDuckBoxes(mallard) {
    if (mallard) {
      return [
        [0.05, 0.55, 0.35, 0.85, 0.45, 0.95, 240, 188, 85],
        [0.4, 2.35, 0, 1.05, 0.2, 1.35, 224, 160, 58],
        [2.15, 3.05, 0.85, 2.05, 0.4, 1.2, 47, 154, 88],
        [2.95, 3.7, 1.15, 1.5, 0.6, 1.05, 226, 178, 58],
      ];
    }
    return [
      [0.05, 0.55, 0.35, 0.85, 0.45, 0.95, 255, 250, 242],
      [0.4, 2.35, 0, 1.05, 0.2, 1.35, 244, 239, 228],
      [2.15, 3.05, 0.85, 2.05, 0.4, 1.2, 247, 241, 230],
      [2.95, 3.75, 1.15, 1.5, 0.6, 1.05, 224, 138, 50],
    ];
  }

  function voxelDuckFrontBoxes(mallard) {
    if (mallard) {
      return [
        [0.7, 1.5, 0.2, 0.7, 0.05, 0.4, 240, 188, 85],
        [0.25, 1.95, 0, 1.05, 0.25, 1.45, 224, 160, 58],
        [0.55, 1.65, 0.85, 2.05, 1.15, 2.05, 47, 154, 88],
        [0.78, 1.42, 1.15, 1.5, 1.95, 2.45, 226, 178, 58],
      ];
    }
    return [
      [0.7, 1.5, 0.2, 0.7, 0.05, 0.4, 255, 250, 242],
      [0.25, 1.95, 0, 1.05, 0.25, 1.45, 244, 239, 228],
      [0.55, 1.65, 0.85, 2.05, 1.15, 2.05, 247, 241, 230],
      [0.78, 1.42, 1.15, 1.5, 1.95, 2.5, 224, 138, 50],
    ];
  }

  function drawVoxelDuck(duck) {
    const boatA = Math.max(7, (isoA || 28) * 0.22) * duckScale() * 1.5;
    const a = boatA * 0.44;
    const bob = Math.sin(duck.phase * 1.6) * a * 0.05;
    const turning = duck.turn > 0;
    const boxes = turning ? voxelDuckFrontBoxes(duck.mallard) : voxelDuckBoxes(duck.mallard);
    ctx.save();
    ctx.translate(duck.x, duck.y + bob);
    ctx.scale(turning ? 1 : duck.face, 1);
    if (reflectionLevel !== "off") {
      ctx.save();
      ctx.globalAlpha = reflectionLevel === "soft" ? 0.3 : 0.48;
      const wobble = reflectionLevel === "full" ? Math.sin(duck.phase * 1.7) * 1.1 : 0;
      ctx.translate(wobble, Math.max(1, a * 0.12));
      for (const box of boxes) drawVoxelDuckBox(box, a, true);
      ctx.restore();
    }
    for (const box of boxes) drawVoxelDuckBox(box, a, false);
    ctx.fillStyle = duck.mallard ? "#102018" : "#2a241c";
    const eyeSize = Math.max(2, a * 0.16);
    if (turning) {
      const leftEye = voxelBoatPoint(0.78, 1.7, 2.0, a, false);
      const rightEye = voxelBoatPoint(1.28, 1.7, 2.0, a, false);
      ctx.fillRect(leftEye[0], leftEye[1], eyeSize, eyeSize);
      ctx.fillRect(rightEye[0], rightEye[1], eyeSize, eyeSize);
    } else {
      const eye = voxelBoatPoint(2.45, 1.7, 1.15, a, false);
      ctx.fillRect(eye[0], eye[1], eyeSize, eyeSize);
    }
    ctx.restore();
  }

  function drawOverlays(dt) {
    const boat = boatPose(dt);
    drawBoat(boat, "reflection");
    drawDucks(dt);
    drawBoat(boat, "body");
    drawWinPlane();
  }

  const publicTimers = [];

  function clearPublicTimers() {
    while (publicTimers.length) clearTimeout(publicTimers.pop());
  }

  function laterPublic(ms, work) {
    publicTimers.push(setTimeout(work, ms));
  }

  function playPublicBlock(event) {
    clearPublicTimers();
    beacon = 1;
    const votes = Math.max(0, Number(event.votes) || 0);
    const groups = 5;
    for (let i = 0; i < groups; i += 1) {
      laterPublic(280 + i * 420, () => lightWindows("cert", Math.max(8, Math.ceil(votes / groups))));
    }
    laterPublic(700, () => lightWindows("proposal", 1));
    if (event.ourVote) laterPublic(1500, () => launch("dud"));
    if (event.won) laterPublic(2100, () => startWinShow());
  }

  function onEvent(event) {
    if (event.kind === "status") {
      applyStatus(event.status);
      return;
    }
    if (event.kind === "public-block") {
      playPublicBlock(event);
      return;
    }
    if (event.kind === "our-vote") {
      launch("dud");
      return;
    }
    if (event.kind === "our-proposal") {
      launch("small");
      return;
    }
    if (event.kind === "won-block") {
      startWinShow();
      return;
    }
    if (event.kind === "win-banner") {
      if (winPlane) winPlane.info = event;
      else if (event.test) pendingBanner = event;
      else launchWinPlane(event);
      return;
    }
    if (event.kind === "heartbeat") {
      launchHeart();
      return;
    }
    if (event.kind === "commit") {
      beacon = 1;
      return;
    }
    if (event.kind === "activity") {
      lightWindows("soft", event.soft || 0);
      lightWindows("cert", (event.cert || 0) + (event.vote || 0));
      lightWindows("proposal", event.proposal || 0);
      return;
    }
    if (event.kind === "catchup" || event.kind === "equivocation" || event.kind === "upgrade" || event.kind === "prune" || event.kind === "rotate") {
      const notes = {
        catchup: "The node is catching up or recovering.",
        equivocation: "Possible duplicate participation key alert.",
        upgrade: "Protocol upgrade notice.",
        prune: "Old ledger data is being pruned.",
        rotate: "The node log rotated. The sky continues.",
      };
      banner.hidden = false;
      banner.textContent = notes[event.kind];
    }
  }

  function lightWindows(kind, amount) {
    if (style === "voxel") {
      lightVoxelWindows(kind, amount);
      return;
    }
    if (style === "default") {
      lightDefaultWindows(kind, amount);
      return;
    }
    if (style === "paper" && window.NodePaper) {
      NodePaper.light(kind, amount);
      return;
    }
    if (amount <= 0 || !mid.length) return;
    const tone = kind === "proposal" ? 3 : kind === "cert" ? 2 : 1;
    const picks = Math.min(kind === "proposal" ? 10 : 18, Math.max(3, Math.ceil(amount / (kind === "proposal" ? 1 : 8))));
    for (let n = 0; n < picks; n += 1) {
      const b = mid[Math.floor(Math.random() * mid.length)];
      const idx = Math.floor(Math.random() * b.heat.length);
      lightHeldWindow(b, idx, tone);
    }
  }

  function buildPixelSky() {
    pixelSky = document.createElement("canvas");
    pixelSky.width = pw;
    pixelSky.height = ph;
    const c = pixelSky.getContext("2d");
    const dot = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0));
    };
    const tone = look();
    const bands = tone.pixelBands;
    const bandH = Math.ceil(shore / bands.length);
    bands.forEach((color, i) => {
      dot(0, i * bandH, pw, bandH + 1, color);
      if (i < bands.length - 1) {
        for (let x = i % 2; x < pw; x += 2) dot(x, (i + 1) * bandH - 1, 1, 1, bands[i + 1]);
        for (let x = (i + 1) % 2; x < pw; x += 4) dot(x, (i + 1) * bandH - 2, 1, 1, bands[i + 1]);
      }
    });
    const cloud = (x, y, s, body, lit) => {
      dot(x, y + 2, 18 * s, 3, body);
      dot(x + 4 * s, y, 10 * s, 3, body);
      dot(x + 12 * s, y + 1, 8 * s, 3, body);
      dot(x + 4 * s, y, 10 * s, 1, lit);
      dot(x + 12 * s, y + 1, 8 * s, 1, lit);
      dot(x - 3, y + 4, 24 * s, 1, body);
    };
    cloud(Math.floor(pw * 0.1), Math.floor(ph * 0.2), 1.4, tone.pixelClouds[0][0], tone.pixelClouds[0][1]);
    cloud(Math.floor(pw * 0.4), Math.floor(ph * 0.1), 1, tone.pixelClouds[1][0], tone.pixelClouds[1][1]);
    cloud(Math.floor(pw * 0.7), Math.floor(ph * 0.22), 1.6, tone.pixelClouds[2][0], tone.pixelClouds[2][1]);
    for (let x = 0; x < pw; x += 1) {
      const h = 3 + Math.floor(cellHash(Math.floor(x / 5), 3, 80) * 7);
      dot(x, shore - 8 - h, 1, h + 8, tone.pixelFar);
    }
  }

  function drawSky(now) {
    if (!pixelSky) buildPixelSky();
    pctx.drawImage(pixelSky, 0, 0);
    const t = now / 1000;
    const tone = look();
    const starCount = Math.round(80 * tone.stars);
    for (let i = 0; i < starCount; i += 1) {
      const x = Math.floor(cellHash(i, 1, 90) * pw);
      const y = Math.floor(cellHash(i, 2, 91) * shore * 0.62);
      const twinkle = Math.sin(t * (0.8 + (i % 5) * 0.3) + i * 1.7);
      if (i % 4 === 0 && twinkle < -0.3) continue;
      rect(x, y, 1, 1, i % 6 === 0 ? tone.pixelStars[0] : twinkle > 0.5 ? tone.pixelStars[1] : tone.pixelStars[2]);
      if (i % 13 === 0 && twinkle > 0.7) {
        rect(x - 1, y, 3, 1, tone.pixelStars[3]);
        rect(x, y - 1, 1, 3, tone.pixelStars[3]);
        rect(x, y, 1, 1, tone.pixelStars[4]);
      }
    }
  }

  const WINDOW_HOLD = 4.5;
  const WINDOW_HOLD_EXTRA = 5.5;

  function lightHeldWindow(b, idx, tone) {
    b.heat[idx] = 1;
    b.hold[idx] = WINDOW_HOLD + Math.random() * WINDOW_HOLD_EXTRA;
    b.tone[idx] = tone;
  }

  function decayHeldWindows(buildings, dt, rate) {
    for (const b of buildings) {
      for (let i = 0; i < b.heat.length; i += 1) {
        if (b.hold[i] > 0) {
          b.hold[i] = Math.max(0, b.hold[i] - dt);
          continue;
        }
        if (b.heat[i] > 0) b.heat[i] = Math.max(0, b.heat[i] - dt * rate);
      }
    }
  }

  function heatWindowColor(tone) {
    if (tone === 3) return "#f0c36a";
    if (tone === 2) return "#8fe7ff";
    return "#6aa8d8";
  }

  function palette(layer, seed = 0) {
    const tone = look();
    if (layer === 0) return tone.pixelFarPal;
    const bodies = tone.pixelBodies;
    return { body: bodies[seed % bodies.length], shade: tone.pixelNear.shade, edge: tone.pixelNear.edge, window: tone.pixelNear.window };
  }

  function dimWindowColor(tone) {
    if (tone === 3) return "#5a4526";
    if (tone === 2) return "#2c5866";
    return "#26435c";
  }

  function drawBuilding(b, ground) {
    const pal = palette(b.layer, b.seed);
    const top = ground - b.h;
    rect(b.x, top, b.w, b.h, pal.body);
    rect(b.x, top, 2, b.h, pal.shade);
    rect(b.x + b.w - 1, top, 1, b.h, pal.edge);
    rect(b.x, top, b.w, 1, pal.edge);
    if (b.layer === 1 && b.w >= 10) {
      for (let y = top + 1; y < ground; y += 1) {
        if ((y + b.seed) % 3 === 0) rect(b.x + b.w - 2, y, 1, 1, look().pixelSide);
      }
    }
    if (b.layer === 1 && (b.kind === "block" || b.kind === "slab") && cellHash(b.seed, 2, 7) > 0.45) {
      const tx = b.x + 2 + Math.floor(cellHash(b.seed, 3, 7) * Math.max(1, b.w - 7));
      rect(tx, top - 4, 4, 3, pal.body);
      rect(tx, top - 4, 4, 1, pal.edge);
      rect(tx, top - 1, 1, 1, pal.shade);
      rect(tx + 3, top - 1, 1, 1, pal.shade);
    }
    if (b.kind === "setback") {
      rect(b.x + 2, top - 5, b.w - 4, 5, pal.body);
      rect(b.x + 2, top - 5, b.w - 4, 1, pal.edge);
    } else if (b.kind === "needle") {
      rect(b.x + Math.floor(b.w / 2), top - 8, 1, 8, pal.edge);
    } else if (b.kind === "twin") {
      rect(b.x + 2, top - 6, Math.floor(b.w * 0.38), 6, pal.body);
      rect(b.x + Math.floor(b.w * 0.55), top - 9, Math.floor(b.w * 0.34), 9, pal.body);
    } else if (b.kind === "tower") {
      rect(b.x + 2, top - 3, b.w - 4, 3, pal.body);
    }
    if (b.antenna) {
      const tipX = b.x + Math.floor(b.w / 2);
      const tipY = top - (b.kind === "setback" ? 12 : 10);
      rect(tipX, tipY + 1, 1, 9, look().pixelAntenna);
      rect(tipX, tipY, 1, 1, beacon > 0.08 ? "#ff4d5a" : "#a33a44");
      if (beacon > 0.08) {
        rect(tipX - 1, tipY, 3, 1, "#ff8a92");
        rect(tipX, tipY - 1, 1, 3, "#ff8a92");
      }
    }
    for (let row = 0; row < b.rows; row += 1) {
      for (let col = 0; col < b.cols; col += 1) {
        const idx = row * b.cols + col;
        const wx = b.x + 2 + col * 3;
        const wy = top + 3 + row * 4;
        const heat = b.heat[idx];
        if (heat > 0.5) {
          rect(wx - 1, wy - 1, 4, 4, dimWindowColor(b.tone[idx]));
          rect(wx, wy, 2, 2, heatWindowColor(b.tone[idx]));
          continue;
        }
        if (heat > 0.05) {
          rect(wx, wy, 2, 2, dimWindowColor(b.tone[idx]));
          continue;
        }
        rect(wx, wy, 1, 2, look().pixelIdle);
      }
    }
  }

  function drawQuay() {
    const tone = look();
    rect(0, shore - 3, pw, 3, tone.pixelQuay);
    rect(0, shore - 3, pw, 1, tone.pixelQuayEdge);
    for (let x = 6; x < pw; x += 22) {
      const lx = x + Math.floor(cellHash(x, 4, 5) * 6);
      rect(lx, shore - 8, 1, 5, tone.pixelLampPost);
      rect(lx - 1, shore - 9, 3, 1, tone.pixelLampHead);
      rect(lx, shore - 9, 1, 1, tone.pixelLamp);
    }
  }

  function drawWater(now) {
    const t = now / 1000;
    const depth = ph - waterTop;
    if (!pixelWaterSrc || pixelWaterSrc.width !== pw || pixelWaterSrc.height !== ph) {
      pixelWaterSrc = document.createElement("canvas");
      pixelWaterSrc.width = pw;
      pixelWaterSrc.height = ph;
    }
    const srcCtx = pixelWaterSrc.getContext("2d");
    srcCtx.drawImage(buffer, 0, 0);
    const tone = look();
    rect(0, waterTop, pw, depth, tone.pixelWater);
    if (reflectionLevel !== "off") {
      const step = reflectionLevel === "soft" ? 2 : 1;
      for (let y = 0; y < depth; y += step) {
        const src = shore - 1 - y;
        if (src < 0) break;
        const wobble = reflectionLevel === "soft" ? 0 : Math.round(Math.sin(y * 0.55 + t * 1.6) * Math.min(1.6, 0.2 + y / 22));
        pctx.drawImage(pixelWaterSrc, 0, src, pw, 1, wobble, waterTop + y, pw, step);
      }
    }
    pctx.fillStyle = tone.pixelWaterTint;
    pctx.fillRect(0, waterTop, pw, depth);
    for (let k = 1; k < 4; k += 1) {
      pctx.fillStyle = tone.pixelWaterDeep;
      pctx.fillRect(0, waterTop + Math.floor((depth * k) / 4), pw, depth);
    }
    pctx.fillStyle = tone.pixelSparkle;
    for (let n = 0; n < 34; n += 1) {
      const y = waterTop + 2 + ((n * 7) % Math.max(1, depth - 2));
      const x = ((n * 53 + Math.floor(t * (3 + (n % 4)) * 2)) % (pw + 20)) - 10;
      pctx.fillRect(x, y, 3 + (n % 6), 1);
    }
    const mx = pixelCelestial().x;
    if (reflectionLevel !== "off") for (let y = 2; y < depth; y += 2) {
      if (Math.sin(t * 3 + y * 1.3) < -0.2) continue;
      const w = 2 + Math.floor((y / depth) * 8 + ((y * 7) % 3));
      const wobble = Math.round(Math.sin(y * 0.9 + t * 2.2) * 2);
      rect(mx - Math.floor(w / 2) + wobble, waterTop + y, w, 1, y % 4 === 0 ? tone.pixelPath[0] : tone.pixelPath[1]);
    }
  }

  function decayWindows(dt) {
    if (style === "default") {
      decayHeldWindows(defaultMid, dt, 0.95);
      decayHeldWindows(defaultNear, dt, 0.95);
      return;
    }
    if (style === "paper" && window.NodePaper) {
      NodePaper.decay(dt);
      return;
    }
    decayHeldWindows(style === "voxel" ? [voxelWin] : mid, dt, 0.7);
  }

  function currentFps() {
    return targetFps;
  }

  function scheduleFrame() {
    if (hidden) {
      tickHeart();
      window.setTimeout(scheduleFrame, 250);
      return;
    }
    requestAnimationFrame(frame);
  }

  function adaptQuality(gap) {
    if (wallpaperMode) return;
    if (adaptIgnore > 0) {
      adaptIgnore -= 1;
      return;
    }
    const budget = 1000 / currentFps();
    if (gap > budget * 1.35) {
      slowScore += 1;
      fastScore = 0;
    } else {
      fastScore += 1;
      slowScore = Math.max(0, slowScore - 1);
    }
    if (slowScore >= 45) {
      slowScore = 0;
      if (quality > 0.55) {
        quality = Math.max(0.55, Math.round((quality - 0.15) * 100) / 100);
        resizeCanvas();
      }
      return;
    }
    if (fastScore >= 240) {
      fastScore = 0;
      if (quality < 1) {
        quality = Math.min(1, Math.round((quality + 0.15) * 100) / 100);
        resizeCanvas();
      }
    }
  }

  function frame(now) {
    if (hidden) {
      tickHeart();
      window.setTimeout(scheduleFrame, 250);
      return;
    }
    const budget = 1000 / currentFps();
    if (lastPaint && now - lastPaint < budget - 0.75) {
      scheduleFrame();
      return;
    }
    const gap = lastPaint ? now - lastPaint : budget;
    lastPaint = now;
    const dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    adaptQuality(gap);
    beacon = Math.max(0, beacon - dt * 0.85);
    decayWindows(dt);
    tickHeart();
    tickWinShow(now);
    if (style === "voxel") {
      drawVoxelScene(now, dt);
      drawOverlays(dt);
      drawSchemeFade(now);
      scenePainted = true;
      scheduleFrame();
      return;
    }
    if (style === "default") {
      drawDefaultScene(now, dt);
      drawOverlays(dt);
      drawSchemeFade(now);
      scenePainted = true;
      scheduleFrame();
      return;
    }
    if (style === "paper" && window.NodePaper) {
      NodePaper.draw(ctx, {
        scheme,
        now,
        dt,
        reflections: reflectionLevel,
        beacon,
        drawMoon: drawMoonLayer,
      });
      drawOverlays(dt);
      drawSchemeFade(now);
      scenePainted = true;
      scheduleFrame();
      return;
    }
    drawSky(now);
    drawMoonLayer();
    for (const b of far) drawBuilding(b, shore - 8);
    pctx.fillStyle = look().pixelHaze;
    pctx.fillRect(0, shore - 40, pw, 40);
    for (const b of mid) drawBuilding(b, shore);
    drawQuay();

    for (let i = shells.length - 1; i >= 0; i -= 1) {
      const shell = shells[i];
      shell.age += dt;
      shell.x += shell.vx * dt;
      shell.y += shell.vy * dt;
      shell.vy += 18 * dt;
      rect(shell.x, shell.y, 2, 4, shell.kind === "huge" ? "#f0c36a" : shell.kind === "small" ? "#7ee0ff" : "#f0d7a2");
      const stalled = shell.kind === "dud" && shell.vy > -6;
      if (shell.y <= shell.target || stalled || shell.age > 2.4) {
        explode(shell);
        shells.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const p = sparks[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 10 * dt;
      if (p.age >= p.life) {
        sparks.splice(i, 1);
        continue;
      }
      if (p.age < p.life * 0.75 || Math.sin(p.age * 30 + p.vx) > 0) {
        rect(p.x - p.vx * 0.08, p.y - p.vy * 0.08, 1, 1, p.color);
        rect(p.x, p.y, 2, 2, p.color);
      }
    }
    drawWater(now);
    drawOverlays(dt);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buffer, 0, 0, pw, ph, 0, 0, innerWidth, innerHeight);
    drawSchemeFade(now);
    scenePainted = true;
    scheduleFrame();
  }

  let voxelRows = 7;
  const VOXEL_VH = 1.1;
  const VOXEL_QUAY = 0.25;
  const VOXEL_FLOOR = 1 / 3;
  const VOXEL_FACADES = ["#20384a", "#1d3243", "#26304a", "#1b3640", "#28394a", "#232d44", "#1d3c4a"];
  const VOXEL_FOG = [22, 34, 50];
  const VOXEL_MOONLIGHT = [160, 190, 212];
  const VOXEL_DEEP = [5, 11, 18];

  function iso(x, y, z) {
    return {
      x: isoOx + (x - z) * isoA,
      y: isoOy + (x + z) * isoA * 0.5 - y * isoA * VOXEL_VH,
    };
  }

  function isoMirror(x, y, z) {
    return iso(x, -y, z);
  }

  function cellHash(a, b, salt) {
    const s = Math.sin(a * 127.1 + b * 311.7 + salt * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function hexRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }

  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function rgbCss(c, alpha = 1) {
    const ch = (v) => Math.round(Math.min(255, Math.max(0, v)));
    return `rgba(${ch(c[0])}, ${ch(c[1])}, ${ch(c[2])}, ${alpha})`;
  }

  function poly(c, pts, fill) {
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let n = 1; n < pts.length; n += 1) c.lineTo(pts[n].x, pts[n].y);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }

  function boxFaces(box, project) {
    const { x0, x1, y0, y1, z0, z1 } = box;
    return {
      top: [project(x0, y1, z0), project(x1, y1, z0), project(x1, y1, z1), project(x0, y1, z1)],
      left: [project(x0, y1, z1), project(x1, y1, z1), project(x1, y0, z1), project(x0, y0, z1)],
      right: [project(x1, y1, z0), project(x1, y1, z1), project(x1, y0, z1), project(x1, y0, z0)],
    };
  }

  function layoutVoxels() {
    voxelDirty = true;
    voxelMoonSprite = null;
    voxelMoonGlow = null;
    voxelHeartSprite = null;
    voxelHeartGlow = null;
    voxels = [];
    voxelCells = [];
    voxelLamps = [];
    const W = innerWidth;
    const H = innerHeight;
    const wide = layoutView() === "4:1";
    const ultra = layoutView() === "21:9";
    voxelRows = wide ? 6 : 7;
    isoA = wide
      ? Math.max(16, Math.min(40, H / 21))
      : ultra
        ? Math.max(24, Math.min(52, H / 23.5))
        : Math.max(24, Math.min(56, W / 42));
    isoOx = W * 0.5;
    voxelWaterY = Math.round(H * (wide ? 0.79 : 0.76));
    voxelWaterTop = voxelWaterY - isoA * 0.5;
    isoOy = voxelWaterY - voxelRows * isoA * 0.5;
    const cel = look().voxelCel;
    voxelMoon = {
      x: W * (scheme === "twilight" ? (wide ? 0.1 : ultra ? 0.12 : 0.17) : cel[0]),
      y: H * (scheme === "twilight" ? (wide ? 0.17 : 0.15) : cel[1]),
      r: Math.max(wide ? 12 : ultra ? 20 : 16, isoA * (ultra ? 0.7 : 0.55)),
    };
    const span = Math.ceil(W / (2 * isoA)) + 2;
    const maxH = Math.max(3, (isoOy + isoA * 0.5 - H * 0.12) / (isoA * VOXEL_VH) - VOXEL_QUAY - 1.2);

    const land = new Set();
    for (let k = 0; k < voxelRows; k += 1) {
      for (let u = -span; u <= span; u += 1) {
        if (Math.abs(u + k) % 2 !== 0) continue;
        const i = (k + u) / 2;
        const j = (k - u) / 2;
        if (k === voxelRows - 1 && cellHash(i, j, 1) < 0.28) continue;
        land.add(`${i},${j}`);
        voxelCells.push({ i, j, k, u, building: null, trees: null, lamps: [] });
      }
    }

    for (const cell of voxelCells) {
      const { i, j, k, u } = cell;
      cell.wallX = !land.has(`${i + 1},${j}`);
      cell.wallZ = !land.has(`${i},${j + 1}`);
      const r1 = cellHash(i, j, 2);
      const r2 = cellHash(i, j, 3);
      const r3 = cellHash(i, j, 4);
      const back = 1 - k / (voxelRows - 1);
      const front = k === voxelRows - 1;
      const uf = u / span;
      const cluster = Math.exp(-((uf + 0.32) ** 2) / 0.025) + 0.8 * Math.exp(-((uf - 0.34) ** 2) / 0.04);

      if ((cell.wallZ || cell.wallX) && cellHash(i, j, 9) > 0.3) {
        const lx = cell.wallX ? i + 0.94 : i + 0.5;
        const lz = cell.wallX ? j + 0.5 : j + 0.94;
        const lamp = {
          base: iso(lx, VOXEL_QUAY, lz),
          light: iso(lx, VOXEL_QUAY + 0.3, lz),
          refl: isoMirror(lx, VOXEL_QUAY + 0.3, lz),
        };
        cell.lamps.push(lamp);
        voxelLamps.push(lamp);
      }

      if ((front && r1 < 0.35) || (!front && r1 < 0.06)) {
        const trees = [];
        for (let n = 0; n < 3; n += 1) {
          const s = 0.14 + cellHash(i, j, 40 + n) * 0.1;
          const tx = i + 0.16 + cellHash(i, j, 20 + n) * 0.55;
          const tz = j + 0.16 + cellHash(i, j, 30 + n) * 0.55;
          trees.push({ x0: tx, x1: tx + s, z0: tz, z1: tz + s, y0: VOXEL_QUAY, y1: VOXEL_QUAY + s * 1.4 });
        }
        trees.sort((a, b) => (a.x0 + a.z0) - (b.x0 + b.z0));
        cell.park = true;
        cell.trees = { boxes: trees, details: [], facade: look().voxelTrees.slice(), fog: 0.15 + back * 0.5, slots: [] };
        continue;
      }

      let h = front
        ? 0.67 + Math.floor(r2 * 4) * VOXEL_FLOOR
        : 1 + back * 2.4 + r2 * 1.4 + cluster * (1.6 + r3 * 4.2) * (0.55 + back * 0.6);
      h = Math.max(VOXEL_FLOOR * 2, Math.min(maxH, Math.round(h / VOXEL_FLOOR) * VOXEL_FLOOR));
      const kind = h > 4.2 && r3 > 0.55 ? "tower" : h > 2.6 && r3 < 0.45 ? "setback" : "block";
      const ins = kind === "tower" ? 0.2 : 0.1 + r1 * 0.06;
      const base = { x0: i + ins, x1: i + 1 - ins, z0: j + ins, z1: j + 1 - ins, y0: VOXEL_QUAY, y1: VOXEL_QUAY + h };
      const boxes = [];
      if (kind === "setback") {
        const lower = Math.round((h * 0.6) / VOXEL_FLOOR) * VOXEL_FLOOR;
        const s = 0.13;
        boxes.push({ ...base, y1: VOXEL_QUAY + lower });
        boxes.push({ x0: base.x0 + s, x1: base.x1 - s, z0: base.z0 + s, z1: base.z1 - s, y0: VOXEL_QUAY + lower, y1: base.y1 });
      } else {
        boxes.push(base);
      }
      const top = boxes[boxes.length - 1];
      const details = [];
      if (r2 > 0.3 && top.x1 - top.x0 > 0.4) {
        const s = 0.14 + r3 * 0.1;
        const ox = top.x0 + 0.08 + cellHash(i, j, 5) * (top.x1 - top.x0 - s - 0.16);
        const oz = top.z0 + 0.08 + cellHash(i, j, 6) * (top.z1 - top.z0 - s - 0.16);
        details.push({ x0: ox, x1: ox + s, z0: oz, z1: oz + s, y0: top.y1, y1: top.y1 + 0.1 + r1 * 0.18 });
      }
      const b = {
        i, j, k, h, kind, boxes, details,
        facade: hexRgb(look().voxelFacades[Math.floor(cellHash(i, j, 7) * look().voxelFacades.length)]),
        fog: 0.06 + back * 0.4,
        id: voxels.length + 1,
        roof: iso((top.x0 + top.x1) / 2, top.y1, (top.z0 + top.z1) / 2),
        slots: [],
        antennaBox: null,
      };
      voxels.push(b);
      cell.building = b;
    }

    voxelBeacons = [];
    const tallest = voxels
      .filter((b) => b.k < voxelRows - 1 && b.roof.x > W * 0.06 && b.roof.x < W * 0.94)
      .sort((a, b) => b.h - a.h)
      .slice(0, 4);
    for (const b of tallest) {
      const top = b.boxes[b.boxes.length - 1];
      const cx = (top.x0 + top.x1) / 2;
      const cz = (top.z0 + top.z1) / 2;
      b.antennaBox = { x0: cx - 0.035, x1: cx + 0.035, z0: cz - 0.035, z1: cz + 0.035, y0: top.y1, y1: top.y1 + 0.9 };
      voxelBeacons.push({ tip: iso(cx, top.y1 + 0.93, cz), refl: isoMirror(cx, top.y1 + 0.93, cz) });
    }
  }

  function voxelTone(b, face, height, mirror) {
    const k = face === "top" ? 1.55 : face === "left" ? 1.08 : 0.46;
    const lift = 0.42 + 0.58 * Math.min(1, height / 6);
    let c = [b.facade[0] * k * lift, b.facade[1] * k * lift, b.facade[2] * k * lift];
    const tone = look();
    if (face === "top") c = mixRgb(c, tone.voxelLight, 0.22);
    else if (face === "left") c = mixRgb(c, tone.voxelLight, 0.07 * lift);
    c = mixRgb(c, tone.voxelFog, b.fog);
    return mirror ? mixRgb(c, tone.voxelDeep, 0.35) : c;
  }

  function paintFace(c, pts, top, bottom) {
    const y0 = (pts[0].y + pts[1].y) / 2;
    const y1 = (pts[2].y + pts[3].y) / 2;
    if (Math.abs(y1 - y0) < 1) {
      poly(c, pts, rgbCss(top));
      return;
    }
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, rgbCss(top));
    g.addColorStop(1, rgbCss(bottom));
    poly(c, pts, g);
  }

  function voxelWindowSlots(b) {
    const slots = [];
    const wh = VOXEL_FLOOR * 0.27;
    for (const box of b.boxes) {
      const floors = Math.floor((box.y1 - box.y0) / VOXEL_FLOOR + 0.01);
      for (const face of ["left", "right"]) {
        const start = face === "left" ? box.x0 : box.z0;
        const len = face === "left" ? box.x1 - box.x0 : box.z1 - box.z0;
        const cols = Math.max(1, Math.floor(len / 0.22));
        const ww = Math.min(0.07, (len / cols) * 0.32);
        for (let f = 0; f < floors; f += 1) {
          const cy = box.y0 + (f + 0.5) * VOXEL_FLOOR;
          for (let col = 0; col < cols; col += 1) {
            const along = start + (col + 0.5) * (len / cols);
            const corners = face === "left"
              ? [[along - ww, cy + wh, box.z1], [along + ww, cy + wh, box.z1], [along + ww, cy - wh, box.z1], [along - ww, cy - wh, box.z1]]
              : [[box.x1, cy + wh, along - ww], [box.x1, cy + wh, along + ww], [box.x1, cy - wh, along + ww], [box.x1, cy - wh, along - ww]];
            const center = face === "left" ? [along, cy, box.z1] : [box.x1, cy, along];
            const c = iso(center[0], center[1], center[2]);
            const p = corners.map((q) => iso(q[0], q[1], q[2]));
            slots.push({
              glow: p.map((q) => ({ x: c.x + (q.x - c.x) * 2.3, y: c.y + (q.y - c.y) * 1.9 })),
              b,
              face,
              height: cy,
              shade: 0.55 + cellHash(b.id * 7 + f, col + (face === "left" ? 0 : 50), 11) * 0.18,
              p,
              pr: corners.map((q) => isoMirror(q[0], q[1], q[2])),
              c,
              rc: isoMirror(center[0], center[1], center[2]),
              rvis: false,
            });
          }
        }
      }
    }
    return slots;
  }

  function drawVoxelShape(c, b, mirror, idFill) {
    const project = mirror ? isoMirror : iso;
    const parts = b.antennaBox ? [...b.boxes, ...b.details, b.antennaBox] : [...b.boxes, ...b.details];
    for (const box of parts) {
      const f = boxFaces(box, project);
      if (idFill) {
        poly(c, f.left, idFill);
        poly(c, f.right, idFill);
        if (!mirror) poly(c, f.top, idFill);
        continue;
      }
      paintFace(c, f.left, voxelTone(b, "left", box.y1, mirror), voxelTone(b, "left", box.y0, mirror));
      paintFace(c, f.right, voxelTone(b, "right", box.y1, mirror), voxelTone(b, "right", box.y0, mirror));
      if (mirror) continue;
      poly(c, f.top, rgbCss(voxelTone(b, "top", box.y1, false)));
      const rim = 1 - b.fog;
      c.lineWidth = 1;
      c.strokeStyle = `rgba(${look().voxelRim}, ${0.16 * rim})`;
      c.beginPath();
      c.moveTo(f.top[0].x, f.top[0].y);
      for (let n = 1; n < 4; n += 1) c.lineTo(f.top[n].x, f.top[n].y);
      c.closePath();
      c.stroke();
      c.strokeStyle = `rgba(${look().voxelEdge}, ${0.12 * rim})`;
      c.beginPath();
      c.moveTo(f.left[1].x, f.left[1].y);
      c.lineTo(f.left[2].x, f.left[2].y);
      c.stroke();
      const edge = c.createLinearGradient(0, f.left[0].y, 0, f.left[3].y);
      edge.addColorStop(0, `rgba(${look().voxelLip}, ${0.3 * rim})`);
      edge.addColorStop(1, `rgba(${look().voxelLip}, 0)`);
      c.strokeStyle = edge;
      c.beginPath();
      c.moveTo(f.left[0].x + 0.5, f.left[0].y);
      c.lineTo(f.left[3].x + 0.5, f.left[3].y);
      c.stroke();
    }
  }

  function drawVoxelGlass(c, b, mirror) {
    for (const slot of b.slots) {
      let glass = mixRgb(voxelTone(b, slot.face, slot.height, mirror), look().voxelDeep, slot.shade);
      if (slot.face === "left" && !mirror) glass = mixRgb(glass, look().voxelGlass, 0.1);
      poly(c, mirror ? slot.pr : slot.p, rgbCss(glass));
    }
  }

  function drawVoxelLand(c, cell, mirror, idFill) {
    const f = boxFaces(
      { x0: cell.i, x1: cell.i + 1, z0: cell.j, z1: cell.j + 1, y0: 0, y1: VOXEL_QUAY },
      mirror ? isoMirror : iso,
    );
    const fog = 0.15 + (1 - cell.k / (voxelRows - 1)) * 0.45;
    const tone = look();
    if (!mirror) poly(c, f.top, idFill || rgbCss(mixRgb(cell.park ? tone.voxelPark : tone.voxelLand, tone.voxelFog, fog)));
    if (cell.wallZ) poly(c, f.left, idFill || rgbCss(mirror ? tone.voxelWallZm : tone.voxelWallZ));
    if (cell.wallX) poly(c, f.right, idFill || rgbCss(mirror ? tone.voxelWallXm : tone.voxelWallX));
    if (mirror || idFill || !(cell.wallZ || cell.wallX)) return;
    c.lineWidth = 1;
    c.strokeStyle = scheme === "twilight" ? "rgba(150, 180, 200, 0.22)" : `rgba(${look().voxelRim}, 0.28)`;
    c.beginPath();
    if (cell.wallZ) {
      c.moveTo(f.left[0].x, f.left[0].y);
      c.lineTo(f.left[1].x, f.left[1].y);
    }
    if (cell.wallX) {
      c.moveTo(f.right[0].x, f.right[0].y);
      c.lineTo(f.right[1].x, f.right[1].y);
    }
    c.stroke();
  }

  function drawVoxelLamp(c, lamp) {
    const lit = look().voxelLamp;
    c.strokeStyle = scheme === "daylight" ? "rgba(70, 64, 56, 0.9)" : "rgba(20, 30, 38, 0.9)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(lamp.base.x, lamp.base.y);
    c.lineTo(lamp.light.x, lamp.light.y);
    c.stroke();
    if (lit <= 0.02) {
      c.fillStyle = "#8a8478";
      c.fillRect(lamp.light.x - 1, lamp.light.y - 1, 2, 2);
      return;
    }
    const r = isoA * 0.32;
    const g = c.createRadialGradient(lamp.light.x, lamp.light.y, 0, lamp.light.x, lamp.light.y, r);
    g.addColorStop(0, `rgba(255, 200, 130, ${0.42 * lit})`);
    g.addColorStop(1, "rgba(255, 200, 130, 0)");
    c.fillStyle = g;
    c.fillRect(lamp.light.x - r, lamp.light.y - r, r * 2, r * 2);
    c.fillStyle = "#ffe2b0";
    c.fillRect(lamp.light.x - 1, lamp.light.y - 1, 2, 2);
  }

  function voxelLayer() {
    const layer = document.createElement("canvas");
    layer.width = canvas.width;
    layer.height = canvas.height;
    const c = layer.getContext("2d");
    c.setTransform(canvas.width / innerWidth, 0, 0, canvas.height / innerHeight, 0, 0);
    return [layer, c];
  }

  function drawVoxelSky(c, W, H) {
    const tone = look();
    const g = c.createLinearGradient(0, 0, 0, voxelWaterY);
    g.addColorStop(0, tone.voxelSky[0]);
    g.addColorStop(0.5, tone.voxelSky[1]);
    g.addColorStop(0.82, tone.voxelSky[2]);
    g.addColorStop(1, tone.voxelSky[3]);
    c.fillStyle = g;
    c.fillRect(0, 0, W, voxelWaterY);

    const hx = W * 0.55;
    const hy = voxelWaterY - isoA * 2;
    const glow = c.createRadialGradient(hx, hy, 0, hx, hy, W * 0.55);
    glow.addColorStop(0, tone.voxelGlow[0]);
    glow.addColorStop(0.5, tone.voxelGlow[1]);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    c.fillStyle = glow;
    c.fillRect(0, 0, W, voxelWaterY);

    const starCount = Math.round(80 * tone.stars);
    for (let n = 0; n < starCount; n += 1) {
      const x = cellHash(n, 1, 50) * W;
      const y = cellHash(n, 2, 51) * H * 0.5;
      const big = cellHash(n, 3, 52) > 0.88;
      c.fillStyle = `rgba(${tone.voxelStar}, ${0.15 + cellHash(n, 4, 53) * 0.5})`;
      c.fillRect(x, y, big ? 1.6 : 1, big ? 1.6 : 1);
    }

    const { x: mx, y: my, r: mr } = voxelMoon;
    c.filter = `blur(${Math.round(isoA * 0.25)}px)`;
    for (let n = 0; n < 7; n += 1) {
      const cx = n === 0 ? mx + mr * 1.5 : cellHash(n, 5, 60) * W;
      const cy = n === 0 ? my + mr * 0.5 : H * (0.08 + cellHash(n, 6, 61) * 0.36);
      const rx = W * (0.1 + cellHash(n, 7, 62) * 0.18);
      const ry = H * (0.008 + cellHash(n, 8, 63) * 0.014);
      c.fillStyle = tone.voxelCloud[0];
      c.beginPath();
      c.ellipse(cx, cy - ry * 0.6, rx * 0.9, ry, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = n === 0 ? tone.voxelCloud[1] : tone.voxelCloud[2];
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.filter = "none";

    const farBase = isoOy + isoA * 0.9;
    let x = -isoA * 0.5;
    let n = 0;
    c.fillStyle = tone.voxelFar;
    while (x < W) {
      const w = isoA * (0.35 + cellHash(n, 9, 70) * 0.9);
      const h = isoA * (0.6 + cellHash(n, 10, 71) * 2.4);
      c.fillRect(x, farBase - h, w, h);
      x += w + isoA * cellHash(n, 11, 72) * 0.3;
      n += 1;
    }
    const haze = c.createLinearGradient(0, farBase - isoA * 3, 0, farBase);
    haze.addColorStop(0, `rgba(${tone.voxelHaze}, 0)`);
    haze.addColorStop(1, `rgba(${tone.voxelHaze}, 0.75)`);
    c.fillStyle = haze;
    c.fillRect(0, farBase - isoA * 3, W, isoA * 3);

    const water = c.createLinearGradient(0, voxelWaterTop, 0, H);
    water.addColorStop(0, tone.voxelWater[0]);
    water.addColorStop(1, tone.voxelWater[1]);
    c.fillStyle = water;
    c.fillRect(0, voxelWaterTop, W, H - voxelWaterTop);
  }

  function voxelIdCss(id) {
    return `rgb(${id & 255}, ${(id >> 8) & 255}, 7)`;
  }

  function buildVoxelCaches() {
    voxelDirty = false;
    const W = innerWidth;
    const H = innerHeight;
    for (const b of voxels) b.slots = voxelWindowSlots(b);

    const idCanvas = document.createElement("canvas");
    idCanvas.width = W;
    idCanvas.height = H;
    const ic = idCanvas.getContext("2d", { willReadFrequently: true });
    for (const cell of voxelCells) {
      drawVoxelLand(ic, cell, false, "#000");
      if (cell.trees) drawVoxelShape(ic, cell.trees, false, "#000");
      if (cell.building) drawVoxelShape(ic, cell.building, false, voxelIdCss(cell.building.id));
    }
    const direct = ic.getImageData(0, 0, W, H).data;
    ic.fillStyle = "#000";
    ic.fillRect(0, 0, W, H);
    for (const cell of voxelCells) {
      drawVoxelLand(ic, cell, true, "#000");
      if (cell.building) drawVoxelShape(ic, cell.building, true, voxelIdCss(cell.building.id));
    }
    for (const cell of voxelCells) drawVoxelLand(ic, cell, false, "#000");
    const mirrored = ic.getImageData(0, 0, W, H).data;
    const sample = (data, p) => {
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      if (x < 0 || y < 0 || x >= W || y >= H) return -1;
      const o = (y * W + x) * 4;
      return data[o + 2] === 7 ? data[o] + data[o + 1] * 256 : 0;
    };
    const mid = (a, q) => ({ x: (a.x + q.x) / 2, y: (a.y + q.y) / 2 });
    voxelSlots = [];
    for (const b of voxels) {
      for (const slot of b.slots) {
        if (sample(direct, slot.c) !== b.id) continue;
        if (sample(direct, mid(slot.c, slot.p[0])) !== b.id) continue;
        if (sample(direct, mid(slot.c, slot.p[2])) !== b.id) continue;
        slot.rvis = slot.rc.y > voxelWaterTop + 1 && sample(mirrored, slot.rc) === b.id;
        voxelSlots.push(slot);
      }
    }
    const prevWin = voxelWin;
    voxelWin = {
      heat: new Float32Array(voxelSlots.length),
      hold: new Float32Array(voxelSlots.length),
      tone: new Uint8Array(voxelSlots.length),
    };
    if (prevWin.heat.length === voxelWin.heat.length) {
      voxelWin.heat.set(prevWin.heat);
      voxelWin.hold.set(prevWin.hold);
      voxelWin.tone.set(prevWin.tone);
    }

    let c;
    [voxelSky, c] = voxelLayer();
    drawVoxelSky(c, W, H);

    [voxelRefl, c] = voxelLayer();
    for (const cell of voxelCells) {
      drawVoxelLand(c, cell, true);
      if (!cell.building) continue;
      drawVoxelShape(c, cell.building, true);
      drawVoxelGlass(c, cell.building, true);
    }
    c.globalCompositeOperation = "source-atop";
    const dim = c.createLinearGradient(0, voxelWaterTop, 0, H);
    dim.addColorStop(0, look().voxelRefl[0]);
    dim.addColorStop(1, look().voxelRefl[1]);
    c.fillStyle = dim;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = "source-over";

    [voxelCity, c] = voxelLayer();
    for (const cell of voxelCells) {
      drawVoxelLand(c, cell, false);
      if (cell.trees) drawVoxelShape(c, cell.trees, false);
      if (cell.building) {
        drawVoxelShape(c, cell.building, false);
        drawVoxelGlass(c, cell.building, false);
      }
      for (const lamp of cell.lamps) drawVoxelLamp(c, lamp);
    }
    const mistTop = isoOy - isoA * 1.5;
    const mistBottom = voxelWaterY + isoA * 0.8;
    const mist = c.createLinearGradient(0, mistTop, 0, mistBottom);
    mist.addColorStop(0, `rgba(${look().voxelMist}, 0)`);
    mist.addColorStop(0.7, `rgba(${look().voxelMist}, 0.14)`);
    mist.addColorStop(1, `rgba(${look().voxelMist}, 0)`);
    c.fillStyle = mist;
    c.fillRect(0, mistTop, W, mistBottom - mistTop);
  }

  function voxelRipple(y, t) {
    const d = Math.max(0, (y - voxelWaterY) / Math.max(1, innerHeight - voxelWaterY));
    return Math.sin(y * 0.11 + t * 1.6) * (0.6 + d * 2.6) + Math.sin(y * 0.037 - t * 0.9) * (0.4 + d * 2.2);
  }

  function lightVoxelWindows(kind, amount) {
    if (amount <= 0 || !voxelSlots.length) return;
    const tone = kind === "proposal" ? 3 : kind === "cert" ? 2 : 1;
    const picks = Math.min(kind === "proposal" ? 10 : 22, Math.max(4, Math.ceil(amount / (kind === "proposal" ? 1 : 7))));
    for (let n = 0; n < picks; n += 1) {
      lightHeldWindow(voxelWin, Math.floor(Math.random() * voxelSlots.length), tone);
    }
  }

  function launchVoxel(kind) {
    const open = voxels.filter((b) => b.roof.x > innerWidth * 0.05 && b.roof.x < innerWidth * 0.95);
    let pick = null;
    for (let n = 0; n < 3; n += 1) {
      const b = open[Math.floor(Math.random() * open.length)];
      if (b && (!pick || b.h > pick.h)) pick = b;
    }
    const x = pick ? pick.roof.x : innerWidth * 0.5;
    const y = pick ? pick.roof.y : innerHeight * 0.62;
    const sky = innerHeight * (kind === "dud" ? 0.36 : kind === "small" ? 0.28 : 0.3);
    voxelShells.push({
      kind,
      x,
      y,
      vx: (Math.random() - 0.5) * 24,
      vy: kind === "huge" ? -280 : kind === "small" ? -230 : -190,
      target: Math.max(innerHeight * 0.08, Math.min(sky, y - innerHeight * 0.18)),
      age: 0,
    });
  }

  function voxelBurst(x, y, count, color, speed, life) {
    count = scaledCount(count);
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.25;
      const mag = speed * fxScale * (0.45 + Math.random() * 0.7);
      voxelSparks.push({
        x, y,
        vx: Math.cos(ang) * mag,
        vy: Math.sin(ang) * mag,
        color, life, age: 0,
      });
    }
    const sparkCap = Math.round(900 * particleScale());
    if (voxelSparks.length > sparkCap) voxelSparks.splice(0, voxelSparks.length - sparkCap);
  }

  function explodeVoxel(shell) {
    if (shell.kind === "dud") {
      voxelBurst(shell.x, shell.y, 18, "#f0d7a2", 55, 0.9);
      return;
    }
    if (shell.kind === "small") {
      voxelBurst(shell.x, shell.y, 64, "#7ee0ff", 125, 1.4);
      voxelRings.push({ x: shell.x, y: shell.y, r: 8, age: 0, life: 0.65, color: "rgba(126,224,255,0.9)" });
      voxelFlash = Math.max(voxelFlash, 0.35);
      voxelFlashAt = { x: shell.x, y: shell.y, color: "126, 224, 255" };
      return;
    }
    voxelFlash = 1;
    voxelFlashAt = { x: shell.x, y: shell.y, color: "255, 205, 140" };
    voxelBurst(shell.x, shell.y, 150, "#f0c36a", 250, 2.4);
    voxelBurst(shell.x, shell.y, 80, "#fff4d2", 170, 2);
    voxelBurst(shell.x, shell.y, 56, "#7ee0ff", 205, 1.8);
    voxelRings.push({ x: shell.x, y: shell.y, r: 14, age: 0, life: 1.3, color: "rgba(240,195,106,0.95)" });
    window.setTimeout(() => {
      voxelBurst(shell.x - 70, shell.y + 20, 32, "#f0c36a", 95, 1.2);
      voxelBurst(shell.x + 75, shell.y - 14, 32, "#fff4d2", 95, 1.2);
    }, 180);
  }

  function drawVoxelReflections(t) {
    const W = innerWidth;
    const H = innerHeight;
    const wTop = voxelWaterTop;
    const scale = canvas.width / W;
    if (reflectionLevel !== "off") {
      const step = reflectionLevel === "soft" ? 6 : 3;
      for (let y = Math.floor(wTop); y < H; y += step) {
        const h = Math.min(step, H - y);
        const ripple = reflectionLevel === "soft" ? 0 : voxelRipple(y, t);
        ctx.drawImage(voxelRefl, 0, y * scale, canvas.width, h * scale, ripple, y, W, h);
      }
    }

    ctx.globalCompositeOperation = "lighter";
    if (reflectionLevel !== "off") {
      for (let n = 0; n < 26; n += 1) {
        const f = (n * 0.618) % 1;
        const y = wTop + 6 + f * (H - wTop - 6);
        const len = 16 + f * 90;
        const x = ((n * 211 + t * (8 + (n % 5) * 3)) % (W + 200)) - 100;
        ctx.fillStyle = `rgba(${look().voxelSparkle}, ${0.035 + 0.03 * Math.sin(t * 0.8 + n)})`;
        ctx.fillRect(x, y, len, 1);
      }

      for (let n = 0; n < 34; n += 1) {
        const f = n / 34;
        const y = voxelWaterY + 3 + f * (H - voxelWaterY - 3);
        const flick = 0.5 + 0.5 * Math.sin(t * 2.3 + n * 1.9);
        const w = (8 + f * 44) * (0.4 + flick * 0.8);
        ctx.fillStyle = `rgba(${look().voxelPath}, ${(0.07 + flick * 0.2) * (1 - f * 0.45)})`;
        ctx.fillRect(voxelMoon.x - w / 2 + voxelRipple(y, t) * 2, y, w, 1.5);
      }

      if (reflectionLevel === "full") {
        for (const lamp of voxelLamps) {
          for (let n = 0; n < 7; n += 1) {
            const y = lamp.refl.y + n * isoA * 0.12;
            if (y < wTop || y > H) continue;
            const w = 2 + n * 0.6;
            ctx.fillStyle = `rgba(255, 190, 120, ${0.3 * look().voxelLamp * (1 - n / 7)})`;
            ctx.fillRect(lamp.refl.x - w / 2 + voxelRipple(y, t) * 1.5, y, w, isoA * 0.07);
          }
        }

        const ww = isoA * 0.06;
        const wh = isoA * 0.14;
        for (let n = 0; n < voxelSlots.length; n += 1) {
          const heat = voxelWin.heat[n];
          if (heat < 0.04) continue;
          const slot = voxelSlots[n];
          if (!slot.rvis) continue;
          ctx.globalAlpha = Math.min(1, heat) * 0.5;
          ctx.fillStyle = heatWindowColor(voxelWin.tone[n]);
          ctx.fillRect(slot.rc.x - ww + voxelRipple(slot.rc.y, t) * 1.4, slot.rc.y - wh * 0.5, ww * 2, wh);
        }
        ctx.globalAlpha = 1;

        for (const bc of voxelBeacons) {
          if (bc.refl.y < wTop || bc.refl.y > H) continue;
          const x = bc.refl.x + voxelRipple(bc.refl.y, t) * 2;
          ctx.fillStyle = `rgba(255, 70, 85, ${0.18 + beacon * 0.45})`;
          ctx.fillRect(x - 1.5, bc.refl.y - 3, 3, 6 + beacon * 6);
        }

        for (const p of voxelSparks) {
          const ry = voxelWaterY + (voxelWaterY - p.y) * 0.32;
          if (ry < wTop || ry > H) continue;
          ctx.globalAlpha = Math.max(0, 1 - p.age / p.life) * 0.3;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x + voxelRipple(ry, t) * 2, ry, 2, 3);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function drawVoxelLights() {
    ctx.globalCompositeOperation = "lighter";
    for (let n = 0; n < voxelSlots.length; n += 1) {
      const heat = voxelWin.heat[n];
      if (heat < 0.02) continue;
      ctx.globalAlpha = Math.min(1, heat) * 0.2;
      poly(ctx, voxelSlots[n].glow, heatWindowColor(voxelWin.tone[n]));
    }
    ctx.globalCompositeOperation = "source-over";
    for (let n = 0; n < voxelSlots.length; n += 1) {
      const heat = voxelWin.heat[n];
      if (heat < 0.02) continue;
      ctx.globalAlpha = Math.min(1, heat);
      poly(ctx, voxelSlots[n].p, heatWindowColor(voxelWin.tone[n]));
    }
    ctx.globalAlpha = 1;

    for (const bc of voxelBeacons) {
      const { x, y } = bc.tip;
      if (beacon > 0.04) {
        const r = isoA * (0.35 + beacon * 0.6);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, `rgba(255, 70, 85, ${beacon * 0.55})`);
        glow.addColorStop(1, "rgba(255, 70, 85, 0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = glow;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.fillStyle = beacon > 0.08 ? "#ff5866" : "#8e2f3a";
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
  }

  function drawVoxelScene(now, dt) {
    if (voxelDirty) buildVoxelCaches();
    const t = now / 1000;
    const W = innerWidth;
    const H = innerHeight;
    blitCanvas(voxelSky);
    drawMoonLayer();
    drawVoxelReflections(t);
    blitCanvas(voxelCity);

    if (voxelFlash > 0.01) {
      const { x, y, color } = voxelFlashAt;
      const r = Math.max(W, H) * 0.6;
      const flash = ctx.createRadialGradient(x, y, 0, x, y, r);
      flash.addColorStop(0, `rgba(${color}, ${voxelFlash * 0.2})`);
      flash.addColorStop(1, `rgba(${color}, 0)`);
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      voxelFlash = Math.max(0, voxelFlash - dt * 1.6);
    }

    drawVoxelLights();

    ctx.globalCompositeOperation = "lighter";
    for (let i = voxelShells.length - 1; i >= 0; i -= 1) {
      const shell = voxelShells[i];
      shell.age += dt;
      shell.x += shell.vx * dt;
      shell.y += shell.vy * dt;
      shell.vy += 40 * dt;
      ctx.fillStyle = shell.kind === "huge" ? "#f0c36a" : shell.kind === "small" ? "#7ee0ff" : "#f0d7a2";
      ctx.globalAlpha = 0.35;
      ctx.fillRect(shell.x - 1, shell.y + 4, 3, 16);
      ctx.globalAlpha = 1;
      ctx.fillRect(shell.x - 1.5, shell.y - 1.5, 4, 5);
      const stalled = shell.kind === "dud" && shell.vy > -16;
      if (shell.y <= shell.target || stalled || shell.age > 2.4) {
        explodeVoxel(shell);
        voxelShells.splice(i, 1);
      }
    }
    for (let i = voxelRings.length - 1; i >= 0; i -= 1) {
      const ring = voxelRings[i];
      ring.age += dt;
      ring.r += 80 * dt;
      const alpha = Math.max(0, 1 - ring.age / ring.life);
      if (alpha <= 0) {
        voxelRings.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ring.color;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (let i = voxelSparks.length - 1; i >= 0; i -= 1) {
      const p = voxelSparks[i];
      p.age += dt;
      const drag = Math.max(0, 1 - dt * 0.55);
      p.vx *= drag;
      p.vy *= drag;
      p.vy += 40 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.life) {
        voxelSparks.splice(i, 1);
        continue;
      }
      const life = p.age / p.life;
      const fade = Math.max(0, 1 - life * life) * (life > 0.6 ? 0.65 + 0.35 * Math.sin(p.age * 40 + p.vx) : 1);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = fade * 0.35;
      ctx.fillRect(p.x - p.vx * 0.07 - 2, p.y - p.vy * 0.07 - 2, 4, 4);
      ctx.globalAlpha = fade;
      ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function defaultProfile(t, seed) {
    const peaks = [
      [0.12 + (seed % 5) * 0.01, 0.58, 0.11],
      [0.31, 0.86, 0.08],
      [0.47, 0.64, 0.07],
      [0.63, 1.0, 0.09],
      [0.79, 0.74, 0.08],
      [0.93, 0.5, 0.1],
    ];
    let value = 0.16;
    for (const [center, amp, width] of peaks) {
      const d = (t - center) / width;
      value = Math.max(value, amp * Math.exp(-d * d));
    }
    return value;
  }

  function makeDefaultLayer(minH, maxH, minW, maxW, seed, overlap) {
    const buildings = [];
    let x = 0;
    let i = 0;
    while (x < innerWidth) {
      const w = (minW + ((i * 17 + seed) % (maxW - minW + 1))) * defaultScale * (layoutView() === "4:1" ? 0.72 : 1);
      const t = Math.min(1, (x + w * 0.5) / Math.max(1, innerWidth));
      const wave = defaultProfile(t, seed);
      const jitter = ((i * 13 + seed) % 17) / 17;
      const h = (minH + (maxH - minH) * (wave * 0.88 + jitter * 0.12)) * defaultScale * defaultHScale;
      const gapX = 8 * defaultScale;
      const gapY = 11 * defaultScale;
      const cols = Math.max(2, Math.floor((w - 12 * defaultScale) / gapX));
      const rows = Math.max(4, Math.floor((h - 18 * defaultScale) / gapY));
      buildings.push({
        x, w, h,
        antenna: false,
        crown: h > (minH + maxH) * 0.42 * defaultScale ? (i + seed) % 3 : 0,
        cols, rows, gapX, gapY,
        seed: i + seed,
        heat: new Float32Array(cols * rows),
        hold: new Float32Array(cols * rows),
        tone: new Uint8Array(cols * rows),
      });
      x += Math.max(10, w * overlap);
      i += 1;
    }
    return buildings;
  }

  function layoutDefaultSkyline() {
    defaultHScale = layoutView() === "4:1" ? Math.min(1, innerHeight / 1070) : 1;
    defaultGround = Math.round(innerHeight * (layoutView() === "4:1" ? 0.84 : 0.86));
    defaultMoon = null;
    defaultMoonGlow = null;
    defaultHeartGlow = null;
    defaultHeartSprite = null;
    defaultCache = null;
    defaultSky = null;
    defaultCity = null;
    defaultFar = makeDefaultLayer(150, 420, 24, 50, 3, 0.96);
    defaultMid = makeDefaultLayer(110, 330, 32, 64, 7, 1.0);
    defaultNear = makeDefaultLayer(60, 210, 40, 82, 11, 1.14);
    const tallest = [...defaultMid].filter((b) => b.x > 40 && b.x + b.w < innerWidth - 40).sort((a, b) => b.h - a.h).slice(0, 4);
    for (const building of tallest) building.antenna = true;
  }

  function launchDefault(kind) {
    const open = defaultNear.filter((b) => b.x > innerWidth * 0.22 && b.x < innerWidth * 0.72);
    const pool = open.length ? open : defaultNear;
    const roof = pool[Math.floor(Math.random() * (pool.length || 1))];
    const x = roof ? roof.x + roof.w * (0.35 + Math.random() * 0.3) : innerWidth * 0.5;
    const y = defaultGround - (roof ? roof.h : 140);
    defaultShells.push({
      kind, x, y,
      vx: (Math.random() - 0.5) * (kind === "huge" ? 16 : 28),
      vy: kind === "huge" ? -300 : kind === "small" ? -250 : -210,
      target: innerHeight * (kind === "dud" ? 0.42 : kind === "small" ? 0.32 : 0.24),
      trail: [],
      age: 0,
    });
  }

  function addDefaultSpark(x, y, vx, vy, color, life, size, gravity, drag) {
    defaultSparks.push({ x, y, vx, vy, color, life, age: 0, size, gravity, drag, px: x, py: y });
    const sparkCap = Math.round(1600 * particleScale());
    if (defaultSparks.length > sparkCap) defaultSparks.splice(0, defaultSparks.length - sparkCap);
  }

  function defaultBurst(x, y, count, color, speed, life, size, gravity, spread) {
    count = scaledCount(count);
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * spread;
      const mag = speed * fxScale * (0.45 + Math.random() * 0.7);
      addDefaultSpark(x, y, Math.cos(ang) * mag, Math.sin(ang) * mag, color, life * (0.75 + Math.random() * 0.4), size, gravity, 0.985);
    }
  }

  function defaultWillow(x, y, count, color) {
    count = scaledCount(count);
    for (let i = 0; i < count; i += 1) {
      const ang = -Math.PI * 0.15 + Math.random() * Math.PI * 1.3;
      const mag = (40 + Math.random() * 90) * fxScale;
      addDefaultSpark(x, y, Math.cos(ang) * mag * (Math.random() > 0.5 ? 1 : -1), Math.sin(ang) * mag * 0.35, color, 1.8 + Math.random() * 0.6, 1.5, 55, 0.992);
    }
  }

  function explodeDefault(shell) {
    const { x, y, kind } = shell;
    defaultFlashes.push({ x, y, age: 0, life: kind === "huge" ? 0.28 : 0.16, r: kind === "huge" ? 46 : kind === "small" ? 22 : 10 });
    if (kind === "dud") {
      defaultBurst(x, y, 18, "#f0d7a2", 46, 1.05, 2.6, 46, 0.9);
      defaultBurst(x, y, 10, "#fff4d8", 22, 0.7, 2.0, 36, 1.1);
      defaultRings.push({ x, y, r: 5, life: 0.45, age: 0, color: "rgba(240,215,162,0.9)", grow: 60 });
      return;
    }
    if (kind === "small") {
      defaultBurst(x, y, 56, "#7ee0ff", 88, 1.45, 3.2, 28, 0.35);
      defaultBurst(x, y, 24, "#eaf9ff", 48, 1.15, 2.4, 22, 0.5);
      defaultRings.push({ x, y, r: 6, life: 0.65, age: 0, color: "rgba(126,224,255,0.95)", grow: 95 });
      return;
    }
    defaultBurst(x, y, 120, "#f0c36a", 155, 2.2, 3.8, 22, 0.22);
    defaultBurst(x, y, 64, "#fff6dc", 100, 1.9, 2.9, 18, 0.3);
    defaultBurst(x, y, 48, "#7ee0ff", 125, 1.8, 3.1, 20, 0.28);
    defaultWillow(x, y, 48, "#f6d48a");
    defaultRings.push({ x, y, r: 10, life: 1.05, age: 0, color: "rgba(240,195,106,0.95)", grow: 120 });
    defaultRings.push({ x, y, r: 5, life: 1.3, age: 0, color: "rgba(255,246,220,0.6)", grow: 70 });
    window.setTimeout(() => {
      defaultBurst(x - 52, y + 16, 30, "#f0c36a", 78, 1.05, 1.7, 28, 0.4);
      defaultBurst(x + 58, y - 10, 30, "#fff6dc", 78, 1.05, 1.7, 28, 0.4);
      defaultFlashes.push({ x: x - 52, y: y + 16, age: 0, life: 0.18, r: 22 });
      defaultFlashes.push({ x: x + 58, y: y - 10, age: 0, life: 0.18, r: 22 });
    }, 170);
  }

  function lightDefaultWindows(kind, amount) {
    const pool = [...defaultNear, ...defaultMid];
    if (amount <= 0 || !pool.length) return;
    const tone = kind === "proposal" ? 3 : kind === "cert" ? 2 : 1;
    const picks = Math.min(kind === "proposal" ? 12 : 24, Math.max(4, Math.ceil(amount / (kind === "proposal" ? 1 : 6))));
    for (let n = 0; n < picks; n += 1) {
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const b = pool[Math.floor(Math.random() * pool.length)];
        const idx = Math.floor(Math.random() * b.heat.length);
        if (b.hidden && b.hidden[idx]) continue;
        lightHeldWindow(b, idx, tone);
        break;
      }
    }
  }

  function defaultWindowColor(tone, heat, base) {
    if (heat <= 0.02) return `rgba(${look().defaultIdle}, ${Math.max(0.08, base * 0.28)})`;
    const glow = heat * heat;
    if (tone === 3) return `rgba(242, 198, 112, ${Math.min(0.95, 0.45 + glow * 0.5)})`;
    if (tone === 2) return `rgba(150, 230, 255, ${Math.min(0.96, 0.5 + glow * 0.46)})`;
    return `rgba(126, 188, 230, ${Math.min(0.88, 0.4 + glow * 0.45)})`;
  }

  function drawDefaultTower(c, b, h, fill, edge) {
    const top = h - b.h;
    const face = c.createLinearGradient(b.x, top, b.x + b.w, top);
    face.addColorStop(0, fill);
    face.addColorStop(0.5, fill);
    face.addColorStop(1, look().defaultShade);
    c.fillStyle = face;
    c.fillRect(b.x, top, b.w, b.h);
    if (b.crown === 1) {
      c.fillRect(b.x + b.w * 0.18, top - 10 * defaultScale, b.w * 0.64, 10 * defaultScale);
    } else if (b.crown === 2) {
      c.beginPath();
      c.moveTo(b.x + b.w * 0.22, top);
      c.lineTo(b.x + b.w * 0.5, top - 14 * defaultScale);
      c.lineTo(b.x + b.w * 0.78, top);
      c.closePath();
      c.fill();
    }
    const glass = c.createLinearGradient(0, top, 0, h);
    glass.addColorStop(0, look().defaultGlass[0]);
    glass.addColorStop(1, look().defaultGlass[1]);
    c.fillStyle = glass;
    c.fillRect(b.x, top, b.w, b.h);
    if (b.seed % 3 === 0) {
      const sx = b.x + b.w * (0.18 + (b.seed % 5) * 0.06);
      const sheen = c.createLinearGradient(0, top, 0, h);
      sheen.addColorStop(0, `rgba(${look().defaultSheen}, 0.1)`);
      sheen.addColorStop(0.6, `rgba(${look().defaultSheen}, 0.02)`);
      sheen.addColorStop(1, `rgba(${look().defaultSheen}, 0)`);
      c.fillStyle = sheen;
      c.fillRect(sx, top, Math.max(2, b.w * 0.12), b.h);
    }
    c.strokeStyle = edge;
    c.lineWidth = 1;
    c.strokeRect(b.x + 0.5, top + 0.5, b.w - 1, b.h);
    c.fillStyle = edge;
    c.fillRect(b.x, top, b.w, 1);
    return top;
  }

  function buildDefaultMoon() {
    const r = Math.round(20 * defaultScale * (layoutView() === "21:9" ? 1.15 : 1));
    defaultMoon = document.createElement("canvas");
    defaultMoon.width = r * 2 + 4;
    defaultMoon.height = r * 2 + 4;
    const m = defaultMoon.getContext("2d");
    const tone = look();
    const g = m.createRadialGradient(r - r * 0.3, r - r * 0.2, 0, r + 2, r + 2, r);
    g.addColorStop(0, tone.defaultMoon[0]);
    g.addColorStop(1, tone.defaultMoon[1]);
    m.fillStyle = g;
    m.beginPath();
    m.arc(r + 2, r + 2, r, 0, Math.PI * 2);
    m.fill();
    if (!tone.sun) {
      m.globalCompositeOperation = "destination-out";
      m.beginPath();
      m.arc(r + 2 + r * 0.55, r + 2 - r * 0.25, r * 0.95, 0, Math.PI * 2);
      m.fill();
    }

    const mr = defaultMoon.width / 2;
    const glowR = mr * 7;
    defaultMoonGlow = document.createElement("canvas");
    defaultMoonGlow.width = Math.ceil(glowR * 2);
    defaultMoonGlow.height = Math.ceil(glowR * 2);
    const glow = defaultMoonGlow.getContext("2d");
    const halo = glow.createRadialGradient(glowR, glowR, mr * 0.6, glowR, glowR, glowR);
    halo.addColorStop(0, look().defaultMoonGlow[0]);
    halo.addColorStop(0.4, look().defaultMoonGlow[1]);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    glow.fillStyle = halo;
    glow.fillRect(0, 0, defaultMoonGlow.width, defaultMoonGlow.height);
  }

  function buildDefaultHeartSprite() {
    const spot = defaultMoonSpot();
    const glowR = spot.r * 7;
    defaultHeartGlow = document.createElement("canvas");
    defaultHeartGlow.width = Math.ceil(glowR * 2);
    defaultHeartGlow.height = Math.ceil(glowR * 2);
    const glow = defaultHeartGlow.getContext("2d");
    const halo = glow.createRadialGradient(glowR, glowR, spot.r * 0.5, glowR, glowR, glowR);
    halo.addColorStop(0, "rgba(255, 130, 160, 0.22)");
    halo.addColorStop(0.4, "rgba(255, 80, 120, 0.06)");
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    glow.fillStyle = halo;
    glow.fillRect(0, 0, defaultHeartGlow.width, defaultHeartGlow.height);

    const size = Math.ceil(spot.r * 4);
    defaultHeartSprite = document.createElement("canvas");
    defaultHeartSprite.width = size;
    defaultHeartSprite.height = size;
    const heartCtx = defaultHeartSprite.getContext("2d");
    const scale = spot.r / 15;
    const disc = heartCtx.createRadialGradient(size / 2 - spot.r * 0.25, size / 2 - spot.r * 0.3, 0, size / 2, size / 2, spot.r * 1.2);
    disc.addColorStop(0, "#ffe0e8");
    disc.addColorStop(1, "#ff4d6d");
    heartCtx.fillStyle = disc;
    traceHeart(heartCtx, size / 2, size / 2 + spot.r * 0.08, scale);
    heartCtx.fill();
    heartCtx.fillStyle = "rgba(170, 30, 70, 0.24)";
    heartCtx.beginPath();
    heartCtx.ellipse(size / 2 + spot.r * 0.28, size / 2 - spot.r * 0.05, spot.r * 0.34, spot.r * 0.55, 0.3, 0, Math.PI * 2);
    heartCtx.fill();
  }

  function drawDefaultWater(t) {
    const w = innerWidth;
    const h = innerHeight;
    const g0 = defaultGround;
    const depth = h - g0;
    if (!defaultWaterFill) {
      defaultWaterFill = ctx.createLinearGradient(0, g0, 0, h);
      defaultWaterFill.addColorStop(0, look().defaultWater[0]);
      defaultWaterFill.addColorStop(1, look().defaultWater[1]);
    }
    ctx.fillStyle = defaultWaterFill;
    ctx.fillRect(0, g0, w, depth);

    const scale = canvas.width / w;
    const squash = 1.6;
    if (reflectionLevel !== "off") {
      const band = Math.ceil((depth + 3) * squash);
      if (!defaultReflBuf || defaultReflBuf.width !== canvas.width || defaultReflBuf.height !== Math.ceil(band * scale)) {
        defaultReflBuf = document.createElement("canvas");
        defaultReflBuf.width = canvas.width;
        defaultReflBuf.height = Math.ceil(band * scale);
      }
      const rb = defaultReflBuf.getContext("2d");
      rb.setTransform(1, 0, 0, 1, 0, 0);
      rb.clearRect(0, 0, defaultReflBuf.width, defaultReflBuf.height);
      rb.imageSmoothingEnabled = false;
      rb.drawImage(defaultCache, 0, (g0 - band) * scale, canvas.width, band * scale, 0, 0, canvas.width, band * scale);
      const waterH = Math.ceil(depth * scale);
      if (!defaultWaterBuf || defaultWaterBuf.width !== canvas.width || defaultWaterBuf.height !== waterH) {
        defaultWaterBuf = document.createElement("canvas");
        defaultWaterBuf.width = canvas.width;
        defaultWaterBuf.height = waterH;
      }
      const wb = defaultWaterBuf.getContext("2d");
      wb.setTransform(1, 0, 0, 1, 0, 0);
      wb.imageSmoothingEnabled = false;
      wb.clearRect(0, 0, defaultWaterBuf.width, defaultWaterBuf.height);
      wb.save();
      wb.translate(0, depth * scale);
      wb.scale(1, -scale / squash);
      wb.drawImage(defaultReflBuf, 0, 0);
      wb.restore();
      ctx.globalAlpha = 0.8;
      const step = reflectionLevel === "soft" ? 6 : 3;
      const smoothing = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      for (let k = 0; k < depth; k += step) {
        const d = k / depth;
        const wobble = reflectionLevel === "soft" ? 0 : Math.sin(k * 0.12 + t * 1.4) * (0.8 + d * 3) + Math.sin(k * 0.05 - t * 0.8) * d * 2;
        ctx.drawImage(defaultWaterBuf, 0, k * scale, canvas.width, Math.min(step, depth - k) * scale, wobble, g0 + k, w, Math.min(step, depth - k));
      }
      ctx.imageSmoothingEnabled = smoothing;
      ctx.globalAlpha = 1;
    }
    if (!defaultWaterFade) {
      defaultWaterFade = ctx.createLinearGradient(0, g0, 0, h);
      defaultWaterFade.addColorStop(0, look().defaultWaterFade[0]);
      defaultWaterFade.addColorStop(1, look().defaultWaterFade[1]);
    }
    ctx.fillStyle = defaultWaterFade;
    ctx.fillRect(0, g0, w, depth);

    ctx.globalCompositeOperation = "lighter";
    const winW = 3.1 * defaultScale;
    const winH = 4.6 * defaultScale;
    if (reflectionLevel === "full") for (const layer of defaultLayers().slice(1)) {
      for (const b of layer.list) {
        const top = layer.base - b.h;
        for (let row = 0; row < b.rows; row += 1) {
          for (let col = 0; col < b.cols; col += 1) {
            const idx = row * b.cols + col;
            const heat = b.heat[idx];
            if (heat <= 0.02 || (b.hidden && b.hidden[idx])) continue;
            const gx = b.x + 7 * defaultScale + col * b.gapX;
            const gy = top + 12 * defaultScale + row * b.gapY;
            const ry = g0 + (g0 - gy) / 1.6;
            if (ry < g0 || ry > h) continue;
            ctx.globalAlpha = Math.min(1, heat) * 0.4;
            ctx.fillStyle = defaultWindowColor(b.tone[idx], heat, layer.windows);
            ctx.fillRect(gx + Math.sin(ry * 0.12 + t * 1.4) * 2, ry, winW, Math.max(1.4, winH * 0.35));
          }
        }
      }
    }
    ctx.globalAlpha = 1;
    for (let n = 0; n < 30; n += 1) {
      const f = (n * 0.618) % 1;
      const y = g0 + 4 + f * (depth - 4);
      const x = ((n * 233 + t * (10 + (n % 4) * 4)) % (w + 240)) - 120;
      ctx.fillStyle = `rgba(${look().defaultSparkle}, ${0.03 + 0.03 * Math.sin(t + n)})`;
      ctx.fillRect(x, y, 30 + f * 120, 1);
    }
    const mx = defaultMoonSpot().x;
    if (reflectionLevel !== "off") for (let n = 0; n < 26; n += 1) {
      const f = n / 26;
      const y = g0 + 3 + f * (depth - 3);
      const flick = 0.5 + 0.5 * Math.sin(t * 2.1 + n * 1.7);
      const lw = (6 + f * 34) * (0.4 + flick * 0.8);
      ctx.fillStyle = `rgba(${look().defaultPath}, ${(0.08 + flick * 0.2) * (1 - f * 0.45)})`;
      ctx.fillRect(mx - lw / 2 + Math.sin(y * 0.12 + t * 1.4) * 2, y, lw, 1.2);
    }
    if (reflectionLevel === "full") for (const p of defaultSparks) {
      const ry = g0 + (g0 - p.y) * 0.22;
      if (ry < g0 || ry > h) continue;
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life) * 0.35;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x + Math.sin(ry * 0.12 + t * 1.4) * 2, ry, 2, 3);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = look().defaultShore;
    ctx.fillRect(0, g0, w, 1);
  }

  function defaultLayers() {
    const g0 = defaultGround;
    const s = defaultScale;
    const tone = look();
    return [
      { list: defaultFar, base: g0 - 30 * s, fill: tone.defaultFar.fill, edge: tone.defaultFar.edge, windows: tone.defaultFar.windows },
      { list: defaultMid, base: g0 - 12 * s, fill: tone.defaultMid.fill, edge: tone.defaultMid.edge, windows: tone.defaultMid.windows },
      { list: defaultNear, base: g0, fill: tone.defaultNear.fill, edge: tone.defaultNear.edge, windows: tone.defaultNear.windows },
    ];
  }

  function drawDefaultLayerStatic(c, layer) {
    const winW = 3.1 * defaultScale;
    const winH = 4.6 * defaultScale;
    for (const b of layer.list) {
      const top = drawDefaultTower(c, b, layer.base, layer.fill, layer.edge);
      if (b.antenna) {
        const tipX = b.x + b.w * 0.5;
        const tipY = top - (b.crown === 1 ? 28 : 24) * defaultScale;
        c.strokeStyle = "rgba(180, 210, 225, 0.7)";
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(tipX, top - (b.crown === 1 ? 10 * defaultScale : 0));
        c.lineTo(tipX, tipY + 3 * defaultScale);
        c.stroke();
      }
      c.fillStyle = `rgba(${look().defaultIdle}, ${Math.max(0.08, layer.windows * 0.28)})`;
      for (let row = 0; row < b.rows; row += 1) {
        for (let col = 0; col < b.cols; col += 1) {
          c.fillRect(b.x + 7 * defaultScale + col * b.gapX, top + 12 * defaultScale + row * b.gapY, winW, winH);
        }
      }
    }
  }

  function markDefaultHidden(layer, front) {
    const winW = 3.1 * defaultScale;
    const winH = 4.6 * defaultScale;
    for (const b of layer.list) {
      b.hidden = new Uint8Array(b.cols * b.rows);
      const top = layer.base - b.h;
      for (let row = 0; row < b.rows; row += 1) {
        for (let col = 0; col < b.cols; col += 1) {
          const wx = b.x + 7 * defaultScale + col * b.gapX;
          const wy = top + 12 * defaultScale + row * b.gapY;
          for (const n of front.list) {
            const nTop = front.base - n.h - (n.crown === 1 ? 10 * defaultScale : 0);
            if (wx < n.x + n.w && wx + winW > n.x && wy + winH > nTop) {
              b.hidden[row * b.cols + col] = 1;
              break;
            }
          }
        }
      }
    }
  }

  function makeDefaultLayerCanvas(alpha) {
    const layer = document.createElement("canvas");
    layer.width = canvas.width;
    layer.height = canvas.height;
    const c = layer.getContext("2d", { alpha });
    c.setTransform(canvas.width / innerWidth, 0, 0, canvas.height / innerHeight, 0, 0);
    return [layer, c];
  }

  function buildDefaultCache() {
    const w = innerWidth;
    const h = innerHeight;
    const g0 = defaultGround;
    const tone = look();
    let c;
    [defaultSky, c] = makeDefaultLayerCanvas(false);

    const sky = c.createLinearGradient(0, 0, 0, g0);
    sky.addColorStop(0, tone.defaultSky[0]);
    sky.addColorStop(0.45, tone.defaultSky[1]);
    sky.addColorStop(0.78, tone.defaultSky[2]);
    sky.addColorStop(1, tone.defaultSky[3]);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, g0);
    const haze = c.createRadialGradient(w * 0.55, g0, 20, w * 0.55, g0, w * 0.6);
    haze.addColorStop(0, tone.defaultHaze[0]);
    haze.addColorStop(0.45, tone.defaultHaze[1]);
    haze.addColorStop(1, tone.defaultHaze[2]);
    c.fillStyle = haze;
    c.fillRect(0, 0, w, g0);

    const layers = defaultLayers();
    defaultTwinkleLimit = Math.min(...layers[0].list.map((b) => layers[0].base - b.h)) - 24 * defaultScale;
    defaultStars.forEach((star, i) => {
      if (i >= Math.round(defaultStars.length * tone.stars)) return;
      if (i % 3 === 0 && star.y * h < defaultTwinkleLimit) return;
      c.fillStyle = `rgba(${tone.defaultStar}, ${star.a})`;
      c.fillRect(star.x * w, star.y * h, star.r, star.r);
    });

    [defaultCity, c] = makeDefaultLayerCanvas(true);
    drawDefaultLayerStatic(c, layers[0]);
    const farHaze = c.createLinearGradient(0, g0 * 0.6, 0, g0);
    farHaze.addColorStop(0, `rgba(${tone.defaultFarHaze}, 0)`);
    farHaze.addColorStop(1, `rgba(${tone.defaultFarHaze}, 0.5)`);
    c.fillStyle = farHaze;
    c.fillRect(0, g0 * 0.6, w, g0 * 0.4);
    drawDefaultLayerStatic(c, layers[1]);
    const midHaze = c.createLinearGradient(0, g0 * 0.7, 0, g0);
    midHaze.addColorStop(0, `rgba(${tone.defaultMidHaze}, 0)`);
    midHaze.addColorStop(1, `rgba(${tone.defaultMidHaze}, 0.3)`);
    c.fillStyle = midHaze;
    c.fillRect(0, g0 * 0.7, w, g0 * 0.3);
    drawDefaultLayerStatic(c, layers[2]);
    markDefaultHidden(layers[1], layers[2]);

    [defaultCache, c] = makeDefaultLayerCanvas(false);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(defaultSky, 0, 0);
    c.drawImage(defaultCity, 0, 0);
  }

  function drawDefaultLights(layer, c = ctx) {
    const winW = 3.1 * defaultScale;
    const winH = 4.6 * defaultScale;
    for (const b of layer.list) {
      const top = layer.base - b.h;
      if (b.antenna) {
        const tipX = b.x + b.w * 0.5;
        const tipY = top - (b.crown === 1 ? 28 : 24) * defaultScale;
        c.fillStyle = beacon > 0.04 ? `rgba(255, 72, 84, ${0.18 + beacon * 0.28})` : "rgba(255, 78, 90, 0.22)";
        c.beginPath();
        c.arc(tipX, tipY, beacon > 0.04 ? 6 + beacon * 5 : 5.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = beacon > 0.04 ? `rgba(255, 72, 84, ${0.55 + beacon * 0.45})` : "rgba(255, 78, 90, 0.9)";
        c.beginPath();
        c.arc(tipX, tipY, beacon > 0.04 ? 2.2 + beacon * 1.3 : 2.6, 0, Math.PI * 2);
        c.fill();
      }
      for (let row = 0; row < b.rows; row += 1) {
        for (let col = 0; col < b.cols; col += 1) {
          const idx = row * b.cols + col;
          const heat = b.heat[idx];
          if (heat <= 0.02 || (b.hidden && b.hidden[idx])) continue;
          const gx = b.x + 7 * defaultScale + col * b.gapX;
          const gy = top + 12 * defaultScale + row * b.gapY;
          c.fillStyle = defaultWindowColor(b.tone[idx], heat, layer.windows);
          c.fillRect(gx, gy, winW, winH);
        }
      }
    }
  }

  function drawDefaultScene(now, dt) {
    const w = innerWidth;
    const h = innerHeight;
    const t = now / 1000;
    if (!defaultCache) buildDefaultCache();
    blitCanvas(defaultSky);
    defaultStars.forEach((star, i) => {
      if (i >= Math.round(defaultStars.length * look().stars)) return;
      if (i % 3 !== 0 || star.y * h >= defaultTwinkleLimit) return;
      const twinkle = 0.55 + 0.45 * Math.sin(t * (0.7 + (i % 5) * 0.25) + i);
      ctx.fillStyle = `rgba(${look().defaultStar}, ${star.a * twinkle})`;
      ctx.fillRect(star.x * w, star.y * h, star.r, star.r);
    });
    drawMoonLayer();
    blitCanvas(defaultCity);
    const layers = defaultLayers();
    drawDefaultLights(layers[1]);
    drawDefaultLights(layers[2]);
    drawDefaultWater(t);

    ctx.globalCompositeOperation = "lighter";
    for (let i = defaultShells.length - 1; i >= 0; i -= 1) {
      const shell = defaultShells[i];
      shell.age += dt;
      shell.trail.push({ x: shell.x, y: shell.y });
      if (shell.trail.length > 28) shell.trail.shift();
      shell.x += shell.vx * dt;
      shell.y += shell.vy * dt;
      shell.vy += 55 * dt;
      const trailColor = shell.kind === "huge" ? "rgba(240,195,106,0.95)" : shell.kind === "small" ? "rgba(126,224,255,0.95)" : "rgba(240,215,162,0.95)";
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = shell.kind === "huge" ? 5.2 : shell.kind === "small" ? 4.2 : 3.6;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      shell.trail.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = shell.kind === "huge" ? 2.6 : shell.kind === "small" ? 2.1 : 1.8;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(shell.x, shell.y, shell.kind === "huge" ? 2.6 : 2.0, 0, Math.PI * 2);
      ctx.fill();
      const stalled = shell.kind === "dud" && shell.vy > -18;
      if (shell.y <= shell.target || stalled || shell.age > 2.4) {
        explodeDefault(shell);
        defaultShells.splice(i, 1);
      }
    }

    for (let i = defaultFlashes.length - 1; i >= 0; i -= 1) {
      const flash = defaultFlashes[i];
      flash.age += dt;
      const t = flash.age / flash.life;
      if (t >= 1) {
        defaultFlashes.splice(i, 1);
        continue;
      }
      const g = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, flash.r * (1 + t));
      g.addColorStop(0, `rgba(255,255,255,${0.55 * (1 - t)})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(flash.x, flash.y, flash.r * (1 + t), 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = defaultRings.length - 1; i >= 0; i -= 1) {
      const ring = defaultRings[i];
      ring.age += dt;
      ring.r += ring.grow * dt;
      const alpha = Math.max(0, 1 - ring.age / ring.life);
      if (alpha <= 0) {
        defaultRings.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (let i = defaultSparks.length - 1; i >= 0; i -= 1) {
      const p = defaultSparks[i];
      p.age += dt;
      p.px = p.x;
      p.py = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      const alpha = Math.max(0, 1 - p.age / p.life);
      if (alpha <= 0) {
        defaultSparks.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = p.color;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha * 0.28;
      ctx.lineWidth = Math.max(3.2, p.size * 1.4);
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.6, p.size * 0.7);
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = "source-over";
  }

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    hidden = document.hidden;
  });
  resize();
  scheduleFrame();

  fetch("/api/status").then((r) => r.json()).then((data) => {
    applyStatus(data.status);
  }).catch(() => {
    banner.hidden = false;
    banner.textContent = "The skyline is not answering.";
  });

  const stream = new EventSource("/api/stream");
  stream.onmessage = (msg) => {
    try { onEvent(JSON.parse(msg.data)); } catch (err) { /* ignore bad frames */ }
  };

  pollSettings();
  window.setInterval(pollSettings, 2000);
})();
