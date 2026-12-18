(() => {
  "use strict";

  const LOGICAL_W = 1000;
  const LOGICAL_H = 600;
  const MIRROR_HALF_LEN = 28;
  const PRISM_RADIUS = 24;
  const FILTER_RADIUS = 20;
  const GATE_RADIUS = 22;
  const LOCK_RADIUS = 25;
  const SPECTRO_RADIUS = 24;
  const MAX_BOUNCES = 16;
  const MAX_RAYS = 48;

  const COLOR_MAP = {
    white:  { hex: "#f8fafc", glow: "rgba(248, 250, 252, 0.55)", label: "White" },
    red:    { hex: "#f43f5e", glow: "rgba(244, 63, 94, 0.65)",  label: "Red" },
    yellow: { hex: "#facc15", glow: "rgba(250, 204, 21, 0.65)", label: "Yellow" },
    green:  { hex: "#22c55e", glow: "rgba(34, 197, 94, 0.65)",  label: "Green" },
    blue:   { hex: "#38bdf8", glow: "rgba(56, 189, 248, 0.65)", label: "Blue" }
  };

  const LEVELS = window.ORRERY_LEVELS || [];

  // DOM References
  const dom = {
    canvas: document.getElementById("game-canvas"),
    canvasContainer: document.getElementById("canvas-container"),
    hudLevel: document.getElementById("hud-level"),
    hudLocks: document.getElementById("hud-locks"),
    hudTimer: document.getElementById("hud-timer"),
    hudEnergy: document.getElementById("hud-energy"),
    energyBarFill: document.getElementById("energy-bar-fill"),
    hudScore: document.getElementById("hud-score"),
    hudMoves: document.getElementById("hud-moves"),
    levelName: document.getElementById("level-name"),
    levelSubtitle: document.getElementById("level-subtitle"),
    specAngle: document.getElementById("spec-angle"),
    armControls: document.getElementById("arm-controls"),
    armAngle: document.getElementById("arm-angle"),
    arm2Controls: document.getElementById("arm2-controls"),
    arm2Angle: document.getElementById("arm2-angle"),
    tideIndicator: document.getElementById("tide-indicator"),
    tideBarFill: document.getElementById("tide-bar-fill"),
    tideValue: document.getElementById("tide-value"),
    spectrumBar: document.getElementById("spectrum-bar"),
    spectrumPct: document.getElementById("spectrum-match-pct"),
    spectrumWarning: document.getElementById("spectrum-warning"),
    sensorChips: document.getElementById("sensor-chips"),
    btnPrev: document.getElementById("btn-prev"),
    btnNext: document.getElementById("btn-next"),
    btnPause: document.getElementById("btn-pause"),
    btnReset: document.getElementById("btn-reset"),
    btnLevels: document.getElementById("btn-levels"),
    btnHelp: document.getElementById("btn-help"),
    btnSpecCcw: document.getElementById("btn-spec-ccw"),
    btnSpecCw: document.getElementById("btn-spec-cw"),
    btnArmCcw: document.getElementById("btn-arm-ccw"),
    btnArmCw: document.getElementById("btn-arm-cw"),
    btnArm2Ccw: document.getElementById("btn-arm2-ccw"),
    btnArm2Cw: document.getElementById("btn-arm2-cw"),
    victoryModal: document.getElementById("victory-modal"),
    victoryTitle: document.getElementById("victory-title"),
    victoryDesc: document.getElementById("victory-desc"),
    victoryRecap: document.getElementById("victory-recap"),
    victoryScore: document.getElementById("victory-score"),
    victoryMoves: document.getElementById("victory-moves"),
    victoryTime: document.getElementById("victory-time"),
    btnReplay: document.getElementById("btn-replay"),
    btnNextSector: document.getElementById("btn-next-sector"),
    failModal: document.getElementById("fail-modal"),
    failTitle: document.getElementById("fail-title"),
    failDesc: document.getElementById("fail-desc"),
    failEnergy: document.getElementById("fail-energy"),
    failAttempts: document.getElementById("fail-attempts"),
    failLocks: document.getElementById("fail-locks"),
    btnFailRetry: document.getElementById("btn-fail-retry"),
    btnFailMenu: document.getElementById("btn-fail-menu"),
    levelsModal: document.getElementById("levels-modal"),
    levelsGrid: document.getElementById("levels-grid"),
    btnCloseLevels: document.getElementById("btn-close-levels"),
    helpModal: document.getElementById("help-modal"),
    btnCloseHelp: document.getElementById("btn-close-help"),
    btnStartPlaying: document.getElementById("btn-start-playing"),
    mainMenu: document.getElementById("main-menu"),
    menuBgCanvas: document.getElementById("menu-bg-canvas"),
    btnMenuStart: document.getElementById("btn-menu-start"),
    btnMenuLevels: document.getElementById("btn-menu-levels"),
    btnMenuHelp: document.getElementById("btn-menu-help"),
    btnMenuSound: document.getElementById("btn-menu-sound"),
    btnMenuCredits: document.getElementById("btn-menu-credits"),
    btnMenuHome: document.getElementById("btn-menu-home"),
    btnHudSound: document.getElementById("btn-hud-sound"),
    creditsModal: document.getElementById("credits-modal"),
    btnCloseCredits: document.getElementById("btn-close-credits"),
    btnCloseCreditsOk: document.getElementById("btn-close-credits-ok"),
    btnTutorial: document.getElementById("btn-tutorial"),
    tutorialPanel: document.getElementById("tutorial-panel"),
    tutorialSteps: document.getElementById("tutorial-steps"),
    tutorialText: document.getElementById("tutorial-text"),
    tutorialStatus: document.getElementById("tutorial-status"),
    btnTutPrev: document.getElementById("btn-tut-prev"),
    btnTutNext: document.getElementById("btn-tut-next"),
    btnTutClose: document.getElementById("btn-tut-close")
  };

  const ctx = dom.canvas.getContext("2d");

  // Math & Angle Helpers
  const degToRad = (deg) => (deg * Math.PI) / 180;
  const normalizeDeg = (deg) => ((deg % 360) + 360) % 360;
  const snapAngle = (deg, step = 45) => Math.round(deg / step) * step;

  function applyAngleLimits(entity, candidateDeg) {
    const snapped = snapAngle(candidateDeg, entity.stepDeg || 45);
    if (typeof entity.minAngle === "number" && typeof entity.maxAngle === "number") {
      if (snapped < entity.minAngle) return { angle: entity.minAngle, hitLimit: true };
      if (snapped > entity.maxAngle) return { angle: entity.maxAngle, hitLimit: true };
      return { angle: snapped, hitLimit: false };
    }
    return { angle: normalizeDeg(snapped), hitLimit: false };
  }

  function isEntityAligned(entity) {
    if (!entity || !Array.isArray(entity.targetAngles) || !entity.targetAngles.length) return false;
    return entity.targetAngles.some((t) => Math.abs(entity.angle - t) < 0.5 || normalizeDeg(entity.angle) === normalizeDeg(t));
  }

  const shortestAngleStep = (current, target, clamped = false) => {
    if (clamped) return current + (target - current) * 0.28;
    const diff = ((target - current + 540) % 360) - 180;
    return current + diff * 0.28;
  };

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

  // =========================================================================
  // 1. TIDE CYCLE SYSTEM
  // =========================================================================
  const TideCycleSystem = {
    update(state, dt) {
      const cfg = state.level.tideCycles;
      if (!cfg || !cfg.enabled) return;
      const prevDir = this.getCurrentDirection(state);
      state.tideTime += dt;
      const nextDir = this.getCurrentDirection(state);
      state.tidePhaseName = nextDir >= 0 ? "FLOOD" : "EBB";
      state.tideCurrentDir = nextDir;
      if (prevDir !== nextDir) {
        state.tideReverseFlashUntil = animTime + 0.5;
      }
    },
    getPhaseAngle(state) {
      const cfg = state.level.tideCycles;
      if (!cfg || !cfg.enabled) return 0;
      const omega = (Math.PI * 2) / (cfg.periodSec || 10);
      return state.tideTime * omega + (cfg.phaseOffset || 0);
    },
    getCurrentDirection(state) {
      const cfg = state.level.tideCycles;
      if (!cfg || !cfg.enabled) return 1;
      // Derivative of sin(phase) is cos(phase): >= 0 is Flood (rising), < 0 is Ebb (falling)
      return Math.cos(this.getPhaseAngle(state)) >= 0 ? 1 : -1;
    },
    getNormalized(state) {
      const cfg = state.level.tideCycles;
      if (!cfg || !cfg.enabled) return 0.5;
      return 0.5 + 0.5 * Math.sin(this.getPhaseAngle(state));
    },
    getScale(state) {
      const cfg = state.level.tideCycles;
      if (!cfg || !cfg.enabled) return 1;
      const t = this.getNormalized(state);
      return cfg.minScale + (cfg.maxScale - cfg.minScale) * t;
    }
  };

  // =========================================================================
  // 2. PLANETARY ARM SYSTEM
  // =========================================================================
  const PlanetaryArmSystem = {
    update(state, dt) {
      for (const arm of state.planetaryArms) {
        if (arm.speedDegPerSec) {
          if (arm.reversePeriodSec && arm.reversePeriodSec > 0) {
            arm.reverseTimer = (arm.reverseTimer || 0) + dt;
            if (arm.reverseTimer >= arm.reversePeriodSec) {
              arm.reverseTimer -= arm.reversePeriodSec;
              arm.direction = -(arm.direction || 1);
              arm.retrograde = (arm.speedDegPerSec * arm.direction) < 0;
              arm.reverseFlashUntil = animTime + 0.45;
            }
          }
          const dir = arm.direction || 1;
          arm.angle = normalizeDeg(arm.angle + arm.speedDegPerSec * dir * dt);
          arm.displayAngle = arm.angle;
        } else {
          const isClamped = typeof arm.minAngle === "number" && typeof arm.maxAngle === "number";
          arm.displayAngle = shortestAngleStep(arm.displayAngle, arm.angle, isClamped);
        }
        arm.aligned = isEntityAligned(arm);
      }
    },
    rotateArm(state, arm, dir) {
      if (!arm || !arm.rotatable || state.won) return false;
      const wasAligned = isEntityAligned(arm);
      const res = applyAngleLimits(arm, arm.angle + dir * (arm.stepDeg || 45));
      if (res.angle === arm.angle) {
        arm.limitFlashUntil = animTime + 0.35;
        SoundSystem.playLimit();
        return false;
      }
      arm.angle = res.angle;
      arm.aligned = isEntityAligned(arm);
      state.moves += 1;
      if (arm.aligned && !wasAligned) SoundSystem.playAlign();
      else SoundSystem.playRotate();
      return true;
    },
    setArmAngle(state, arm, rawDeg) {
      if (!arm || !arm.rotatable || state.won) return false;
      const wasAligned = isEntityAligned(arm);
      const res = applyAngleLimits(arm, rawDeg);
      if (res.hitLimit && res.angle === arm.angle) {
        arm.limitFlashUntil = animTime + 0.35;
        return false;
      }
      if (res.angle === arm.angle) return false;
      arm.angle = res.angle;
      arm.aligned = isEntityAligned(arm);
      state.moves += 1;
      if (arm.aligned && !wasAligned) SoundSystem.playAlign();
      else SoundSystem.playRotate();
      return true;
    },
    stepRotatableArm(state, armIdx, dir) {
      const rotatableArms = state.planetaryArms.filter((a) => a.rotatable);
      const arm = rotatableArms[armIdx];
      return this.rotateArm(state, arm, dir);
    },
    stepFirstRotatable(state, dir) {
      return this.stepRotatableArm(state, 0, dir);
    },
    getEffectiveRadius(state, arm) {
      const tideScale = arm.tidal ? TideCycleSystem.getScale(state) : 1;
      return arm.radius * tideScale;
    },
    getWorldPos(state, arm, useDisplay = false) {
      const c = state.level.orreryCenter;
      const r = this.getEffectiveRadius(state, arm);
      const rad = degToRad(useDisplay ? arm.displayAngle : arm.angle);
      return {
        x: c.x + Math.cos(rad) * r,
        y: c.y + Math.sin(rad) * r
      };
    }
  };

  // =========================================================================
  // 3. EPICYCLE SYSTEM
  // =========================================================================
  const EpicycleSystem = {
    update(state, dt) {
      for (const epi of state.epicycles) {
        if (epi.speedDegPerSec) {
          epi.angle = normalizeDeg(epi.angle + epi.speedDegPerSec * dt);
          epi.displayAngle = epi.angle;
        } else {
          const isClamped = typeof epi.minAngle === "number" && typeof epi.maxAngle === "number";
          epi.displayAngle = shortestAngleStep(epi.displayAngle, epi.angle, isClamped);
        }
        epi.aligned = isEntityAligned(epi);
      }
    },
    rotateEpicycle(state, epi, dir) {
      if (!epi || !epi.rotatable || state.won) return false;
      const res = applyAngleLimits(epi, epi.angle + dir * (epi.stepDeg || 45));
      if (res.angle === epi.angle) {
        epi.limitFlashUntil = animTime + 0.35;
        SoundSystem.playLimit();
        return false;
      }
      epi.angle = res.angle;
      epi.displayAngle = epi.angle;
      state.moves += 1;
      SoundSystem.playRotate();
      return true;
    },
    setEpicycleAngle(state, epi, rawDeg) {
      if (!epi || !epi.rotatable || state.won) return false;
      const res = applyAngleLimits(epi, rawDeg);
      if (res.hitLimit && res.angle === epi.angle) {
        epi.limitFlashUntil = animTime + 0.35;
        return false;
      }
      if (res.angle === epi.angle) return false;
      epi.angle = res.angle;
      epi.displayAngle = epi.angle;
      state.moves += 1;
      SoundSystem.playRotate();
      return true;
    },
    getWorldPos(state, epi, useDisplay = false) {
      const parent = state.planetaryArms.find((a) => a.id === epi.parentArmId);
      const base = parent
        ? PlanetaryArmSystem.getWorldPos(state, parent, useDisplay)
        : state.level.orreryCenter;
      const rad = degToRad(useDisplay ? epi.displayAngle : epi.angle);
      return {
        x: base.x + Math.cos(rad) * epi.radius,
        y: base.y + Math.sin(rad) * epi.radius,
        parentPos: base
      };
    }
  };

  // =========================================================================
  // 4. SPECTROSCOPE SYSTEM
  // =========================================================================
  const SpectroscopeSystem = {
    rotate(state, dir) {
      const spec = state.spectroscope;
      if (!spec || !spec.rotatable || state.won) return false;
      const wasAligned = isEntityAligned(spec);
      const res = applyAngleLimits(spec, spec.angle + dir * (spec.stepDeg || 45));
      if (res.angle === spec.angle) {
        spec.limitFlashUntil = animTime + 0.35;
        SoundSystem.playLimit();
        return false;
      }
      spec.angle = res.angle;
      spec.aligned = isEntityAligned(spec);
      state.moves += 1;
      if (spec.aligned && !wasAligned) SoundSystem.playAlign();
      else SoundSystem.playRotate();
      return true;
    },
    setAngle(state, rawDeg) {
      const spec = state.spectroscope;
      if (!spec || !spec.rotatable || state.won) return false;
      const wasAligned = isEntityAligned(spec);
      const res = applyAngleLimits(spec, rawDeg);
      if (res.hitLimit && res.angle === spec.angle) {
        spec.limitFlashUntil = animTime + 0.35;
        return false;
      }
      if (res.angle === spec.angle) return false;
      spec.angle = res.angle;
      spec.aligned = isEntityAligned(spec);
      state.moves += 1;
      if (spec.aligned && !wasAligned) SoundSystem.playAlign();
      else SoundSystem.playRotate();
      return true;
    },
    update(state) {
      const spec = state.spectroscope;
      const isClamped = typeof spec.minAngle === "number" && typeof spec.maxAngle === "number";
      spec.displayAngle = shortestAngleStep(spec.displayAngle, spec.angle, isClamped);
      spec.aligned = isEntityAligned(spec);
    },
    draw(ctx, state) {
      const spec = state.spectroscope;
      const cInfo = COLOR_MAP[spec.color] || COLOR_MAP.white;
      const isLimit = spec.limitFlashUntil && animTime < spec.limitFlashUntil;
      ctx.save();
      ctx.translate(spec.x, spec.y);

      if (spec.aligned) {
        ctx.strokeStyle = "rgba(34, 197, 94, 0.7)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, SPECTRO_RADIUS + 10, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isLimit) {
        ctx.strokeStyle = "rgba(244, 63, 94, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, SPECTRO_RADIUS + 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.rotate(degToRad(spec.displayAngle));

      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, SPECTRO_RADIUS + 14);
      halo.addColorStop(0, cInfo.hex);
      halo.addColorStop(0.5, cInfo.glow);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, SPECTRO_RADIUS + 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#d4a853";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, SPECTRO_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Collimator barrel(s)
      const beamDefs = Array.isArray(spec.dualBeams) && spec.dualBeams.length
        ? spec.dualBeams
        : [{ angleOffset: 0, color: spec.color }];
      for (const bd of beamDefs) {
        const bInfo = COLOR_MAP[bd.color] || COLOR_MAP.white;
        ctx.save();
        ctx.rotate(degToRad(bd.angleOffset || 0));
        ctx.fillStyle = bInfo.hex;
        ctx.beginPath();
        ctx.moveTo(SPECTRO_RADIUS - 4, -6);
        ctx.lineTo(SPECTRO_RADIUS + 8, 0);
        ctx.lineTo(SPECTRO_RADIUS - 4, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  };

  // =========================================================================
  // 5. OPTICS ENGINE & ABSORPTION SPECTRUM MATCHER
  // =========================================================================
  const OpticsEngine = {
    intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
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
    },

    intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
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
    },

    collectDynamicBlockers(state) {
      const list = [...state.blockers];
      for (const arm of state.planetaryArms) {
        if (arm.mount && arm.mount.type === "blocker") {
          const pos = PlanetaryArmSystem.getWorldPos(state, arm, false);
          list.push({ x: pos.x, y: pos.y, radius: arm.mount.radius });
        }
      }
      for (const epi of state.epicycles) {
        if (epi.body && epi.body.type === "blocker") {
          const pos = EpicycleSystem.getWorldPos(state, epi, false);
          list.push({ x: pos.x, y: pos.y, radius: epi.body.radius });
        }
      }
      return list;
    },

    recompute(state) {
      const prevLocked = new Map(state.elementLocks.map((l) => [l.id, l.locked]));
      const blockers = this.collectDynamicBlockers(state);
      const spec = state.spectroscope;
      const beamDefs = Array.isArray(spec.dualBeams) && spec.dualBeams.length
        ? spec.dualBeams
        : [{ id: "beam-primary", angleOffset: 0, color: spec.color }];

      const runPass = (allowGatesOpen) => {
        state.beams = [];
        state.sparks = [];
        state.mismatchWarning = null;
        for (const lock of state.elementLocks) {
          lock.locked = false;
          lock.mismatchColor = null;
        }
        for (const g of state.gates) {
          g.matchedByBeam = false;
          g.primed = false;
          g.open = false;
          g.blocked = false;
        }

        const queue = beamDefs.map((bd) => {
          const rad = degToRad(spec.angle + (bd.angleOffset || 0));
          const dx = Math.cos(rad);
          const dy = Math.sin(rad);
          return {
            ox: spec.x + dx * (SPECTRO_RADIUS + 2),
            oy: spec.y + dy * (SPECTRO_RADIUS + 2),
            dx,
            dy,
            color: bd.color,
            beamId: bd.id,
            bounces: 0,
            ignoreId: "spectroscope"
          };
        });

        let rayCount = 0;
        while (queue.length > 0 && rayCount < MAX_RAYS) {
          const ray = queue.shift();
          rayCount++;

          let bestHit = null;

          for (const m of state.mirrors) {
            if (ray.ignoreId === m.id) continue;
            const mRad = degToRad(m.angle);
            const tx = Math.cos(mRad) * MIRROR_HALF_LEN;
            const ty = Math.sin(mRad) * MIRROR_HALF_LEN;
            const hit = this.intersectRaySegment(
              ray.ox, ray.oy, ray.dx, ray.dy,
              m.x - tx, m.y - ty, m.x + tx, m.y + ty
            );
            if (hit && (!bestHit || hit.t < bestHit.t)) {
              bestHit = { ...hit, type: "mirror", obj: m };
            }
          }

          for (const p of state.prisms) {
            if (ray.ignoreId === p.id) continue;
            const hit = this.intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, p.x, p.y, PRISM_RADIUS);
            if (hit && (!bestHit || hit.t < bestHit.t)) {
              bestHit = { ...hit, type: "prism", obj: p };
            }
          }

          for (const f of state.filters) {
            if (ray.ignoreId === f.id) continue;
            const hit = this.intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, f.x, f.y, FILTER_RADIUS);
            if (hit && (!bestHit || hit.t < bestHit.t)) {
              bestHit = { ...hit, type: "filter", obj: f };
            }
          }

          for (const g of state.gates) {
            if (ray.ignoreId === g.id) continue;
            const hit = this.intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, g.x, g.y, GATE_RADIUS);
            if (hit && (!bestHit || hit.t < bestHit.t)) {
              bestHit = { ...hit, type: "gate", obj: g };
            }
          }

          for (const b of blockers) {
            const hit = this.intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, b.x, b.y, b.radius);
            if (hit && (!bestHit || hit.t < bestHit.t)) {
              bestHit = { ...hit, type: "blocker", obj: b };
            }
          }

          for (const lock of state.elementLocks) {
            const hit = this.intersectRayCircle(ray.ox, ray.oy, ray.dx, ray.dy, lock.x, lock.y, LOCK_RADIUS);
            if (hit && (!bestHit || hit.t < bestHit.t)) {
              bestHit = { ...hit, type: "lock", obj: lock };
            }
          }

          if (!bestHit) {
            state.beams.push({
              x1: ray.ox,
              y1: ray.oy,
              x2: ray.ox + ray.dx * 1400,
              y2: ray.oy + ray.dy * 1400,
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
            const mRad = degToRad(m.angle);
            const nx = -Math.sin(mRad);
            const ny = Math.cos(mRad);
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
              { color: "blue", offset: 45 },
              { color: "yellow", offset: 90 }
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
          } else if (bestHit.type === "gate") {
            const g = bestHit.obj;
            if (ray.color === g.color) {
              g.matchedByBeam = true;
              if (allowGatesOpen) {
                g.open = true;
                queue.push({
                  ox: g.x + ray.dx * (GATE_RADIUS + 1),
                  oy: g.y + ray.dy * (GATE_RADIUS + 1),
                  dx: ray.dx,
                  dy: ray.dy,
                  color: ray.color,
                  bounces: ray.bounces + 1,
                  ignoreId: g.id
                });
              } else {
                g.primed = true;
              }
            } else {
              g.blocked = true;
              const expectedLabel = (COLOR_MAP[g.color] || COLOR_MAP.white).label;
              const gotLabel = (COLOR_MAP[ray.color] || COLOR_MAP.white).label;
              state.mismatchWarning = `${g.label || g.element} Gate requires ${expectedLabel} (got ${gotLabel})`;
            }
          } else if (bestHit.type === "lock") {
            const lock = bestHit.obj;
            if (ray.color === lock.color) {
              lock.locked = true;
            } else {
              lock.mismatchColor = ray.color;
              const expectedLabel = (COLOR_MAP[lock.color] || COLOR_MAP.white).label;
              const gotLabel = (COLOR_MAP[ray.color] || COLOR_MAP.white).label;
              state.mismatchWarning = `${lock.element} requires ${expectedLabel} (got ${gotLabel})`;
            }
          }
        }
      };

      runPass(false);
      const hasGates = state.gates.length > 0;
      const allGatesMatched = hasGates && state.gates.every((g) => g.matchedByBeam);
      state.dualSyncPending = hasGates && !allGatesMatched && state.gates.some((g) => g.matchedByBeam);

      if (allGatesMatched) {
        runPass(true);
      }

      const newlyLocked = state.elementLocks.some((l) => l.locked && !prevLocked.get(l.id));
      if (newlyLocked && !state.won) {
        SoundSystem.playAlign();
      }

      return SpectrumMatcher.evaluate(state);
    }
  };

  const SpectrumMatcher = {
    evaluate(state) {
      const bands = state.level.absorptionSpectrum?.bands || [];
      const lockedColors = new Set(
        state.elementLocks.filter((l) => l.locked).map((l) => l.color)
      );
      const matchedCount = bands.filter((b) => lockedColors.has(b)).length;
      const matchPct = bands.length > 0 ? Math.round((matchedCount / bands.length) * 100) : 0;
      const allLocksEngaged =
        state.elementLocks.length > 0 && state.elementLocks.every((l) => l.locked);

      state.spectrumMatchPct = matchPct;
      state.matchedBands = lockedColors;
      return allLocksEngaged && matchPct === 100;
    }
  };

  // =========================================================================
  // 6. TIMER & SOUND SYSTEMS
  // =========================================================================
  const TimerSystem = {
    update(state, dt) {
      if (state.paused || state.won || state.failed || isMenuOpen()) return;
      state.elapsedSec += dt;
      const limit = state.level.timeLimitSec || 90;
      if (state.elapsedSec >= limit) {
        failLevel("Time Expired — Observatory alignment window closed.");
      }
    },
    format(sec) {
      const whole = Math.max(0, Math.floor(sec));
      const m = Math.floor(whole / 60);
      const s = whole % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
  };

  const SoundSystem = {
    enabled: true,
    ctx: null,

    ensureCtx() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    },

    toggle() {
      this.enabled = !this.enabled;
      this.syncButtons();
      if (this.enabled) this.playTone(523.25, 0.08, "sine", 0.06);
    },

    syncButtons() {
      const label = this.enabled ? "Sound: ON" : "Sound: OFF";
      if (dom.btnMenuSound) {
        dom.btnMenuSound.textContent = label;
        dom.btnMenuSound.setAttribute("aria-pressed", String(this.enabled));
      }
      if (dom.btnHudSound) {
        dom.btnHudSound.textContent = label;
        dom.btnHudSound.setAttribute("aria-pressed", String(this.enabled));
      }
    },

    playTone(freq, duration, type = "sine", gainVal = 0.07) {
      if (!this.enabled) return;
      try {
        this.ensureCtx();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration);
      } catch {
        // Ignore audio errors
      }
    },

    playRotate() {
      this.playTone(340, 0.06, "triangle", 0.05);
    },

    playAlign() {
      this.playTone(587.33, 0.14, "sine", 0.07);
    },

    playLimit() {
      this.playTone(135, 0.09, "sawtooth", 0.045);
    },

    playVictory() {
      this.playTone(523.25, 0.22, "sine", 0.08);
      setTimeout(() => this.playTone(659.25, 0.24, "sine", 0.08), 80);
      setTimeout(() => this.playTone(783.99, 0.34, "sine", 0.09), 160);
    }
  };

  function isMenuOpen() {
    return dom.mainMenu && !dom.mainMenu.classList.contains("hidden");
  }

  function openMainMenu() {
    dom.mainMenu.classList.remove("hidden");
  }

  function closeMainMenu() {
    dom.mainMenu.classList.add("hidden");
  }

  // =========================================================================
  // MENU ANIMATED CELESTIAL BACKGROUND
  // =========================================================================
  const MenuBackgroundSystem = {
    ctx: dom.menuBgCanvas ? dom.menuBgCanvas.getContext("2d") : null,
    width: 0,
    height: 0,
    dpr: 1,

    resize() {
      if (!dom.menuBgCanvas) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      dom.menuBgCanvas.width = Math.floor(this.width * this.dpr);
      dom.menuBgCanvas.height = Math.floor(this.height * this.dpr);
    },

    draw(t) {
      if (!this.ctx || !isMenuOpen()) return;
      const c = this.ctx;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.clearRect(0, 0, this.width, this.height);

      const cx = this.width / 2;
      const cy = this.height / 2;
      const minDim = Math.min(this.width, this.height);

      // Subtle stars
      for (const s of stars) {
        const sx = (s.x / LOGICAL_W) * this.width;
        const sy = (s.y / LOGICAL_H) * this.height;
        const alpha = 0.2 + 0.35 * Math.sin(t * 1.1 + s.phase);
        c.fillStyle = `rgba(245, 226, 175, ${alpha.toFixed(2)})`;
        c.beginPath();
        c.arc(sx, sy, s.r, 0, Math.PI * 2);
        c.fill();
      }

      // Rotating antique brass astrolabe rings
      const rings = [
        { r: minDim * 0.24, speed: 0.08, dash: [8, 6], alpha: 0.22 },
        { r: minDim * 0.35, speed: -0.05, dash: [14, 8], alpha: 0.18 },
        { r: minDim * 0.46, speed: 0.03, dash: [4, 10], alpha: 0.14 }
      ];

      for (const ring of rings) {
        c.save();
        c.translate(cx, cy);
        c.rotate(t * ring.speed);
        c.strokeStyle = `rgba(212, 168, 83, ${ring.alpha})`;
        c.lineWidth = 1.4;
        c.setLineDash(ring.dash);
        c.beginPath();
        c.arc(0, 0, ring.r, 0, Math.PI * 2);
        c.stroke();

        // Brass planet marker on ring
        c.setLineDash([]);
        c.fillStyle = "rgba(212, 168, 83, 0.55)";
        c.beginPath();
        c.arc(ring.r, 0, 4, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
  };

  // =========================================================================
  // 7. SCORING & LEVEL PROGRESSION SYSTEM
  // =========================================================================
  const ScoringSystem = {
    calculateLevelScore(state) {
      const base = state.level.baseScore || 1000;
      const extraMoves = Math.max(0, state.moves - state.level.par);
      const movePenalty = extraMoves * 75;
      const timeRemaining = Math.max(0, (state.level.timeLimitSec || 120) - state.elapsedSec);
      const timeBonus = Math.round(timeRemaining * 5);
      const energyBonus = Math.round((state.energy || 0) * 3);
      return Math.max(250, base - movePenalty + timeBonus + energyBonus);
    }
  };

  const ProgressionSystem = {
    solved: new Set(),
    bestScores: {},
    totalScore: 0,
    currentLevelIdx: 0,

    loadStorage() {
      try {
        const raw = localStorage.getItem("g1287_progress_v2");
        if (!raw) return;
        const data = JSON.parse(raw);
        if (Array.isArray(data.solved)) this.solved = new Set(data.solved);
        if (data.bestScores && typeof data.bestScores === "object") {
          this.bestScores = data.bestScores;
          this.recomputeTotal();
        }
      } catch {
        // Ignore storage errors in restricted contexts
      }
    },

    saveStorage() {
      try {
        localStorage.setItem(
          "g1287_progress_v2",
          JSON.stringify({
            solved: [...this.solved],
            bestScores: this.bestScores
          })
        );
      } catch {
        // Ignore storage errors
      }
    },

    recomputeTotal() {
      this.totalScore = Object.values(this.bestScores).reduce((sum, v) => sum + v, 0);
    },

    recordCompletion(state) {
      const score = ScoringSystem.calculateLevelScore(state);
      const id = state.level.id;
      this.solved.add(id);
      if (!this.bestScores[id] || score > this.bestScores[id]) {
        this.bestScores[id] = score;
      }
      this.recomputeTotal();
      this.saveStorage();
      return score;
    }
  };

  // =========================================================================
  // 8. TUTORIAL INSTRUCTION SYSTEM
  // =========================================================================
  const TUTORIAL_STEPS = [
    {
      title: "Arm Rotation",
      text: "Step 1 — Arm Rotation: Rotate the central Spectroscope (Q/E, Up/Down, or drag) and any Planetary or Epicycle Arm (A/D, Left/Right, or drag) to aim starlight around dark moons."
    },
    {
      title: "Spectrum Alignment",
      text: "Step 2 — Spectrum Alignment: Watch the colored beams and the top-left Spectrograph. As you rotate arms and prisms, shift each absorption line onto its dashed target slot."
    },
    {
      title: "Lock Activation",
      text: "Step 3 — Lock Activation: Match every required elemental pattern (Hydrogen-Red, Helium-Yellow, Oxygen-Blue, Carbon-Green) simultaneously to illuminate all locks and complete the sector."
    }
  ];

  const TutorialSystem = {
    step: 0,
    visible: true,
    completedSteps: new Set(),

    resetForLevel(levelIdx) {
      this.step = 0;
      this.completedSteps.clear();
      this.visible = levelIdx === 0;
      this.render();
    },

    evaluateProgress(state) {
      if (!state) return;
      if (state.moves > 0) this.completedSteps.add(0);
      if (state.beams.some((b) => b.color !== "white") || state.spectrumMatchPct > 0) {
        this.completedSteps.add(1);
      }
      if (state.won) this.completedSteps.add(2);

      // Auto-advance to the next incomplete step while visible
      if (this.completedSteps.has(0) && this.step === 0) this.step = 1;
      if (this.completedSteps.has(1) && this.step === 1 && state.spectrumMatchPct < 100) this.step = 2;
      this.render();
    },

    toggle() {
      this.visible = !this.visible;
      this.render();
    },

    prev() {
      this.step = Math.max(0, this.step - 1);
      this.render();
    },

    next() {
      if (this.step < TUTORIAL_STEPS.length - 1) {
        this.step += 1;
        this.render();
      } else {
        this.visible = false;
        this.render();
      }
    },

    render() {
      if (!dom.tutorialPanel) return;
      dom.tutorialPanel.classList.toggle("hidden", !this.visible);
      if (!this.visible) return;

      const info = TUTORIAL_STEPS[this.step];
      dom.tutorialText.textContent = info.text;
      dom.tutorialStatus.textContent = `Step ${this.step + 1} of ${TUTORIAL_STEPS.length}`;
      dom.btnTutPrev.disabled = this.step === 0;
      dom.btnTutNext.textContent = this.step === TUTORIAL_STEPS.length - 1 ? "Done" : "Next";

      const pips = dom.tutorialSteps.querySelectorAll(".tut-pip");
      pips.forEach((pip, idx) => {
        pip.classList.toggle("active", idx === this.step);
        pip.classList.toggle("done", this.completedSteps.has(idx) && idx !== this.step);
      });
    }
  };

  // =========================================================================
  // GAME STATE & LIFECYCLE
  // =========================================================================
  let state = null;
  let hoveredNode = null;
  let viewTransform = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  let animTime = 0;
  let lastFrameTime = performance.now();

  function loadLevel(index) {
    if (!LEVELS.length) return;
    ProgressionSystem.currentLevelIdx = Math.max(0, Math.min(index, LEVELS.length - 1));
    const lvl = LEVELS[ProgressionSystem.currentLevelIdx];

    state = {
      level: lvl,
      moves: 0,
      maxAttempts: lvl.maxAttempts || 8,
      energy: 100,
      elapsedSec: 0,
      tideTime: 0,
      tideCurrentDir: 1,
      tidePhaseName: "FLOOD",
      tideReverseFlashUntil: 0,
      paused: false,
      won: false,
      failed: false,
      lastScore: 0,
      spectrumMatchPct: 0,
      matchedBands: new Set(),
      spectroscope: { ...lvl.spectroscope, displayAngle: lvl.spectroscope.angle },
      planetaryArms: (lvl.planetaryArms || []).map((a) => ({
        ...a,
        direction: 1,
        reverseTimer: 0,
        reverseFlashUntil: 0,
        displayAngle: a.angle
      })),
      epicycles: (lvl.epicycles || []).map((e) => ({
        ...e,
        displayAngle: e.angle
      })),
      mirrors: (lvl.mirrors || []).map((m, i) => ({
        ...m,
        id: `mirror-${i}`,
        displayAngle: m.angle
      })),
      prisms: (lvl.prisms || []).map((p, i) => ({
        ...p,
        id: `prism-${i}`,
        displayAngle: p.angle
      })),
      filters: (lvl.filters || []).map((f, i) => ({
        ...f,
        id: `filter-${i}`
      })),
      gates: (lvl.gates || []).map((g, i) => ({
        ...g,
        id: g.id || `gate-${i}`,
        open: false,
        blocked: false
      })),
      activeEpicycleIdx: 0,
      blockers: (lvl.blockers || []).map((b, i) => ({
        ...b,
        id: `blocker-${i}`
      })),
      elementLocks: (lvl.elementLocks || []).map((l) => ({
        ...l,
        locked: false
      })),
      beams: [],
      sparks: []
    };

    dom.victoryModal.classList.add("hidden");
    dom.failModal.classList.add("hidden");
    OpticsEngine.recompute(state);
    TutorialSystem.resetForLevel(ProgressionSystem.currentLevelIdx);
    updateUI();
  }

  function restartCurrentLevel() {
    loadLevel(ProgressionSystem.currentLevelIdx);
  }

  function failLevel(reason) {
    if (!state || state.won || state.failed) return;
    state.failed = true;
    SoundSystem.playLimit();
    const lockedCount = state.elementLocks.filter((l) => l.locked).length;
    if (dom.failTitle) dom.failTitle.textContent = `${state.level.name.split(":")[0]} Unstable`;
    if (dom.failDesc) dom.failDesc.textContent = reason;
    if (dom.failEnergy) dom.failEnergy.textContent = `${state.energy}%`;
    if (dom.failAttempts) dom.failAttempts.textContent = `${state.moves} / ${state.maxAttempts}`;
    if (dom.failLocks) dom.failLocks.textContent = `${lockedCount} / ${state.elementLocks.length}`;
    if (dom.failModal) dom.failModal.classList.remove("hidden");
    updateUI();
  }

  function evaluateMovePenaltyAndLimits() {
    if (!state || state.won || state.failed) return;
    if (state.mismatchWarning) {
      const penalty = state.level.energyPenalty || 15;
      state.energy = Math.max(0, state.energy - penalty);
      SoundSystem.playLimit();
      if (state.energy <= 0) {
        failLevel("Energy Depleted — Incorrect alignment drained the spectroscope capacitor.");
        return;
      }
    }
    if (state.moves >= state.maxAttempts && !state.won) {
      failLevel(`Attempts Exhausted (${state.moves} / ${state.maxAttempts}) — Mechanical calibration limit reached.`);
    }
  }

  function checkVictory() {
    const allLocked =
      state.elementLocks.length > 0 &&
      state.elementLocks.every((l) => l.locked) &&
      state.spectrumMatchPct === 100;

    if (allLocked && !state.won) {
      state.won = true;
      state.lastScore = ProgressionSystem.recordCompletion(state);
      SoundSystem.playVictory();
      updateUI();
      setTimeout(() => {
        if (state && state.won) showVictoryModal();
      }, 280);
    }
  }

  function showVictoryModal() {
    const lvl = state.level;
    const isLevelOne = lvl.id === 1;
    const isLevelTwo = lvl.id === 2;
    const isLevelThree = lvl.id === 3;
    dom.victoryTitle.textContent = isLevelOne
      ? "Sector 01 Calibrated"
      : isLevelTwo
        ? "Sector 02 Complete — Retrograde Cleared"
        : isLevelThree
          ? "Sector 03 Complete — Dual Lab Locked"
          : `${lvl.name.split(":")[0]} Calibrated`;
    dom.victoryDesc.textContent = isLevelOne
      ? "First elemental lock activated! You have mastered the core Spectroscope workflow:"
      : isLevelTwo
        ? "Retrograde gauntlet cleared under pressure! Dual elemental locks engaged:"
        : isLevelThree
          ? "Dual Spectrum Laboratory synchronized! Both beams and elemental gates activated simultaneously:"
          : "Absorption spectrum matched and all elemental locks engaged:";

    const lockNames = state.elementLocks.map((l) => `${l.element} (${(COLOR_MAP[l.color] || COLOR_MAP.white).label})`).join(", ");
    const steps = isLevelOne
      ? [
          { label: "1. Arm Rotation", text: "Rotated the central Spectroscope & mirror to direct starlight." },
          { label: "2. Spectrum Alignment", text: "Aligned the Hydrogen (656nm Red) absorption pattern in the Spectrograph." },
          { label: "3. Lock Activation", text: `Activated ${lockNames} lock at 100% intensity.` }
        ]
      : isLevelTwo
        ? [
            { label: "1. Retrograde Timing", text: `Navigated Phobos, Deimos & Nyx in ${state.moves} / ${state.maxAttempts} attempts.` },
            { label: "2. Dual Dispersion", text: "Split starlight through the prism to align Carbon & Hydrogen simultaneously." },
            { label: "3. Lock Activation", text: `Engaged ${lockNames} with ${state.energy}% energy remaining.` }
          ]
        : isLevelThree
          ? [
              { label: "1. Dual Epicycle Control", text: `Balanced Arm 1 & Arm 2 epicycles in ${state.moves} / ${state.maxAttempts} attempts.` },
              { label: "2. Simultaneous Gates", text: "Matched BEAM α & BEAM β patterns to open H-Gate and O-Gate together." },
              { label: "3. Score & Locks", text: `Engaged ${lockNames} (${state.energy}% energy, ${state.lastScore} pts).` }
            ]
          : [
              { label: "1. Arm Rotation", text: `Positioned arms & optics in ${state.moves} moves (Par ${lvl.par}).` },
              { label: "2. Spectrum Alignment", text: "Matched 100% of required spectral absorption lines." },
              { label: "3. Lock Activation", text: `Engaged ${lockNames}.` }
            ];

    dom.victoryRecap.innerHTML = "";
    for (const item of steps) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = `${item.label}: `;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(item.text));
      dom.victoryRecap.appendChild(li);
    }

    dom.victoryScore.textContent = String(state.lastScore);
    dom.victoryMoves.textContent = `${state.moves} / ${state.level.par}`;
    dom.victoryTime.textContent = TimerSystem.format(state.elapsedSec);
    const isLast = ProgressionSystem.currentLevelIdx >= LEVELS.length - 1;
    dom.btnNextSector.textContent = isLast ? "Sector 01 ↺" : "Next Sector →";
    dom.victoryModal.classList.remove("hidden");
  }

  function updateUI() {
    const lvl = state.level;
    const idx = ProgressionSystem.currentLevelIdx;
    dom.hudLevel.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(LEVELS.length).padStart(2, "0")}`;

    const lockedCount = state.elementLocks.filter((l) => l.locked).length;
    dom.hudLocks.textContent = `${lockedCount} / ${state.elementLocks.length}`;
    const limitSec = lvl.timeLimitSec || 90;
    const remainingSec = Math.max(0, limitSec - state.elapsedSec);
    dom.hudTimer.textContent = TimerSystem.format(remainingSec);
    dom.hudTimer.classList.toggle("timer-urgent", remainingSec <= 20);

    if (dom.hudEnergy) {
      dom.hudEnergy.textContent = `${state.energy}%`;
      dom.hudEnergy.classList.toggle("timer-urgent", state.energy <= 30);
    }
    if (dom.energyBarFill) {
      dom.energyBarFill.style.width = `${state.energy}%`;
      dom.energyBarFill.classList.toggle("low", state.energy <= 35);
    }

    dom.hudScore.textContent = String(ProgressionSystem.totalScore);
    dom.hudMoves.textContent = `${state.moves} / ${state.maxAttempts}`;

    dom.levelName.textContent = lvl.name;
    dom.levelSubtitle.textContent = lvl.subtitle;

    const specAligned = isEntityAligned(state.spectroscope);
    const specLimit = state.spectroscope.limitFlashUntil && animTime < state.spectroscope.limitFlashUntil;
    dom.specAngle.textContent = `${Math.round(state.spectroscope.angle)}°${specAligned ? " ✓" : ""}`;
    dom.specAngle.classList.toggle("aligned", specAligned);
    dom.specAngle.classList.toggle("limit-hit", Boolean(specLimit));

    // Planetary arm 1 & arm 2 independent controls
    const rotatableArms = state.planetaryArms.filter((a) => a.rotatable);
    const arm1 = rotatableArms[0];
    if (arm1) {
      dom.armControls.classList.remove("hidden");
      const armAligned = isEntityAligned(arm1);
      const armLimit = arm1.limitFlashUntil && animTime < arm1.limitFlashUntil;
      dom.armAngle.textContent = `${Math.round(arm1.angle)}°${armAligned ? " ✓" : ""}`;
      dom.armAngle.classList.toggle("aligned", armAligned);
      dom.armAngle.classList.toggle("limit-hit", Boolean(armLimit));
    } else {
      dom.armControls.classList.add("hidden");
    }

    const arm2 = rotatableArms[1];
    if (arm2 && dom.arm2Controls) {
      dom.arm2Controls.classList.remove("hidden");
      const arm2Aligned = isEntityAligned(arm2);
      const arm2Limit = arm2.limitFlashUntil && animTime < arm2.limitFlashUntil;
      dom.arm2Angle.textContent = `${Math.round(arm2.angle)}°${arm2Aligned ? " ✓" : ""}`;
      dom.arm2Angle.classList.toggle("aligned", arm2Aligned);
      dom.arm2Angle.classList.toggle("limit-hit", Boolean(arm2Limit));
    } else if (dom.arm2Controls) {
      dom.arm2Controls.classList.add("hidden");
    }

    // Tide indicator (Ebb & Flood intervals)
    if (lvl.tideCycles && lvl.tideCycles.enabled) {
      dom.tideIndicator.classList.remove("hidden");
      const norm = TideCycleSystem.getNormalized(state);
      const scale = TideCycleSystem.getScale(state);
      const dir = TideCycleSystem.getCurrentDirection(state);
      const phaseLabel = dir >= 0 ? "FLOOD ↗" : "EBB ↙";
      dom.tideBarFill.style.width = `${Math.round(norm * 100)}%`;
      dom.tideBarFill.classList.toggle("ebb", dir < 0);
      dom.tideValue.textContent = `${phaseLabel} ${scale.toFixed(2)}x`;
    } else {
      dom.tideIndicator.classList.add("hidden");
    }

    // Pause button
    dom.btnPause.textContent = state.paused ? "Resume" : "Pause";
    dom.btnPause.classList.toggle("btn-paused", state.paused);

    // Nav buttons
    dom.btnPrev.disabled = idx === 0;
    dom.btnNext.disabled = idx === LEVELS.length - 1;

    // Absorption spectrum bar
    dom.spectrumBar.innerHTML = "";
    const bands = lvl.absorptionSpectrum?.bands || [];
    for (const band of bands) {
      const el = document.createElement("span");
      const matched = state.matchedBands.has(band);
      el.className = `spectrum-band${matched ? " matched" : ""}`;
      const cInfo = COLOR_MAP[band] || COLOR_MAP.white;
      el.style.backgroundColor = cInfo.hex;
      if (matched) el.style.boxShadow = `0 0 8px ${cInfo.hex}`;
      dom.spectrumBar.appendChild(el);
    }
    dom.spectrumPct.textContent = `${state.spectrumMatchPct}%`;

    if (dom.spectrumWarning) {
      if (state.mismatchWarning) {
        dom.spectrumWarning.textContent = `⚠ ${state.mismatchWarning}`;
        dom.spectrumWarning.classList.remove("hidden");
      } else {
        dom.spectrumWarning.textContent = "";
        dom.spectrumWarning.classList.add("hidden");
      }
    }

    // Element lock chips with absorption pattern barcodes
    dom.sensorChips.innerHTML = "";
    for (const lock of state.elementLocks) {
      const chip = document.createElement("div");
      chip.className = `sensor-chip${lock.locked ? " locked" : ""}`;
      const dot = document.createElement("span");
      dot.className = "sensor-dot";
      const cInfo = COLOR_MAP[lock.color] || COLOR_MAP.white;
      dot.style.backgroundColor = cInfo.hex;
      dot.style.boxShadow = lock.locked ? `0 0 8px ${cInfo.hex}` : "none";

      const strip = document.createElement("span");
      strip.className = "pattern-strip";
      strip.title = `${lock.element} absorption pattern`;
      const pattern = lock.pattern || [0.5];
      for (const pos of pattern) {
        const line = document.createElement("span");
        line.className = "pattern-line";
        line.style.left = `${Math.round(pos * 100)}%`;
        line.style.backgroundColor = cInfo.hex;
        if (lock.locked) line.style.opacity = "1";
        strip.appendChild(line);
      }

      const text = document.createElement("span");
      text.textContent = `${lock.element} (${lock.wavelengthNm}nm) ${lock.locked ? "✓" : ""}`;
      chip.appendChild(dot);
      chip.appendChild(strip);
      chip.appendChild(text);
      dom.sensorChips.appendChild(chip);
    }

    TutorialSystem.evaluateProgress(state);
  }

  function renderLevelsGrid() {
    dom.levelsGrid.innerHTML = "";
    LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement("button");
      btn.className = "level-card-btn";
      if (idx === ProgressionSystem.currentLevelIdx) btn.classList.add("active");
      if (ProgressionSystem.solved.has(lvl.id)) btn.classList.add("solved");

      const num = document.createElement("span");
      num.className = "level-card-num";
      num.textContent = `SECTOR ${String(idx + 1).padStart(2, "0")}`;

      const title = document.createElement("span");
      title.className = "level-card-title";
      title.textContent = lvl.name.replace(/^Sector \d+:\s*/, "");

      const best = ProgressionSystem.bestScores[lvl.id];
      if (best) {
        const scoreTag = document.createElement("span");
        scoreTag.className = "level-card-num";
        scoreTag.textContent = `Best: ${best}`;
        btn.appendChild(num);
        btn.appendChild(title);
        btn.appendChild(scoreTag);
      } else {
        btn.appendChild(num);
        btn.appendChild(title);
      }

      btn.addEventListener("click", () => {
        closeMainMenu();
        loadLevel(idx);
        dom.levelsModal.classList.add("hidden");
      });
      dom.levelsGrid.appendChild(btn);
    });
  }

  // =========================================================================
  // RENDERING
  // =========================================================================
  function resizeCanvas() {
    const rect = dom.canvasContainer.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(240, Math.floor(rect.height));

    dom.canvas.width = Math.floor(width * dpr);
    dom.canvas.height = Math.floor(height * dpr);

    const scale = Math.min(width / LOGICAL_W, height / LOGICAL_H);
    const offsetX = (width - LOGICAL_W * scale) / 2;
    const offsetY = (height - LOGICAL_H * scale) / 2;
    viewTransform = { scale, offsetX, offsetY, dpr };
  }

  function clientToLogical(clientX, clientY) {
    const rect = dom.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - viewTransform.offsetX) / viewTransform.scale,
      y: (clientY - rect.top - viewTransform.offsetY) / viewTransform.scale
    };
  }

  function findInteractiveNode(lx, ly) {
    const hitRadius = 36;
    for (const m of state.mirrors) {
      if (m.rotatable && Math.hypot(lx - m.x, ly - m.y) <= hitRadius) return { kind: "node", node: m };
    }
    for (const p of state.prisms) {
      if (p.rotatable && Math.hypot(lx - p.x, ly - p.y) <= hitRadius) return { kind: "node", node: p };
    }
    for (const arm of state.planetaryArms) {
      if (!arm.rotatable) continue;
      const pos = PlanetaryArmSystem.getWorldPos(state, arm, true);
      const mountR = (arm.mount?.radius || 20) + 14;
      if (Math.hypot(lx - pos.x, ly - pos.y) <= mountR) {
        return { kind: "arm", node: arm };
      }
    }
    for (const epi of state.epicycles) {
      if (!epi.rotatable) continue;
      const pos = EpicycleSystem.getWorldPos(state, epi, true);
      const bodyR = (epi.body?.radius || 16) + 14;
      if (Math.hypot(lx - pos.x, ly - pos.y) <= bodyR) {
        return { kind: "epicycle", node: epi };
      }
    }
    if (
      state.spectroscope.rotatable &&
      Math.hypot(lx - state.spectroscope.x, ly - state.spectroscope.y) <= hitRadius
    ) {
      return { kind: "spectroscope", node: state.spectroscope };
    }
    return null;
  }

  function drawScene() {
    const { scale, offsetX, offsetY, dpr } = viewTransform;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, dom.canvas.width / dpr, dom.canvas.height / dpr);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    drawBackground();
    drawCentralMachine();
    drawOrreryRings();
    drawBeams();
    drawSparks();
    drawPlanetaryArmsAndEpicycles();
    drawStaticBlockers();
    drawFilters();
    drawGates();
    drawElementLocks();
    drawPrisms();
    drawMirrors();
    SpectroscopeSystem.draw(ctx, state);
    drawCanvasSpectrumDisplay();

    ctx.restore();
  }

  function drawBackground() {
    const grad = ctx.createRadialGradient(500, 300, 40, 500, 300, 640);
    grad.addColorStop(0, "#0e1930");
    grad.addColorStop(0.55, "#070c1a");
    grad.addColorStop(1, "#03050c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle cosmic nebula glows
    const neb1 = ctx.createRadialGradient(220, 140, 10, 220, 140, 220);
    neb1.addColorStop(0, "rgba(56, 189, 248, 0.06)");
    neb1.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    const neb2 = ctx.createRadialGradient(780, 460, 10, 780, 460, 240);
    neb2.addColorStop(0, "rgba(212, 168, 83, 0.05)");
    neb2.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.04)";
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

    // Glowing stars + diffraction spikes on brighter stars
    stars.forEach((s, idx) => {
      const tw = 0.3 + 0.45 * Math.sin(animTime * 1.4 + s.phase);
      if (idx % 9 === 0) {
        const halo = ctx.createRadialGradient(s.x, s.y, 0.5, s.x, s.y, 8);
        halo.addColorStop(0, `rgba(250, 235, 190, ${Math.min(1, tw + 0.25).toFixed(2)})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(250, 235, 190, ${(tw * 0.7).toFixed(2)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x - 5, s.y);
        ctx.lineTo(s.x + 5, s.y);
        ctx.moveTo(s.x, s.y - 5);
        ctx.lineTo(s.x, s.y + 5);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(226, 232, 240, ${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  function drawCentralMachine() {
    const c = state.level.orreryCenter;
    ctx.save();
    ctx.translate(c.x, c.y);

    // Outer antique brass astrolabe dial with degree ticks
    const dialR = 64;
    ctx.strokeStyle = "rgba(212, 168, 83, 0.32)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, dialR, 0, Math.PI * 2);
    ctx.stroke();

    for (let deg = 0; deg < 360; deg += 15) {
      const rad = degToRad(deg);
      const isMajor = deg % 45 === 0;
      const rIn = isMajor ? dialR - 8 : dialR - 4;
      ctx.strokeStyle = isMajor ? "rgba(212, 168, 83, 0.55)" : "rgba(212, 168, 83, 0.25)";
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * rIn, Math.sin(rad) * rIn);
      ctx.lineTo(Math.cos(rad) * dialR, Math.sin(rad) * dialR);
      ctx.stroke();
    }

    // Slow counter-rotating inner brass gear ring
    ctx.save();
    ctx.rotate(-animTime * 0.12);
    const gearR = 44;
    ctx.strokeStyle = "rgba(212, 168, 83, 0.42)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, gearR, 0, Math.PI * 2);
    ctx.stroke();

    const teeth = 16;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      ctx.fillStyle = "rgba(212, 168, 83, 0.38)";
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (gearR + 3), Math.sin(a) * (gearR + 3), 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawCanvasSpectrumDisplay() {
    const dualBeams = state.spectroscope.dualBeams;
    const isDual = Array.isArray(dualBeams) && dualBeams.length > 1;
    const x = 16;
    const y = 16;
    const w = 228;
    const h = isDual ? 74 : 52;

    ctx.save();
    ctx.fillStyle = "rgba(9, 14, 26, 0.86)";
    ctx.strokeStyle = "rgba(212, 168, 83, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#d4a853";
    ctx.font = "700 9px monospace";
    ctx.textAlign = "left";
    ctx.fillText(isDual ? "DUAL SPECTROGRAPH" : "SPECTROGRAPH", x + 10, y + 15);

    ctx.fillStyle = state.spectrumMatchPct === 100
      ? "#22c55e"
      : state.dualSyncPending
        ? "#facc15"
        : "#38bdf8";
    ctx.textAlign = "right";
    ctx.fillText(
      state.dualSyncPending ? "SYNC BOTH" : `${state.spectrumMatchPct}% LOCK`,
      x + w - 10,
      y + 15
    );

    const activeArm = state.planetaryArms.find((a) => a.rotatable) || state.planetaryArms.find((a) => a.speedDegPerSec);
    const activeEpi = state.epicycles.find((e) => e.rotatable) || state.epicycles.find((e) => e.speedDegPerSec);
    const movingArmSum = state.planetaryArms
      .filter((a) => a.speedDegPerSec)
      .reduce((acc, a) => acc + a.displayAngle, 0);
    const armAngle = (activeArm ? activeArm.displayAngle : 0) + (activeEpi ? activeEpi.displayAngle * 0.5 : 0) + movingArmSum * 0.35;
    const combinedDeg = normalizeDeg(state.spectroscope.displayAngle + armAngle);
    const armShift = Math.sin(degToRad(combinedDeg)) * 0.1;

    if (isDual) {
      dualBeams.forEach((bd, rowIdx) => {
        const sx = x + 52;
        const sy = y + 23 + rowIdx * 23;
        const sw = w - 62;
        const sh = 16;
        const bInfo = COLOR_MAP[bd.color] || COLOR_MAP.white;

        ctx.fillStyle = bInfo.hex;
        ctx.font = "700 8px monospace";
        ctx.textAlign = "left";
        ctx.fillText(bd.label || `BEAM ${rowIdx + 1}`, x + 10, sy + 11);

        const grad = ctx.createLinearGradient(sx, 0, sx + sw, 0);
        if (bd.color === "white") {
          grad.addColorStop(0, "rgba(244, 63, 94, 0.34)");
          grad.addColorStop(0.5, "rgba(34, 197, 94, 0.34)");
          grad.addColorStop(1, "rgba(56, 189, 248, 0.34)");
        } else {
          grad.addColorStop(0, "rgba(15, 23, 42, 0.65)");
          grad.addColorStop(0.5, bInfo.glow.replace(/0\.\d+/, "0.38"));
          grad.addColorStop(1, "rgba(15, 23, 42, 0.65)");
        }
        ctx.fillStyle = grad;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
        ctx.lineWidth = 1;
        ctx.strokeRect(sx, sy, sw, sh);

        const rowLocked = bd.color === "white"
          ? state.elementLocks.some((l) => l.locked && l.color !== "blue")
          : state.elementLocks.some((l) => l.locked && l.color === bd.color);
        const rowShift = rowIdx === 0 ? armShift : -armShift;

        (bd.pattern || []).forEach((targetNorm) => {
          const targetX = sx + targetNorm * sw;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(targetX, sy);
          ctx.lineTo(targetX, sy + sh);
          ctx.stroke();
          ctx.setLineDash([]);

          const liveNorm = rowLocked ? targetNorm : Math.max(0.04, Math.min(0.96, targetNorm + rowShift));
          const lx = sx + liveNorm * sw;
          ctx.strokeStyle = rowLocked ? bInfo.hex : "rgba(5, 8, 17, 0.92)";
          ctx.lineWidth = rowLocked ? 2.6 : 2;
          ctx.beginPath();
          ctx.moveTo(lx, sy + 1);
          ctx.lineTo(lx, sy + sh - 1);
          ctx.stroke();
        });
      });

      ctx.restore();
      return;
    }

    // Continuous spectrum strip (Red -> Yellow -> Green -> Blue)
    const sx = x + 10;
    const sy = y + 23;
    const sw = w - 20;
    const sh = 18;
    const grad = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    grad.addColorStop(0, "rgba(244, 63, 94, 0.32)");
    grad.addColorStop(0.35, "rgba(250, 204, 21, 0.32)");
    grad.addColorStop(0.65, "rgba(34, 197, 94, 0.32)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0.32)");
    ctx.fillStyle = grad;
    ctx.fillRect(sx, sy, sw, sh);

    ctx.strokeStyle = state.mismatchWarning ? "rgba(244, 63, 94, 0.75)" : "rgba(148, 163, 184, 0.3)";
    ctx.lineWidth = 1;
    ctx.strokeRect(sx, sy, sw, sh);

    // Live moving-arm phase cursor on the Spectrograph when moving arms are active
    const hasMovingArm = state.planetaryArms.some((a) => a.speedDegPerSec) || state.epicycles.some((e) => e.speedDegPerSec);
    if (hasMovingArm) {
      const cursorX = sx + (0.5 + Math.sin(degToRad(combinedDeg)) * 0.44) * sw;
      ctx.strokeStyle = "rgba(212, 168, 83, 0.75)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cursorX, sy - 2);
      ctx.lineTo(cursorX, sy + sh + 2);
      ctx.stroke();
    }

    // Target absorption/emission patterns per elemental lock + arm-reactive shifting lines
    state.elementLocks.forEach((lock) => {
      const cInfo = COLOR_MAP[lock.color] || COLOR_MAP.white;
      const pattern = lock.pattern || [0.5];
      pattern.forEach((targetNorm) => {
        const targetX = sx + targetNorm * sw;

        // Target slot marker
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(targetX, sy);
        ctx.lineTo(targetX, sy + sh);
        ctx.stroke();
        ctx.setLineDash([]);

        const liveNorm = lock.locked
          ? targetNorm
          : Math.max(0.04, Math.min(0.96, targetNorm + armShift));
        const lx = sx + liveNorm * sw;

        if (lock.locked) {
          ctx.strokeStyle = cInfo.glow;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(lx, sy + 1);
          ctx.lineTo(lx, sy + sh - 1);
          ctx.stroke();
        }
        ctx.strokeStyle = lock.locked ? cInfo.hex : "rgba(5, 8, 17, 0.92)";
        ctx.lineWidth = lock.locked ? 2.8 : 2.2;
        ctx.beginPath();
        ctx.moveTo(lx, sy + 1);
        ctx.lineTo(lx, sy + sh - 1);
        ctx.stroke();
      });
    });

    ctx.restore();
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

    for (const arm of state.planetaryArms) {
      const effR = PlanetaryArmSystem.getEffectiveRadius(state, arm);
      const tideDir = TideCycleSystem.getCurrentDirection(state);
      const isTideReversing = arm.tidal && state.tideReverseFlashUntil && animTime < state.tideReverseFlashUntil;
      ctx.strokeStyle = arm.retrograde
        ? "rgba(244, 63, 94, 0.35)"
        : arm.tidal
          ? isTideReversing
            ? "rgba(250, 204, 21, 0.75)"
            : tideDir >= 0
              ? "rgba(56, 189, 248, 0.42)"
              : "rgba(251, 113, 133, 0.42)"
          : "rgba(212, 168, 83, 0.38)";
      ctx.lineWidth = isTideReversing ? 2.6 : 1.8;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, effR, 0, Math.PI * 2);
      ctx.stroke();

      // Draw directional Ebb/Flood tide current chevrons on tidal orbital rings
      if (arm.tidal && state.level.tideCycles?.enabled) {
        ctx.setLineDash([]);
        const chevronCount = 6;
        const spin = animTime * 0.45 * tideDir;
        for (let i = 0; i < chevronCount; i++) {
          const theta = spin + (i / chevronCount) * Math.PI * 2;
          const ax = c.x + Math.cos(theta) * effR;
          const ay = c.y + Math.sin(theta) * effR;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(theta + (tideDir >= 0 ? Math.PI / 2 : -Math.PI / 2));
          ctx.strokeStyle = tideDir >= 0 ? "rgba(56, 189, 248, 0.75)" : "rgba(251, 113, 133, 0.75)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-4, -3);
          ctx.lineTo(3, 0);
          ctx.lineTo(-4, 3);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  function drawPlanetaryArmsAndEpicycles() {
    const c = state.level.orreryCenter;

    // Central hub
    ctx.save();
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "rgba(212, 168, 83, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    for (const arm of state.planetaryArms) {
      const pos = PlanetaryArmSystem.getWorldPos(state, arm, true);
      const isAligned = arm.aligned;
      const isLimit = arm.limitFlashUntil && animTime < arm.limitFlashUntil;
      const isHovered = hoveredNode && hoveredNode.kind === "arm" && hoveredNode.node.id === arm.id;

      // Draw mechanical angle limits arc if defined
      if (arm.rotatable && typeof arm.minAngle === "number" && typeof arm.maxAngle === "number") {
        const effR = PlanetaryArmSystem.getEffectiveRadius(state, arm);
        ctx.save();
        ctx.strokeStyle = isLimit ? "rgba(244, 63, 94, 0.55)" : "rgba(212, 168, 83, 0.22)";
        ctx.lineWidth = isLimit ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(c.x, c.y, effR, degToRad(arm.minAngle), degToRad(arm.maxAngle));
        ctx.stroke();
        ctx.restore();
      }

      // Brass mechanical arm spoke (retrograde arms tinted crimson-brass)
      ctx.save();
      ctx.strokeStyle = isAligned
        ? "rgba(34, 197, 94, 0.8)"
        : isLimit
          ? "rgba(244, 63, 94, 0.8)"
          : isHovered
            ? "rgba(56, 189, 248, 0.8)"
            : arm.retrograde
              ? "rgba(244, 63, 94, 0.48)"
              : "rgba(212, 168, 83, 0.5)";
      ctx.lineWidth = isAligned || isHovered ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.restore();

      if (arm.mount?.type === "blocker") {
        const dirSymbol = arm.speedDegPerSec
          ? (arm.speedDegPerSec * (arm.direction || 1) < 0 ? " ↺" : " ↻")
          : "";
        const baseLabel = (arm.mount.label || "").replace(/\s*[↺↻]$/, "");
        drawMoonBody(pos.x, pos.y, arm.mount.radius, `${baseLabel}${dirSymbol}`);

        if (arm.reverseFlashUntil && animTime < arm.reverseFlashUntil) {
          ctx.save();
          ctx.strokeStyle = "rgba(244, 63, 94, 0.85)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, arm.mount.radius + 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else if (arm.mount?.type === "node") {
        ctx.save();
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#d4a853";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, arm.mount.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Alignment ring & live degree readout for rotatable arms
      if (arm.rotatable) {
        const mountR = (arm.mount?.radius || 18) + 6;
        ctx.save();
        if (isAligned) {
          ctx.strokeStyle = "rgba(34, 197, 94, 0.85)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, mountR, 0, Math.PI * 2);
          ctx.stroke();
        } else if (isHovered) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, mountR, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = isAligned ? "#4ade80" : isLimit ? "#fb7185" : "#f3d48c";
        ctx.font = "700 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText(
          `${Math.round(arm.angle)}°${isAligned ? " ✓" : ""}`,
          pos.x,
          pos.y - (arm.mount?.radius || 18) - 10
        );
        ctx.restore();
      }
    }

    for (const epi of state.epicycles) {
      const info = EpicycleSystem.getWorldPos(state, epi, true);
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(info.parentPos.x, info.parentPos.y, epi.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(212, 168, 83, 0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(info.parentPos.x, info.parentPos.y);
      ctx.lineTo(info.x, info.y);
      ctx.stroke();
      ctx.restore();

      if (epi.body?.type === "blocker") {
        drawMoonBody(info.x, info.y, epi.body.radius, epi.body.label);
      }

      if (epi.rotatable) {
        const rotEpis = state.epicycles.filter((e) => e.rotatable);
        const isSelected = rotEpis[state.activeEpicycleIdx]?.id === epi.id;
        const isHovered = hoveredNode && hoveredNode.kind === "epicycle" && hoveredNode.node.id === epi.id;
        const bodyR = (epi.body?.radius || 14) + 5;
        ctx.save();
        if (isHovered || isSelected) {
          ctx.strokeStyle = isHovered ? "rgba(56, 189, 248, 0.85)" : "rgba(212, 168, 83, 0.8)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(info.x, info.y, bodyR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = isSelected ? "#fae5b0" : "#f3d48c";
        ctx.font = "700 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${Math.round(normalizeDeg(epi.angle))}°`, info.x, info.y - bodyR - 4);
        ctx.restore();
      }
    }
  }

  function drawMoonBody(x, y, radius, label) {
    ctx.save();
    ctx.translate(x, y);
    const grad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 3, 0, 0, radius);
    grad.addColorStop(0, "#334155");
    grad.addColorStop(1, "#090d16");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (label) {
      ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
      ctx.font = "600 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(label, 0, radius + 14);
    }
    ctx.restore();
  }

  function drawStaticBlockers() {
    for (const b of state.blockers) {
      drawMoonBody(b.x, b.y, b.radius, b.label);
    }
  }

  function drawBeams() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const b of state.beams) {
      const cInfo = COLOR_MAP[b.color] || COLOR_MAP.white;

      // Outer colored spectral bloom
      ctx.strokeStyle = cInfo.glow;
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // Inner bright core
      ctx.strokeStyle = cInfo.hex;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // Animated traveling spectral photon pulses along the beam
      const dx = b.x2 - b.x1;
      const dy = b.y2 - b.y1;
      const len = Math.hypot(dx, dy);
      if (len > 24) {
        const ux = dx / len;
        const uy = dy / len;
        const spacing = 56;
        const travel = (animTime * 95) % spacing;
        for (let d = travel; d < Math.min(len, 900); d += spacing) {
          const px = b.x1 + ux * d;
          const py = b.y1 + uy * d;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(px, py, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Subtle chromatic dispersion fringes from the rotating spectroscope collimator
    const spec = state.spectroscope;
    const baseRad = degToRad(spec.displayAngle);
    const fringes = [
      { color: "red", offset: -0.14 },
      { color: "yellow", offset: -0.05 },
      { color: "green", offset: 0.05 },
      { color: "blue", offset: 0.14 }
    ];
    for (const fr of fringes) {
      const a = baseRad + fr.offset;
      const cInfo = COLOR_MAP[fr.color];
      ctx.strokeStyle = cInfo.glow.replace(/0\.\d+/, "0.35");
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(spec.x + Math.cos(baseRad) * (SPECTRO_RADIUS + 4), spec.y + Math.sin(baseRad) * (SPECTRO_RADIUS + 4));
      ctx.lineTo(spec.x + Math.cos(a) * (SPECTRO_RADIUS + 34), spec.y + Math.sin(a) * (SPECTRO_RADIUS + 34));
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

  function drawMirrors() {
    for (const m of state.mirrors) {
      const isHovered = hoveredNode && hoveredNode.node.id === m.id;
      ctx.save();
      ctx.translate(m.x, m.y);

      ctx.strokeStyle = isHovered ? "#38bdf8" : "rgba(212, 168, 83, 0.35)";
      ctx.lineWidth = isHovered ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, MIRROR_HALF_LEN + 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(degToRad(m.displayAngle));

      ctx.strokeStyle = "#d4a853";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-MIRROR_HALF_LEN, 0);
      ctx.lineTo(MIRROR_HALF_LEN, 0);
      ctx.stroke();

      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-MIRROR_HALF_LEN + 2, 0);
      ctx.lineTo(MIRROR_HALF_LEN - 2, 0);
      ctx.stroke();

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
      const isHovered = hoveredNode && hoveredNode.node.id === p.id;
      ctx.save();
      ctx.translate(p.x, p.y);

      ctx.strokeStyle = isHovered ? "#38bdf8" : "rgba(56, 189, 248, 0.3)";
      ctx.lineWidth = isHovered ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, PRISM_RADIUS + 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(degToRad(p.displayAngle));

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

      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(10, -8, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(14, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(10, 8, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(0, 14, 2.4, 0, Math.PI * 2);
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

  function drawGates() {
    for (const g of state.gates) {
      const cInfo = COLOR_MAP[g.color] || COLOR_MAP.white;
      ctx.save();
      ctx.translate(g.x, g.y);

      // Octagonal brass gate frame
      ctx.fillStyle = g.open
        ? cInfo.glow.replace(/0\.\d+/, "0.22")
        : g.primed
          ? "rgba(250, 204, 21, 0.16)"
          : g.blocked
            ? "rgba(244, 63, 94, 0.16)"
            : "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = g.blocked ? "#fb7185" : g.open ? cInfo.hex : g.primed ? "#facc15" : "#d4a853";
      ctx.lineWidth = g.open || g.primed ? 2.8 : 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = Math.cos(a) * GATE_RADIUS;
        const py = Math.sin(a) * GATE_RADIUS;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner gate aperture bars (animated pulse when open or primed)
      ctx.strokeStyle = cInfo.hex;
      ctx.lineWidth = 2;
      if (g.open) {
        const pulseR = GATE_RADIUS - 7 + Math.sin(animTime * 6) * 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = cInfo.glow;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, GATE_RADIUS + 5 + Math.sin(animTime * 5) * 2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (g.primed) {
        ctx.save();
        ctx.rotate(animTime * 1.5);
        ctx.strokeStyle = "#facc15";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, GATE_RADIUS - 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.moveTo(-8, -8);
        ctx.lineTo(8, 8);
        ctx.moveTo(8, -8);
        ctx.lineTo(-8, 8);
        ctx.stroke();
      }

      ctx.fillStyle = g.open ? "#f8fafc" : g.primed ? "#fde047" : "#cbd5e1";
      ctx.font = "700 9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(g.primed && !g.open ? `${g.label} (SYNC)` : (g.label || g.element), 0, GATE_RADIUS + 13);

      ctx.restore();
    }
  }

  function drawElementLocks() {
    for (const lock of state.elementLocks) {
      const cInfo = COLOR_MAP[lock.color] || COLOR_MAP.white;
      const isMismatch = Boolean(lock.mismatchColor) && !lock.locked;
      ctx.save();
      ctx.translate(lock.x, lock.y);

      // Outer antique brass indicator ring
      ctx.strokeStyle = isMismatch
        ? "rgba(244, 63, 94, 0.85)"
        : lock.locked
          ? "rgba(212, 168, 83, 0.9)"
          : "rgba(212, 168, 83, 0.35)";
      ctx.lineWidth = isMismatch ? 2.2 : 1.5;
      ctx.setLineDash(lock.locked ? [] : [4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, LOCK_RADIUS + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (lock.locked) {
        const pulse = LOCK_RADIUS + 11 + Math.sin(animTime * 5) * 3;
        ctx.strokeStyle = cInfo.glow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = lock.locked ? cInfo.glow : isMismatch ? "rgba(244, 63, 94, 0.16)" : "#0f172a";
      ctx.strokeStyle = cInfo.hex;
      ctx.lineWidth = lock.locked ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, LOCK_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cInfo.hex;
      ctx.beginPath();
      ctx.arc(0, 0, lock.locked ? 10 : 6, 0, Math.PI * 2);
      ctx.fill();

      // Mini absorption pattern barcode inside lock badge
      const pattern = lock.pattern || [0.5];
      const bw = 34;
      const bh = 8;
      const bx = -bw / 2;
      const by = LOCK_RADIUS + 8;
      ctx.fillStyle = "rgba(5, 8, 17, 0.85)";
      ctx.strokeStyle = lock.locked ? cInfo.hex : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      for (const pos of pattern) {
        const px = bx + 2 + pos * (bw - 4);
        ctx.strokeStyle = lock.locked ? cInfo.hex : "rgba(226, 232, 240, 0.65)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, by + 1);
        ctx.lineTo(px, by + bh - 1);
        ctx.stroke();
      }

      ctx.fillStyle = isMismatch ? "#fda4af" : lock.locked ? "#f8fafc" : "#cbd5e1";
      ctx.font = "600 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        isMismatch
          ? `⚠ ${lock.element} (Wrong Line)`
          : lock.locked
            ? `✓ ${lock.element} LOCKED`
            : `${lock.element} · ${cInfo.label}`,
        0,
        LOCK_RADIUS + 30
      );

      ctx.restore();
    }
  }

  // =========================================================================
  // MAIN SIMULATION LOOP
  // =========================================================================
  let uiTickAcc = 0;

  function loop(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;

    if (state) {
      if (!state.paused && !state.failed && !isMenuOpen()) {
        animTime += dt;
        TimerSystem.update(state, dt);
        TideCycleSystem.update(state, dt);
        PlanetaryArmSystem.update(state, dt);
        EpicycleSystem.update(state, dt);
      }

      MenuBackgroundSystem.draw(now / 1000);

      SpectroscopeSystem.update(state);
      for (const m of state.mirrors) m.displayAngle = shortestAngleStep(m.displayAngle, m.angle);
      for (const p of state.prisms) p.displayAngle = shortestAngleStep(p.displayAngle, p.angle);

      const solvedNow = OpticsEngine.recompute(state);
      if (solvedNow && !state.won) {
        checkVictory();
      }

      uiTickAcc += dt;
      if (uiTickAcc >= 0.12) {
        uiTickAcc = 0;
        updateUI();
      }

      drawScene();
    }

    requestAnimationFrame(loop);
  }

  // =========================================================================
  // 8. INPUT CONTROLLER (PLAY CONTROLS + MOUSE DRAG + ANGLE SNAPPING)
  // =========================================================================
  const InputController = {
    dragState: null,

    unwrapNear(rawDeg, refDeg) {
      let a = rawDeg;
      while (a - refDeg > 180) a -= 360;
      while (a - refDeg < -180) a += 360;
      return a;
    },

    rotateHit(hit, dir) {
      if (!hit || state.won || state.failed) return;
      if (hit.kind === "spectroscope") {
        SpectroscopeSystem.rotate(state, dir);
      } else if (hit.kind === "arm") {
        PlanetaryArmSystem.rotateArm(state, hit.node, dir);
      } else if (hit.kind === "epicycle") {
        EpicycleSystem.rotateEpicycle(state, hit.node, dir);
      } else {
        hit.node.angle = normalizeDeg(hit.node.angle + dir * 45);
        state.moves += 1;
        SoundSystem.playRotate();
      }
      OpticsEngine.recompute(state);
      checkVictory();
      evaluateMovePenaltyAndLimits();
      updateUI();
    },

    rotateArmByArrow(dir, useSecondary = false) {
      if (!state || state.won || state.failed) return;
      const rotArm = state.planetaryArms.find((a) => a.rotatable);
      const rotEpis = state.epicycles.filter((e) => e.rotatable);
      let changed = false;
      if (rotEpis.length && !rotArm) {
        const idx = useSecondary && rotEpis.length > 1 ? 1 : (state.activeEpicycleIdx % rotEpis.length);
        changed = EpicycleSystem.rotateEpicycle(state, rotEpis[idx], dir);
      } else if (rotArm) {
        changed = PlanetaryArmSystem.rotateArm(state, rotArm, dir);
      } else {
        changed = SpectroscopeSystem.rotate(state, dir);
      }
      if (changed) {
        OpticsEngine.recompute(state);
        checkVictory();
        evaluateMovePenaltyAndLimits();
        updateUI();
      }
    },

    bind() {
      dom.canvas.addEventListener("pointermove", (e) => {
        if (!state) return;
        const pt = clientToLogical(e.clientX, e.clientY);

        if (this.dragState) {
          const { hit } = this.dragState;
          const center =
            hit.kind === "arm"
              ? state.level.orreryCenter
              : hit.kind === "epicycle"
                ? EpicycleSystem.getWorldPos(state, hit.node, true).parentPos
                : hit.node;
          const dist = Math.hypot(pt.x - center.x, pt.y - center.y);
          if (dist > 14) {
            const rawDeg = (Math.atan2(pt.y - center.y, pt.x - center.x) * 180) / Math.PI;
            const unwrapped = this.unwrapNear(rawDeg, hit.node.angle);
            let changed = false;
            if (hit.kind === "arm") {
              changed = PlanetaryArmSystem.setArmAngle(state, hit.node, unwrapped);
            } else if (hit.kind === "epicycle") {
              changed = EpicycleSystem.setEpicycleAngle(state, hit.node, unwrapped);
            } else if (hit.kind === "spectroscope") {
              changed = SpectroscopeSystem.setAngle(state, unwrapped);
            }
            if (changed) {
              this.dragState.moved = true;
              OpticsEngine.recompute(state);
              updateUI();
              checkVictory();
            }
          }
          return;
        }

        hoveredNode = findInteractiveNode(pt.x, pt.y);
        dom.canvas.style.cursor = hoveredNode ? "pointer" : "default";
      });

      dom.canvas.addEventListener("pointerdown", (e) => {
        if (!state || e.button === 2) return;
        const pt = clientToLogical(e.clientX, e.clientY);
        const hit = findInteractiveNode(pt.x, pt.y);
        if (!hit) return;

        if (hit.kind === "arm" || hit.kind === "epicycle" || hit.kind === "spectroscope") {
          this.dragState = { hit, moved: false, shift: e.shiftKey };
        } else {
          this.rotateHit(hit, e.shiftKey ? -1 : 1);
        }
      });

      dom.canvas.addEventListener("wheel", (e) => {
        if (!state || state.won) return;
        const pt = clientToLogical(e.clientX, e.clientY);
        const hit = findInteractiveNode(pt.x, pt.y);
        if (hit) {
          e.preventDefault();
          this.rotateHit(hit, e.deltaY > 0 ? 1 : -1);
        }
      }, { passive: false });

      window.addEventListener("pointerup", () => {
        if (!this.dragState) return;
        const { hit, moved, shift } = this.dragState;
        this.dragState = null;
        if (!moved) {
          this.rotateHit(hit, shift ? -1 : 1);
        }
      });

      dom.canvas.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        if (!state) return;
        const pt = clientToLogical(e.clientX, e.clientY);
        const hit = findInteractiveNode(pt.x, pt.y);
        if (hit) this.rotateHit(hit, -1);
      });

      dom.btnSpecCcw.addEventListener("click", () => {
        if (SpectroscopeSystem.rotate(state, -1)) {
          OpticsEngine.recompute(state);
          updateUI();
          checkVictory();
        }
      });

      dom.btnSpecCw.addEventListener("click", () => {
        if (SpectroscopeSystem.rotate(state, 1)) {
          OpticsEngine.recompute(state);
          updateUI();
          checkVictory();
        }
      });

      dom.btnArmCcw.addEventListener("click", () => {
        if (PlanetaryArmSystem.stepRotatableArm(state, 0, -1)) {
          OpticsEngine.recompute(state);
          checkVictory();
          evaluateMovePenaltyAndLimits();
          updateUI();
        }
      });

      dom.btnArmCw.addEventListener("click", () => {
        if (PlanetaryArmSystem.stepRotatableArm(state, 0, 1)) {
          OpticsEngine.recompute(state);
          checkVictory();
          evaluateMovePenaltyAndLimits();
          updateUI();
        }
      });

      dom.btnArm2Ccw.addEventListener("click", () => {
        if (PlanetaryArmSystem.stepRotatableArm(state, 1, -1)) {
          OpticsEngine.recompute(state);
          checkVictory();
          evaluateMovePenaltyAndLimits();
          updateUI();
        }
      });

      dom.btnArm2Cw.addEventListener("click", () => {
        if (PlanetaryArmSystem.stepRotatableArm(state, 1, 1)) {
          OpticsEngine.recompute(state);
          checkVictory();
          evaluateMovePenaltyAndLimits();
          updateUI();
        }
      });

      dom.btnPause.addEventListener("click", () => {
        if (!state || state.won) return;
        state.paused = !state.paused;
        updateUI();
      });

      dom.btnPrev.addEventListener("click", () => loadLevel(ProgressionSystem.currentLevelIdx - 1));
      dom.btnNext.addEventListener("click", () => loadLevel(ProgressionSystem.currentLevelIdx + 1));
      dom.btnReset.addEventListener("click", () => restartCurrentLevel());

      dom.btnLevels.addEventListener("click", () => {
        renderLevelsGrid();
        dom.levelsModal.classList.remove("hidden");
      });
      dom.btnCloseLevels.addEventListener("click", () => dom.levelsModal.classList.add("hidden"));

      dom.btnHelp.addEventListener("click", () => dom.helpModal.classList.remove("hidden"));
      dom.btnCloseHelp.addEventListener("click", () => dom.helpModal.classList.add("hidden"));
      dom.btnStartPlaying.addEventListener("click", () => dom.helpModal.classList.add("hidden"));

      dom.btnReplay.addEventListener("click", () => restartCurrentLevel());
      dom.btnNextSector.addEventListener("click", () => {
        const nextIdx = (ProgressionSystem.currentLevelIdx + 1) % LEVELS.length;
        loadLevel(nextIdx);
      });
      dom.btnFailRetry.addEventListener("click", () => restartCurrentLevel());
      dom.btnFailMenu.addEventListener("click", () => {
        dom.failModal.classList.add("hidden");
        openMainMenu();
      });

      // Main Menu & Sound & Credits bindings
      dom.btnMenuStart.addEventListener("click", () => {
        closeMainMenu();
        loadLevel(0);
      });
      dom.btnMenuLevels.addEventListener("click", () => {
        renderLevelsGrid();
        dom.levelsModal.classList.remove("hidden");
      });
      dom.btnMenuHelp.addEventListener("click", () => dom.helpModal.classList.remove("hidden"));
      dom.btnMenuSound.addEventListener("click", () => SoundSystem.toggle());
      dom.btnHudSound.addEventListener("click", () => SoundSystem.toggle());
      dom.btnMenuHome.addEventListener("click", () => openMainMenu());

      dom.btnMenuCredits.addEventListener("click", () => dom.creditsModal.classList.remove("hidden"));
      dom.btnCloseCredits.addEventListener("click", () => dom.creditsModal.classList.add("hidden"));
      dom.btnCloseCreditsOk.addEventListener("click", () => dom.creditsModal.classList.add("hidden"));

      // Tutorial controls
      dom.btnTutorial.addEventListener("click", () => TutorialSystem.toggle());
      dom.btnTutClose.addEventListener("click", () => {
        TutorialSystem.visible = false;
        TutorialSystem.render();
      });
      dom.btnTutPrev.addEventListener("click", () => TutorialSystem.prev());
      dom.btnTutNext.addEventListener("click", () => TutorialSystem.next());

      window.addEventListener("keydown", (e) => {
        if (!state) return;
        const k = e.key.toLowerCase();
        if (k === "r") {
          restartCurrentLevel();
        } else if (k === "q") {
          if (SpectroscopeSystem.rotate(state, -1)) {
            OpticsEngine.recompute(state);
            updateUI();
            checkVictory();
          }
        } else if (k === "e") {
          if (SpectroscopeSystem.rotate(state, 1)) {
            OpticsEngine.recompute(state);
            updateUI();
            checkVictory();
          }
        } else if (k === "a") {
          const idx = e.shiftKey ? 1 : 0;
          if (PlanetaryArmSystem.stepRotatableArm(state, idx, -1)) {
            OpticsEngine.recompute(state);
            checkVictory();
            evaluateMovePenaltyAndLimits();
            updateUI();
          }
        } else if (k === "d") {
          const idx = e.shiftKey ? 1 : 0;
          if (PlanetaryArmSystem.stepRotatableArm(state, idx, 1)) {
            OpticsEngine.recompute(state);
            checkVictory();
            evaluateMovePenaltyAndLimits();
            updateUI();
          }
        } else if (k === "j") {
          if (PlanetaryArmSystem.stepRotatableArm(state, 1, -1)) {
            OpticsEngine.recompute(state);
            checkVictory();
            evaluateMovePenaltyAndLimits();
            updateUI();
          }
        } else if (k === "l") {
          if (PlanetaryArmSystem.stepRotatableArm(state, 1, 1)) {
            OpticsEngine.recompute(state);
            checkVictory();
            evaluateMovePenaltyAndLimits();
            updateUI();
          }
        } else if (e.code === "Space") {
          e.preventDefault();
          if (!state.won) {
            state.paused = !state.paused;
            updateUI();
          }
        } else if (e.key === "Escape") {
          dom.levelsModal.classList.add("hidden");
          dom.helpModal.classList.add("hidden");
          dom.creditsModal.classList.add("hidden");
        } else if (e.key === "Tab") {
          const rotEpis = state.epicycles.filter((ep) => ep.rotatable);
          if (rotEpis.length > 1) {
            e.preventDefault();
            state.activeEpicycleIdx = (state.activeEpicycleIdx + 1) % rotEpis.length;
          }
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.rotateArmByArrow(-1, e.shiftKey);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          this.rotateArmByArrow(1, e.shiftKey);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (SpectroscopeSystem.rotate(state, 1)) {
            OpticsEngine.recompute(state);
            updateUI();
            checkVictory();
          }
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          if (SpectroscopeSystem.rotate(state, -1)) {
            OpticsEngine.recompute(state);
            updateUI();
            checkVictory();
          }
        } else if (e.key === "[" && ProgressionSystem.currentLevelIdx > 0) {
          loadLevel(ProgressionSystem.currentLevelIdx - 1);
        } else if (e.key === "]" && ProgressionSystem.currentLevelIdx < LEVELS.length - 1) {
          loadLevel(ProgressionSystem.currentLevelIdx + 1);
        }
      });
    }
  };

  // Boot
  const ro = new ResizeObserver(() => {
    resizeCanvas();
    MenuBackgroundSystem.resize();
  });
  ro.observe(dom.canvasContainer);
  window.addEventListener("resize", () => {
    resizeCanvas();
    MenuBackgroundSystem.resize();
  });

  ProgressionSystem.loadStorage();
  SoundSystem.syncButtons();
  InputController.bind();
  resizeCanvas();
  MenuBackgroundSystem.resize();
  loadLevel(0);
  requestAnimationFrame(loop);
})();
