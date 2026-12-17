/**
 * G1287: Orrery Spectroscope - 5-Level Declarative Configuration
 * Logical coordinate space: 1000 x 600 (center at 500, 300)
 *
 * Each level is purely data-driven and consumed by the reusable subsystems
 * in game.js (SpectroscopeSystem, PlanetaryArmSystem, EpicycleSystem,
 * TideCycleSystem, SpectrumMatcher, TimerSystem, ScoringSystem).
 */
window.ORRERY_LEVELS = [
  {
    id: 1,
    name: "Sector 01: Collimator Alignment",
    subtitle: "Rotate the Spectroscope (Q/E) and align the mirror to lock Hydrogen-Alpha.",
    par: 2,
    baseScore: 1000,
    timeLimitSec: 90,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [110, 185, 260],
    spectroscope: {
      x: 180,
      y: 300,
      angle: 315,
      stepDeg: 45,
      rotatable: true,
      color: "white"
    },
    planetaryArms: [],
    epicycles: [],
    tideCycles: { enabled: false },
    mirrors: [
      { x: 500, y: 300, angle: 0, rotatable: true }
    ],
    prisms: [],
    filters: [],
    blockers: [],
    absorptionSpectrum: {
      bands: ["white"]
    },
    elementLocks: [
      { id: "lock-h", x: 500, y: 490, element: "H-α", color: "white", wavelengthNm: 656, label: "Hydrogen (Full)" }
    ]
  },
  {
    id: 2,
    name: "Sector 02: Planetary Arm",
    subtitle: "Step the Planetary Arm (A/D) to clear the Umbra moon, then route around the core.",
    par: 3,
    baseScore: 1250,
    timeLimitSec: 120,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [95, 180, 260],
    spectroscope: {
      x: 140,
      y: 300,
      angle: 0,
      stepDeg: 45,
      rotatable: true,
      color: "white"
    },
    planetaryArms: [
      {
        id: "arm-alpha",
        radius: 180,
        angle: 180,
        stepDeg: 45,
        speedDegPerSec: 0,
        rotatable: true,
        tidal: false,
        mount: { type: "blocker", radius: 28, label: "Umbra" }
      }
    ],
    epicycles: [],
    tideCycles: { enabled: false },
    mirrors: [
      { x: 500, y: 300, angle: 0, rotatable: true },
      { x: 500, y: 130, angle: 90, rotatable: true }
    ],
    prisms: [],
    filters: [],
    blockers: [],
    absorptionSpectrum: {
      bands: ["white"]
    },
    elementLocks: [
      { id: "lock-o", x: 760, y: 130, element: "O-III", color: "white", wavelengthNm: 500, label: "Oxygen (Full)" }
    ]
  },
  {
    id: 3,
    name: "Sector 03: Chromatic Epicycle",
    subtitle: "Disperse white light through the prism while timing the moving epicycle moon.",
    par: 2,
    baseScore: 1500,
    timeLimitSec: 150,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [110, 160, 250],
    spectroscope: {
      x: 140,
      y: 300,
      angle: 0,
      stepDeg: 45,
      rotatable: true,
      color: "white"
    },
    planetaryArms: [
      {
        id: "arm-beta",
        radius: 160,
        angle: 0,
        stepDeg: 45,
        speedDegPerSec: 14,
        rotatable: false,
        tidal: false,
        mount: { type: "node", radius: 11, label: "Deferent" }
      }
    ],
    epicycles: [
      {
        id: "epi-1",
        parentArmId: "arm-beta",
        radius: 55,
        angle: 0,
        speedDegPerSec: 48,
        body: { type: "blocker", radius: 22, label: "Epicycle" }
      }
    ],
    tideCycles: { enabled: false },
    mirrors: [],
    prisms: [
      { x: 380, y: 300, angle: 270, rotatable: true }
    ],
    filters: [],
    blockers: [],
    absorptionSpectrum: {
      bands: ["red", "green", "blue"]
    },
    elementLocks: [
      { id: "lock-fe", x: 580, y: 100, element: "Fe-I", color: "red", wavelengthNm: 656, label: "656nm Red" },
      { id: "lock-mg", x: 740, y: 300, element: "Mg-I", color: "green", wavelengthNm: 532, label: "532nm Green" },
      { id: "lock-he", x: 580, y: 500, element: "He-I", color: "blue", wavelengthNm: 450, label: "450nm Blue" }
    ]
  },
  {
    id: 4,
    name: "Sector 04: Tidal Resonance",
    subtitle: "Account for the gravitational Tide Cycle as you align the prism, filter, and mirror.",
    par: 3,
    baseScore: 1750,
    timeLimitSec: 160,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [115, 240],
    spectroscope: {
      x: 140,
      y: 300,
      angle: 0,
      stepDeg: 45,
      rotatable: true,
      color: "white"
    },
    planetaryArms: [
      {
        id: "arm-tide",
        radius: 165,
        angle: 180,
        stepDeg: 45,
        speedDegPerSec: 0,
        rotatable: true,
        tidal: true,
        mount: { type: "blocker", radius: 24, label: "Tidal Moon" }
      }
    ],
    epicycles: [],
    tideCycles: {
      enabled: true,
      periodSec: 10,
      minScale: 0.78,
      maxScale: 1.22,
      phaseOffset: 0
    },
    mirrors: [
      { x: 640, y: 480, angle: 45, rotatable: true }
    ],
    prisms: [
      { x: 460, y: 300, angle: 315, rotatable: true }
    ],
    filters: [
      { x: 720, y: 400, color: "blue" }
    ],
    blockers: [],
    absorptionSpectrum: {
      bands: ["red", "blue"]
    },
    elementLocks: [
      { id: "lock-h4", x: 640, y: 120, element: "H-α", color: "red", wavelengthNm: 656, label: "656nm Red" },
      { id: "lock-he4", x: 800, y: 320, element: "He-II", color: "blue", wavelengthNm: 450, label: "450nm Blue" }
    ]
  },
  {
    id: 5,
    name: "Sector 05: Grand Orrery",
    subtitle: "Master every subsystem—Spectroscope, Planetary Arm, Epicycle, Tide Cycle, and Prism.",
    par: 5,
    baseScore: 2200,
    timeLimitSec: 180,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [170, 255],
    spectroscope: {
      x: 140,
      y: 160,
      angle: 315,
      stepDeg: 45,
      rotatable: true,
      color: "white"
    },
    planetaryArms: [
      {
        id: "arm-grand",
        radius: 120,
        angle: 180,
        stepDeg: 45,
        speedDegPerSec: 0,
        rotatable: true,
        tidal: true,
        mount: { type: "blocker", radius: 22, label: "Phobos" }
      }
    ],
    epicycles: [
      {
        id: "epi-grand",
        parentArmId: "arm-grand",
        radius: 42,
        angle: 90,
        speedDegPerSec: 36,
        body: { type: "blocker", radius: 14, label: "Deimos" }
      }
    ],
    tideCycles: {
      enabled: true,
      periodSec: 12,
      minScale: 0.85,
      maxScale: 1.15,
      phaseOffset: 1.2
    },
    mirrors: [
      { x: 360, y: 160, angle: 0, rotatable: true },
      { x: 560, y: 340, angle: 0, rotatable: true }
    ],
    prisms: [
      { x: 360, y: 340, angle: 315, rotatable: true }
    ],
    filters: [
      { x: 420, y: 400, color: "blue" }
    ],
    blockers: [],
    absorptionSpectrum: {
      bands: ["red", "green", "blue"]
    },
    elementLocks: [
      { id: "lock-fe5", x: 560, y: 140, element: "Fe-XIV", color: "red", wavelengthNm: 656, label: "656nm Red" },
      { id: "lock-o5", x: 560, y: 500, element: "O-III", color: "green", wavelengthNm: 532, label: "532nm Green" },
      { id: "lock-he5", x: 480, y: 460, element: "He-I", color: "blue", wavelengthNm: 450, label: "450nm Blue" }
    ]
  }
];
