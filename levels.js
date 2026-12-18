/**
 * G1287: Orrery Spectroscope - 5-Level Declarative Configuration
 * Logical coordinate space: 1000 x 600 (center at 500, 300)
 *
 * Four Elemental Lock Types:
 * 1. Hydrogen - Red    (656nm)
 * 2. Helium   - Yellow (587nm)
 * 3. Oxygen   - Blue   (486nm)
 * 4. Carbon   - Green  (517nm)
 */
window.ORRERY_LEVELS = [
  {
    id: 1,
    name: "Sector 01: Collimator Alignment",
    subtitle: "Rotate the central Spectroscope (Q/E) and align the mirror to lock Hydrogen (Red).",
    par: 2,
    maxAttempts: 8,
    energyPenalty: 15,
    baseScore: 1000,
    timeLimitSec: 90,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [95, 165, 235],
    spectroscope: {
      x: 500,
      y: 300,
      angle: -45,
      stepDeg: 45,
      minAngle: -90,
      maxAngle: 90,
      targetAngles: [0],
      rotatable: true,
      color: "white"
    },
    planetaryArms: [],
    epicycles: [],
    tideCycles: { enabled: false },
    mirrors: [
      { x: 700, y: 300, angle: 0, rotatable: true }
    ],
    prisms: [],
    filters: [
      { x: 600, y: 300, color: "red" }
    ],
    blockers: [],
    absorptionSpectrum: {
      bands: ["red"]
    },
    elementLocks: [
      { id: "lock-h", x: 700, y: 475, element: "Hydrogen", color: "red", wavelengthNm: 656, label: "Hydrogen (Red)", pattern: [0.12, 0.22, 0.78] }
    ]
  },
  {
    id: 2,
    name: "Sector 02: Retrograde Gauntlet",
    subtitle: "High-pressure finale: time the retrograde planetary arms to lock Carbon (Green) and Hydrogen (Red) before time runs out!",
    par: 3,
    maxAttempts: 8,
    energyPenalty: 20,
    baseScore: 1600,
    timeLimitSec: 75,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [115, 185, 255],
    spectroscope: {
      x: 500,
      y: 300,
      angle: -45,
      stepDeg: 45,
      minAngle: -90,
      maxAngle: 90,
      targetAngles: [0],
      rotatable: true,
      color: "white"
    },
    planetaryArms: [
      {
        id: "arm-retro",
        radius: 115,
        angle: 120,
        stepDeg: 45,
        speedDegPerSec: -34,
        reversePeriodSec: 4.5,
        rotatable: false,
        tidal: false,
        retrograde: true,
        mount: { type: "blocker", radius: 22, label: "Phobos" }
      },
      {
        id: "arm-pro",
        radius: 185,
        angle: 300,
        stepDeg: 45,
        speedDegPerSec: 22,
        reversePeriodSec: 6,
        rotatable: false,
        tidal: false,
        mount: { type: "blocker", radius: 24, label: "Deimos" }
      }
    ],
    epicycles: [
      {
        id: "epi-retro",
        parentArmId: "arm-pro",
        radius: 46,
        angle: 90,
        stepDeg: 45,
        rotatable: true,
        speedDegPerSec: -48,
        retrograde: true,
        body: { type: "blocker", radius: 15, label: "Nyx ↺" }
      }
    ],
    tideCycles: { enabled: false },
    mirrors: [
      { x: 760, y: 300, angle: 0, rotatable: true }
    ],
    prisms: [
      { x: 760, y: 150, angle: 90, rotatable: true }
    ],
    filters: [],
    blockers: [],
    absorptionSpectrum: {
      bands: ["green", "red"]
    },
    elementLocks: [
      { id: "lock-c2", x: 240, y: 150, element: "Carbon", color: "green", wavelengthNm: 517, label: "Carbon (Green)", pattern: [0.48, 0.57, 0.66] },
      { id: "lock-h2", x: 440, y: 470, element: "Hydrogen", color: "red", wavelengthNm: 656, label: "Hydrogen (Red)", pattern: [0.12, 0.22, 0.78] }
    ]
  },
  {
    id: 3,
    name: "Sector 03: Dual Spectrum Laboratory",
    subtitle: "Control two independent epicycle arms and route dispersed wavelengths through the Elemental Gates.",
    par: 2,
    maxAttempts: 7,
    energyPenalty: 22,
    baseScore: 1850,
    timeLimitSec: 65,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [100, 175, 245],
    spectroscope: {
      x: 500,
      y: 300,
      angle: 0,
      stepDeg: 45,
      minAngle: -45,
      maxAngle: 45,
      targetAngles: [0],
      rotatable: true,
      color: "white",
      dualBeams: [
        { id: "beam-alpha", label: "BEAM α", angleOffset: 0, color: "white", pattern: [0.12, 0.22, 0.48, 0.66] },
        { id: "beam-beta", label: "BEAM β", angleOffset: 45, color: "blue", pattern: [0.58, 0.80, 0.90] }
      ]
    },
    planetaryArms: [
      {
        id: "arm-lab-a",
        radius: 175,
        angle: 315,
        stepDeg: 45,
        speedDegPerSec: 0,
        rotatable: true,
        tidal: false,
        mount: { type: "node", radius: 13, label: "Arm 1" }
      },
      {
        id: "arm-lab-b",
        radius: 175,
        angle: 45,
        stepDeg: 45,
        speedDegPerSec: 0,
        rotatable: true,
        tidal: false,
        retrograde: true,
        mount: { type: "node", radius: 13, label: "Arm 2" }
      }
    ],
    epicycles: [
      {
        id: "epi-lab-a",
        parentArmId: "arm-lab-a",
        radius: 44,
        angle: 0,
        stepDeg: 45,
        rotatable: true,
        speedDegPerSec: 42,
        body: { type: "blocker", radius: 18, label: "Epicycle A" }
      },
      {
        id: "epi-lab-b",
        parentArmId: "arm-lab-b",
        radius: 44,
        angle: 180,
        stepDeg: 45,
        rotatable: true,
        speedDegPerSec: -46,
        body: { type: "blocker", radius: 18, label: "Epicycle B" }
      }
    ],
    tideCycles: { enabled: false },
    mirrors: [],
    prisms: [
      { x: 640, y: 300, angle: 270, rotatable: true }
    ],
    filters: [],
    gates: [
      { id: "gate-h", x: 725, y: 215, color: "red", element: "Hydrogen", label: "H-Gate" },
      { id: "gate-o", x: 625, y: 425, color: "blue", element: "Oxygen", label: "O-Gate" }
    ],
    blockers: [],
    absorptionSpectrum: {
      bands: ["red", "green", "blue"]
    },
    elementLocks: [
      { id: "lock-h3", x: 815, y: 125, element: "Hydrogen", color: "red", wavelengthNm: 656, label: "Hydrogen (Red)", pattern: [0.12, 0.22, 0.78] },
      { id: "lock-c3", x: 845, y: 300, element: "Carbon", color: "green", wavelengthNm: 517, label: "Carbon (Green)", pattern: [0.48, 0.57, 0.66] },
      { id: "lock-o3", x: 700, y: 500, element: "Oxygen", color: "blue", wavelengthNm: 486, label: "Oxygen (Blue)", pattern: [0.58, 0.80, 0.90] }
    ]
  },
  {
    id: 4,
    name: "Sector 04: Tidal Resonance",
    subtitle: "Account for the Tide Cycle and align Hydrogen (Red) and Helium (Yellow).",
    par: 2,
    maxAttempts: 7,
    energyPenalty: 25,
    baseScore: 1750,
    timeLimitSec: 65,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [110, 210],
    spectroscope: {
      x: 500,
      y: 300,
      angle: 180,
      stepDeg: 45,
      minAngle: 90,
      maxAngle: 270,
      targetAngles: [180],
      rotatable: true,
      color: "white"
    },
    planetaryArms: [
      {
        id: "arm-tide",
        radius: 115,
        angle: 180,
        stepDeg: 45,
        minAngle: 90,
        maxAngle: 270,
        targetAngles: [135, 225],
        speedDegPerSec: 0,
        rotatable: true,
        tidal: true,
        mount: { type: "blocker", radius: 22, label: "Tidal Moon" }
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
    mirrors: [],
    prisms: [
      { x: 320, y: 300, angle: 135, rotatable: true }
    ],
    filters: [
      { x: 320, y: 215, color: "yellow" }
    ],
    blockers: [],
    absorptionSpectrum: {
      bands: ["red", "yellow"]
    },
    elementLocks: [
      { id: "lock-h4", x: 180, y: 440, element: "Hydrogen", color: "red", wavelengthNm: 656, label: "Hydrogen (Red)", pattern: [0.12, 0.22, 0.78] },
      { id: "lock-he4", x: 320, y: 130, element: "Helium", color: "yellow", wavelengthNm: 587, label: "Helium (Yellow)", pattern: [0.34, 0.42, 0.68] }
    ]
  },
  {
    id: 5,
    name: "Sector 05: Grand Orrery",
    subtitle: "Lock all four elements simultaneously: Hydrogen, Helium, Oxygen, and Carbon.",
    par: 5,
    maxAttempts: 8,
    energyPenalty: 25,
    baseScore: 2200,
    timeLimitSec: 60,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [155, 235],
    spectroscope: {
      x: 500,
      y: 300,
      angle: 225,
      stepDeg: 45,
      minAngle: 180,
      maxAngle: 315,
      targetAngles: [270],
      rotatable: true,
      color: "white"
    },
    planetaryArms: [
      {
        id: "arm-grand",
        radius: 95,
        angle: 270,
        stepDeg: 45,
        minAngle: 180,
        maxAngle: 360,
        targetAngles: [225, 315],
        speedDegPerSec: 0,
        rotatable: true,
        tidal: true,
        mount: { type: "blocker", radius: 20, label: "Phobos" }
      }
    ],
    epicycles: [
      {
        id: "epi-grand",
        parentArmId: "arm-grand",
        radius: 38,
        angle: 90,
        stepDeg: 45,
        rotatable: true,
        speedDegPerSec: 36,
        body: { type: "blocker", radius: 13, label: "Deimos" }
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
      { x: 500, y: 130, angle: 0, rotatable: true },
      { x: 300, y: 440, angle: 0, rotatable: true }
    ],
    prisms: [
      { x: 300, y: 130, angle: 45, rotatable: true }
    ],
    filters: [
      { x: 230, y: 200, color: "blue" }
    ],
    blockers: [],
    absorptionSpectrum: {
      bands: ["red", "yellow", "green", "blue"]
    },
    elementLocks: [
      { id: "lock-h5", x: 410, y: 240, element: "Hydrogen", color: "red", wavelengthNm: 656, label: "Hydrogen (Red)", pattern: [0.12, 0.22, 0.78] },
      { id: "lock-he5", x: 150, y: 130, element: "Helium", color: "yellow", wavelengthNm: 587, label: "Helium (Yellow)", pattern: [0.34, 0.42, 0.68] },
      { id: "lock-c5", x: 500, y: 440, element: "Carbon", color: "green", wavelengthNm: 517, label: "Carbon (Green)", pattern: [0.48, 0.57, 0.66] },
      { id: "lock-o5", x: 160, y: 270, element: "Oxygen", color: "blue", wavelengthNm: 486, label: "Oxygen (Blue)", pattern: [0.58, 0.80, 0.90] }
    ]
  }
];
