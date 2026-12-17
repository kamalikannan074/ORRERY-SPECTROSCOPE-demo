(() => {
  "use strict";

  const LOGICAL_W = 1000;
  const LOGICAL_H = 600;
  const MIRROR_HALF_LEN = 28;
  const PRISM_RADIUS = 24;
  const FILTER_RADIUS = 20;
  const RECEIVER_RADIUS = 25;
  const EMITTER_RADIUS = 24;
  const MAX_BOUNCES = 16;
  const MAX_RAYS = 48;

  const COLOR_MAP = {
    white: { hex: "#f8fafc", glow: "rgba(248, 250, 252, 0.55)", label: "White" },
    red:   { hex: "#f43f5e", glow: "rgba(244, 63, 94, 0.65)",  label: "Red" },
    green: { hex: "#22c55e", glow: "rgba(34, 197, 94, 0.65)",  label: "Green" },
    blue:  { hex: "#38bdf8", glow: "rgba(56, 189, 248, 0.65)", label: "Blue" }
  };

  const LEVELS = window.ORRERY_LEVELS || [];

  // DOM References
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const canvasContainer = document.getElementById("canvas-container");

  const hudLevel = document.getElementById("hud-level");
  const hudLocks = document.getElementById("hud-locks");
  const hudMoves = document.getElementById("hud-moves");
  const levelNameEl = document.getElementById("level-name");
  const levelSubtitleEl = document.getElementById("level-subtitle");
  const sensorChipsEl = document.getElementById("sensor-chips");

  const orbitControlsEl = document.getElementById("orbit-controls");
  const orbitPhaseEl = document.getElementById("orbit-phase");
  const btnOrbitCcw = document.getElementById("btn-orbit-ccw");
  const btnOrbitCw = document.getElementById("btn-orbit-cw");

  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const btnReset = document.getElementById("btn-reset");
  const btnLevels = document.getElementById("btn-levels");
  const btnHelp = document.getElementById("btn-help");

  const victoryModal = document.getElementById("victory-modal");
  const victoryMovesEl = document.getElementById("victory-moves");
  const victoryParEl = document.getElementById("victory-par");
  const btnReplay = document.getElementById("btn-replay");
  const btnNextSector = document.getElementById("btn-next-sector");

  const levelsModal = document.getElementById("levels-modal");
  const levelsGrid = document.getElementById("levels-grid");
  const btnCloseLevels = document.getElementById("btn-close-levels");

  const helpModal = document.getElementById("help-modal");
  const btnCloseHelp = document.getElementById("btn-close-help");
  const btnStartPlaying = document.getElementById("btn-start-playing");

  // State
  let currentLevelIdx = 0;
  let state = null;
  let solvedLevels = new Set();
  let hoveredNode = null;
  let viewTransform = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  let animTime = 0;
  let lastFrameTime = performance.now();

  // Deterministic starfield
  const stars = Array.from({ length: 110 }, (_, i) => {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 43758.5453;
    const s3 = Math.sin(i * 45.164) * 43758.5453;
    return {
      x: (s1 - Math.floor(s1)) * LOGICAL_W,
      y: (s2 - Math.floor(s2)) * LOGICAL_H,
      r: 0.6 + (s3 - Math.floor(s3)) * 1.4,
      phase: (s1 - Math.floor(s1)) * Math.PI * 2
    };
  });

  function loadProgress() {
    try {
      const saved = localStorage.getItem("g1287_solved");
      if (saved) {
        const arr = JSON.parse(saved);
        if (Array.isArray(arr)) solvedLevels = new Set(arr);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem("g1287_solved", JSON.stringify([...solvedLevels]));
    } catch {
      // Ignore storage errors
    }
  }

  function degToRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function normalizeDeg(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function shortestAngleStep(current, target) {
    let diff = ((target - current + 540) % 360) - 180;
    return current + diff * 0.28;
  }

  function loadLevel(index) {
    if (!LEVELS.length) return;
    currentLevelIdx = Math.max(0, Math.min(index, LEVELS.length - 1));
    const lvl = LEVELS[currentLevelIdx];

    state = {
      level: lvl,
      moves: 0,
      won: false,
      orbitPhase: lvl.orbitRing ? lvl.orbitRing.initialPhase : 0,
      displayOrbitPhase: lvl.orbitRing ? lvl.orbitRing.initialPhase : 0,
      mirrors: lvl.mirrors.map((m, i) => ({
        ...m,
        id: `mirror-${i}`,
        displayAngle: m.angle
      })),
      prisms: lvl.prisms.map((p, i) => ({
        ...p,
        id: `prism-${i}`,
        displayAngle: p.angle
      })),
      filters: lvl.filters.map((f, i) => ({
        ...f,
        id: `filter-${i}`
      })),
      blockers: lvl.blockers.map((b, i) => ({
        ...b,
        id: `blocker-${i}`
      })),
      receivers: lvl.receivers.map((r, i) => ({
        ...r,
        id: `receiver-${i}`,
        locked: false
      })),
      beams: [],
      sparks: []
    };

    hideModal(victoryModal);
    recomputeBeams();
    updateUI();
  }

  function getOrbitMoons() {
    const ring = state.level.orbitRing;
    if (!ring) return [];
    const center = state.level.orreryCenter;
    return ring.moons.map((m, i) => {
      const theta = degToRad(state.orbitPhase + m.relAngle);
      return {
        id: `orbit-moon-${i}`,
        x: center.x + Math.cos(theta) * ring.radius,
        y: center.y + Math.sin(theta) * ring.radius,
        radius: m.radius,
        label: m.label
      };
    });
  }

  function getDisplayOrbitMoons() {
    const ring = state.level.orbitRing;
    if (!ring) return [];
    const center = state.level.orreryCenter;
    return ring.moons.map((m, i) => {
      const theta = degToRad(state.displayOrbitPhase + m.relAngle);
      return {
        id: `orbit-moon-${i}`,
        x: center.x + Math.cos(theta) * ring.radius,
        y: center.y + Math.sin(theta) * ring.radius,
        radius: m.radius,
        label: m.label
      };
    });
  }

  // Ray-Segment Intersection (for Mirrors)
  function intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) return null;

    const qpx = x1 - ox;
    const qpy = y1 - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;

    if (t > 0.5 && u >= 0 && u <= 1) {
      return { t, x: ox + dx * t, y: oy + dy * t };
    }
    return null;
  }

  // Ray-Circle Intersection
  function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;

    const sqrtDisc = Math.sqrt(disc);
    const t1 = (-b - sqrtDisc) / 2;
    const t2 = (-b + sqrtDisc) / 2;

    if (t1 > 0.5) return { t: t1, x: ox + dx * t1, y: oy + dy * t1 };
    if (t2 > 0.5) return { t: t2, x: ox + dx * t2, y: oy + dy * t2 };
    return null;
  }

  function recomputeBeams() {
    state.beams = [];
    state.sparks = [];
    for (const r of state.receivers) r.locked = false;

    const orbitMoons = getOrbitMoons();
    const queue = [];

    for (const em of state.level.emitters) {
      const rad = degToRad(em.angle);
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      queue.push({
        ox: em.x + dx * (EMITTER_RADIUS + 2),
        oy: em.y + dy * (EMITTER_RADIUS + 2),
        dx,
        dy,
        color: em.color,
        bounces: 0,
        ignoreId: null
      });
    }

    let rayCount = 0;
    while (queue.length > 0 && rayCount < MAX_RAYS) {
      const ray = queue.shift();
      rayCount++;

      let bestHit = null;

      // Check mirrors
      for (const m of state.mirrors) {
        if (ray.ignoreId === m.id) continue;
        const rad = degToRad(m.angle);
        const tx = Math.cos(rad) * MIRROR_HALF_LEN;
        const ty = Math.sin(rad) * MIRROR_HALF_LEN;
        const hit = intersectRaySegment(
          ray.ox, ray.oy, ray.dx, ray.dy,
          m.x - tx, m.y - ty, m.x + tx, m.y + ty
        );
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { ...hit, type: "mirror", obj: m };
        }
      }

      // Check prisms
      for (const p of state.prisms) {
        if (ray.ignoreId === p.id) continue;
        const hit = intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, p.x, p.y, PRISM_RADIUS);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { ...hit, type: "prism", obj: p };
        }
      }

      // Check filters
      for (const f of state.filters) {
        if (ray.ignoreId === f.id) continue;
        const hit = intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, f.x, f.y, FILTER_RADIUS);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { ...hit, type: "filter", obj: f };
        }
      }

      // Check static blockers & orbiting moons
      for (const b of [...state.blockers, ...orbitMoons]) {
        const hit = intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, b.x, b.y, b.radius);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { ...hit, type: "blocker", obj: b };
        }
      }

      // Check receivers
      for (const rec of state.receivers) {
        const hit = intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, rec.x, rec.y, RECEIVER_RADIUS);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { ...hit, type: "receiver", obj: rec };
        }
      }

      if (!bestHit) {
        // Ray exits board
        const farT = 1400;
        state.beams.push({
          x1: ray.ox,
          y1: ray.oy,
          x2: ray.ox + ray.dx * farT,
          y2: ray.oy + ray.dy * farT,
          color: ray.color
        });
        continue;
      }

      state.beams.push({
        x1: ray.ox,
        y1: ray.oy,
        x2: bestHit.x,
        y2: bestHit.y,
        color: ray.color
      });

      state.sparks.push({ x: bestHit.x, y: bestHit.y, color: ray.color });

      if (ray.bounces >= MAX_BOUNCES) continue;

      if (bestHit.type === "mirror") {
        const m = bestHit.obj;
        const rad = degToRad(m.angle);
        const nx = -Math.sin(rad);
        const ny = Math.cos(rad);
        const dot = ray.dx * nx + ray.dy * ny;
        const rx = ray.dx - 2 * dot * nx;
        const ry = ray.dy - 2 * dot * ny;
        queue.push({
          ox: bestHit.x + rx * 0.6,
          oy: bestHit.y + ry * 0.6,
          dx: rx,
          dy: ry,
          color: ray.color,
          bounces: ray.bounces + 1,
          ignoreId: m.id
        });
      } else if (bestHit.type === "prism") {
        const p = bestHit.obj;
        const dispersions = [
          { color: "red", offset: -45 },
          { color: "green", offset: 0 },
          { color: "blue", offset: 45 }
        ];
        for (const d of dispersions) {
          if (ray.color === "white" || ray.color === d.color) {
            const outRad = degToRad(p.angle + d.offset);
            const rx = Math.cos(outRad);
            const ry = Math.sin(outRad);
            queue.push({
              ox: p.x + rx * (PRISM_RADIUS + 1),
              oy: p.y + ry * (PRISM_RADIUS + 1),
              dx: rx,
              dy: ry,
              color: d.color,
              bounces: ray.bounces + 1,
              ignoreId: p.id
            });
          }
        }
      } else if (bestHit.type === "filter") {
        const f = bestHit.obj;
        if (ray.color === "white" || ray.color === f.color) {
          queue.push({
            ox: f.x + ray.dx * (FILTER_RADIUS + 1),
            oy: f.y + ray.dy * (FILTER_RADIUS + 1),
            dx: ray.dx,
            dy: ray.dy,
            color: f.color,
            bounces: ray.bounces + 1,
            ignoreId: f.id
          });
        }
      } else if (bestHit.type === "receiver") {
        const rec = bestHit.obj;
        if (ray.color === rec.color) {
          rec.locked = true;
        }
      }
    }

    checkVictory();
  }

  function checkVictory() {
    const allLocked = state.receivers.length > 0 && state.receivers.every((r) => r.locked);
    if (allLocked && !state.won) {
      state.won = true;
      solvedLevels.add(state.level.id);
      saveProgress();
      setTimeout(() => {
        if (state && state.won) showVictoryModal();
      }, 320);
    }
  }

  function showVictoryModal() {
    victoryMovesEl.textContent = String(state.moves);
    victoryParEl.textContent = String(state.level.par);
    const isLast = currentLevelIdx >= LEVELS.length - 1;
    btnNextSector.textContent = isLast ? "Sector 01 ↺" : "Next Sector →";
    victoryModal.classList.remove("hidden");
  }

  function hideModal(el) {
    el.classList.add("hidden");
  }

  function updateUI() {
    const lvl = state.level;
    hudLevel.textContent = `${String(currentLevelIdx + 1).padStart(2, "0")} / ${String(LEVELS.length).padStart(2, "0")}`;
    const lockedCount = state.receivers.filter((r) => r.locked).length;
    hudLocks.textContent = `${lockedCount} / ${state.receivers.length}`;
    hudMoves.textContent = String(state.moves);

    levelNameEl.textContent = lvl.name;
    levelSubtitleEl.textContent = lvl.subtitle;

    if (lvl.orbitRing) {
      orbitControlsEl.classList.remove("hidden");
      orbitPhaseEl.textContent = `Phase ${normalizeDeg(state.orbitPhase)}°`;
    } else {
      orbitControlsEl.classList.add("hidden");
    }

    btnPrev.disabled = currentLevelIdx === 0;
    btnNext.disabled = currentLevelIdx === LEVELS.length - 1;

    sensorChipsEl.innerHTML = "";
    for (const rec of state.receivers) {
      const chip = document.createElement("div");
      chip.className = `sensor-chip${rec.locked ? " locked" : ""}`;
      const dot = document.createElement("span");
      dot.className = "sensor-dot";
      const cInfo = COLOR_MAP[rec.color] || COLOR_MAP.white;
      dot.style.backgroundColor = cInfo.hex;
      dot.style.boxShadow = rec.locked ? `0 0 8px ${cInfo.hex}` : "none";
      const text = document.createElement("span");
      text.textContent = `${rec.label} ${rec.locked ? "✓" : ""}`;
      chip.appendChild(dot);
      chip.appendChild(text);
      sensorChipsEl.appendChild(chip);
    }
  }

  function renderLevelsGrid() {
    levelsGrid.innerHTML = "";
    LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement("button");
      btn.className = "level-card-btn";
      if (idx === currentLevelIdx) btn.classList.add("active");
      if (solvedLevels.has(lvl.id)) btn.classList.add("solved");

      const num = document.createElement("span");
      num.className = "level-card-num";
      num.textContent = `SECTOR ${String(idx + 1).padStart(2, "0")}`;

      const title = document.createElement("span");
      title.className = "level-card-title";
      title.textContent = lvl.name.replace(/^Sector \d+:\s*/, "");

      btn.appendChild(num);
      btn.appendChild(title);
      btn.addEventListener("click", () => {
        loadLevel(idx);
        hideModal(levelsModal);
      });
      levelsGrid.appendChild(btn);
    });
  }

  // Coordinate Conversion
  function resizeCanvas() {
    const rect = canvasContainer.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(240, Math.floor(rect.height));

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const scale = Math.min(width / LOGICAL_W, height / LOGICAL_H);
    const offsetX = (width - LOGICAL_W * scale) / 2;
    const offsetY = (height - LOGICAL_H * scale) / 2;

    viewTransform = { scale, offsetX, offsetY, dpr };
  }

  function clientToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - viewTransform.offsetX) / viewTransform.scale,
      y: (sy - viewTransform.offsetY) / viewTransform.scale
    };
  }

  function findInteractiveNode(lx, ly) {
    const hitRadius = 36;
    for (const m of state.mirrors) {
      if (!m.rotatable) continue;
      if (Math.hypot(lx - m.x, ly - m.y) <= hitRadius) return m;
    }
    for (const p of state.prisms) {
      if (!p.rotatable) continue;
      if (Math.hypot(lx - p.x, ly - p.y) <= hitRadius) return p;
    }
    return null;
  }

  function rotateNode(node, dir) {
    if (!node || state.won) return;
    node.angle = normalizeDeg(node.angle + dir * 45);
    state.moves += 1;
    recomputeBeams();
    updateUI();
  }

  function stepOrbit(dir) {
    if (!state.level.orbitRing || state.won) return;
    state.orbitPhase = normalizeDeg(state.orbitPhase + dir * state.level.orbitRing.stepDeg);
    state.moves += 1;
    recomputeBeams();
    updateUI();
  }

  // Rendering
  function drawScene(dt) {
    animTime += dt;

    // Smooth angle interpolation
    for (const m of state.mirrors) {
      m.displayAngle = shortestAngleStep(m.displayAngle, m.angle);
    }
    for (const p of state.prisms) {
      p.displayAngle = shortestAngleStep(p.displayAngle, p.angle);
    }
    if (state.level.orbitRing) {
      state.displayOrbitPhase = shortestAngleStep(state.displayOrbitPhase, state.orbitPhase);
    }

    const { scale, offsetX, offsetY, dpr } = viewTransform;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    drawBackground();
    drawOrreryRings();
    drawBeams();
    drawSparks();
    drawBlockers();
    drawFilters();
    drawReceivers();
    drawPrisms();
    drawMirrors();
    drawEmitters();

    ctx.restore();
  }

  function drawBackground() {
    const grad = ctx.createRadialGradient(500, 300, 40, 500, 300, 620);
    grad.addColorStop(0, "#0d162b");
    grad.addColorStop(1, "#050811");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle coordinate grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.045)";
    ctx.lineWidth = 1;
    for (let x = 100; x < LOGICAL_W; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_H);
      ctx.stroke();
    }
    for (let y = 100; y < LOGICAL_H; y += 100) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_W, y);
      ctx.stroke();
    }

    // Starfield
    for (const s of stars) {
      const alpha = 0.25 + 0.35 * Math.sin(animTime * 1.4 + s.phase);
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawOrreryRings() {
    const c = state.level.orreryCenter;
    ctx.save();
    for (const r of state.level.decorativeRings || []) {
      ctx.strokeStyle = "rgba(212, 168, 83, 0.14)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (state.level.orbitRing) {
      const ring = state.level.orbitRing;
      ctx.strokeStyle = "rgba(212, 168, 83, 0.45)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBeams() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const b of state.beams) {
      const cInfo = COLOR_MAP[b.color] || COLOR_MAP.white;

      // Outer glow
      ctx.strokeStyle = cInfo.glow;
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // Inner core
      ctx.strokeStyle = cInfo.hex;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSparks() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const sp of state.sparks) {
      const cInfo = COLOR_MAP[sp.color] || COLOR_MAP.white;
      const pulse = 5 + Math.sin(animTime * 6) * 1.5;
      const grad = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, pulse * 2);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.4, cInfo.hex);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, pulse * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEmitters() {
    for (const em of state.level.emitters) {
      const cInfo = COLOR_MAP[em.color] || COLOR_MAP.white;
      ctx.save();
      ctx.translate(em.x, em.y);
      ctx.rotate(degToRad(em.angle));

      // Star halo
      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, EMITTER_RADIUS + 14);
      halo.addColorStop(0, cInfo.hex);
      halo.addColorStop(0.5, cInfo.glow);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, EMITTER_RADIUS + 14, 0, Math.PI * 2);
      ctx.fill();

      // Brass housing
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#d4a853";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, EMITTER_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Aperture nozzle
      ctx.fillStyle = cInfo.hex;
      ctx.beginPath();
      ctx.moveTo(EMITTER_RADIUS - 4, -6);
      ctx.lineTo(EMITTER_RADIUS + 6, 0);
      ctx.lineTo(EMITTER_RADIUS - 4, 6);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawMirrors() {
    for (const m of state.mirrors) {
      const isHovered = hoveredNode && hoveredNode.id === m.id;
      ctx.save();
      ctx.translate(m.x, m.y);

      // Interactive mount ring
      ctx.strokeStyle = isHovered ? "#38bdf8" : "rgba(212, 168, 83, 0.35)";
      ctx.lineWidth = isHovered ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, MIRROR_HALF_LEN + 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(degToRad(m.displayAngle));

      // Mirror backing
      ctx.strokeStyle = "#d4a853";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-MIRROR_HALF_LEN, 0);
      ctx.lineTo(MIRROR_HALF_LEN, 0);
      ctx.stroke();

      // Reflective silvered edge
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-MIRROR_HALF_LEN + 2, 0);
      ctx.lineTo(MIRROR_HALF_LEN - 2, 0);
      ctx.stroke();

      // Center pivot
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#d4a853";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawPrisms() {
    for (const p of state.prisms) {
      const isHovered = hoveredNode && hoveredNode.id === p.id;
      ctx.save();
      ctx.translate(p.x, p.y);

      // Hover ring
      ctx.strokeStyle = isHovered ? "#38bdf8" : "rgba(56, 189, 248, 0.3)";
      ctx.lineWidth = isHovered ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, PRISM_RADIUS + 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(degToRad(p.displayAngle));

      // Optical crystal triangle pointing along +x
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(PRISM_RADIUS, 0);
      ctx.lineTo(-PRISM_RADIUS * 0.75, -PRISM_RADIUS * 0.85);
      ctx.lineTo(-PRISM_RADIUS * 0.75, PRISM_RADIUS * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dispersion indicator dots
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(10, -8, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(14, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(10, 8, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawFilters() {
    for (const f of state.filters) {
      const cInfo = COLOR_MAP[f.color] || COLOR_MAP.white;
      ctx.save();
      ctx.translate(f.x, f.y);

      ctx.fillStyle = cInfo.glow.replace(/0\.\d+/, "0.18");
      ctx.strokeStyle = cInfo.hex;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, FILTER_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, FILTER_RADIUS - 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawBlockers() {
    const moons = [...state.blockers, ...getDisplayOrbitMoons()];
    for (const b of moons) {
      ctx.save();
      ctx.translate(b.x, b.y);

      const grad = ctx.createRadialGradient(-b.radius * 0.3, -b.radius * 0.3, 4, 0, 0, b.radius);
      grad.addColorStop(0, "#334155");
      grad.addColorStop(1, "#090d16");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (b.label) {
        ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
        ctx.font = "600 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText(b.label, 0, b.radius + 14);
      }

      ctx.restore();
    }
  }

  function drawReceivers() {
    for (const rec of state.receivers) {
      const cInfo = COLOR_MAP[rec.color] || COLOR_MAP.white;
      ctx.save();
      ctx.translate(rec.x, rec.y);

      if (rec.locked) {
        const pulse = RECEIVER_RADIUS + 8 + Math.sin(animTime * 5) * 3;
        ctx.strokeStyle = cInfo.glow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = rec.locked ? cInfo.glow : "#0f172a";
      ctx.strokeStyle = cInfo.hex;
      ctx.lineWidth = rec.locked ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, RECEIVER_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner lens core
      ctx.fillStyle = cInfo.hex;
      ctx.beginPath();
      ctx.arc(0, 0, rec.locked ? 10 : 6, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = rec.locked ? "#f8fafc" : "#94a3b8";
      ctx.font = "600 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(rec.label, 0, RECEIVER_RADIUS + 16);

      ctx.restore();
    }
  }

  function loop(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    if (state) drawScene(dt);
    requestAnimationFrame(loop);
  }

  // Event Listeners
  canvas.addEventListener("pointermove", (e) => {
    if (!state) return;
    const pt = clientToLogical(e.clientX, e.clientY);
    hoveredNode = findInteractiveNode(pt.x, pt.y);
    canvas.style.cursor = hoveredNode ? "pointer" : "default";
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (!state) return;
    if (e.button === 2) return; // handled by contextmenu
    const pt = clientToLogical(e.clientX, e.clientY);
    const node = findInteractiveNode(pt.x, pt.y);
    if (node) {
      rotateNode(node, e.shiftKey ? -1 : 1);
    }
  });

  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (!state) return;
    const pt = clientToLogical(e.clientX, e.clientY);
    const node = findInteractiveNode(pt.x, pt.y);
    if (node) {
      rotateNode(node, -1);
    }
  });

  btnOrbitCcw.addEventListener("click", () => stepOrbit(-1));
  btnOrbitCw.addEventListener("click", () => stepOrbit(1));

  btnPrev.addEventListener("click", () => loadLevel(currentLevelIdx - 1));
  btnNext.addEventListener("click", () => loadLevel(currentLevelIdx + 1));
  btnReset.addEventListener("click", () => loadLevel(currentLevelIdx));

  btnLevels.addEventListener("click", () => {
    renderLevelsGrid();
    levelsModal.classList.remove("hidden");
  });
  btnCloseLevels.addEventListener("click", () => hideModal(levelsModal));

  btnHelp.addEventListener("click", () => helpModal.classList.remove("hidden"));
  btnCloseHelp.addEventListener("click", () => hideModal(helpModal));
  btnStartPlaying.addEventListener("click", () => hideModal(helpModal));

  btnReplay.addEventListener("click", () => loadLevel(currentLevelIdx));
  btnNextSector.addEventListener("click", () => {
    const nextIdx = (currentLevelIdx + 1) % LEVELS.length;
    loadLevel(nextIdx);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "r" || e.key === "R") {
      loadLevel(currentLevelIdx);
    } else if (e.key === "Escape") {
      hideModal(levelsModal);
      hideModal(helpModal);
    } else if (e.key === "ArrowLeft" && currentLevelIdx > 0) {
      loadLevel(currentLevelIdx - 1);
    } else if (e.key === "ArrowRight" && currentLevelIdx < LEVELS.length - 1) {
      loadLevel(currentLevelIdx + 1);
    }
  });

  const ro = new ResizeObserver(() => resizeCanvas());
  ro.observe(canvasContainer);
  window.addEventListener("resize", resizeCanvas);

  // Initialize
  loadProgress();
  resizeCanvas();
  loadLevel(0);
  requestAnimationFrame(loop);
})();
