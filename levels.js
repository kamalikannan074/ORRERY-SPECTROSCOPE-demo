/**
 * G1287: Orrery Spectroscope - 5-Level Declarative Configuration
 * Logical coordinate space: 1000 x 600 (center at 500, 300)
 * All interactive nodes and labels are kept within safe playable bounds
 * (x: 120..880, y: 100..500).
 */
window.ORRERY_LEVELS = [
  {
    id: 1,
    name: "Sector 01: Collimator Alignment",
    subtitle: "Rotate the central Spectroscope (Q/E) and align the mirror to lock Hydrogen-Alpha.",
    par: 2,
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
    filters: [],
    blockers: [],
    absorptionSpectrum: {
      bands: ["white"]
    },
    elementLocks: [
      { id: "lock-h", x: 700, y: 475, element: "H-α", color: "white", wavelengthNm: 656, label: "Hydrogen" }
    ]
  },
  {
    id: 2,
    name: "Sector 02: Planetary Arm",
    subtitle: "Step the Planetary Arm (A/D) to clear the Umbra moon, then route light to Oxygen-III.",
    par: 3,
    baseScore: 1250,
    timeLimitSec: 120,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [85, 165, 240],
    spectroscope: {
      x: 500,
      y: 300,
      angle: 0,
      stepDeg: 45,
      minAngle: -90,
      maxAngle: 90,
      targetAngles: [0],
      rotatable: true,
      color: "white"
    },
    planetaryArms: [
      {
        id: "arm-alpha",
        radius: 130,
        angle: 0,
        stepDeg: 45,
        minAngle: -90,
        maxAngle: 90,
        targetAngles: [45, -45],
        speedDegPerSec: 0,
        rotatable: true,
        tidal: false,
        mount: { type: "blocker", radius: 26, label: "Umbra" }
      }
    ],
    epicycles: [],
    tideCycles: { enabled: false },
    mirrors: [
      { x: 760, y: 300, angle: 0, rotatable: true },
      { x: 760, y: 125, angle: 0, rotatable: true }
    ],
    prisms: [],
    filters: [],
    blockers: [],
    absorptionSpectrum: {
      bands: ["white"]
    },
    elementLocks: [
      { id: "lock-o", x: 240, y: 125, element: "O-III", color: "white", wavelengthNm: 500, label: "Oxygen" }
    ]
  },
  {
    id: 3,
    name: "Sector 03: Chromatic Epicycle",
    subtitle: "Disperse central starlight through the prism while timing the orbiting epicycle moon.",
    par: 2,
    baseScore: 1500,
    timeLimitSec: 150,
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
      color: "white"
    },
    planetaryArms: [
      {
        id: "arm-beta",
        radius: 210,
        angle: 180,
        stepDeg: 45,
        speedDegPerSec: 16,
        rotatable: false,
        tidal: false,
        mount: { type: "node", radius: 11, label: "Deferent" }
      }
    ],
    epicycles: [
      {
        id: "epi-1",
        parentArmId: "arm-beta",
        radius: 48,
        angle: 0,
        speedDegPerSec: 48,
        body: { type: "blocker", radius: 20, label: "Epicycle" }
      }
    ],
    tideCycles: { enabled: false },
    mirrors: [],
    prisms: [
      { x: 640, y: 300, angle: 270, rotatable: true }
    ],
    filters: [],
    blockers: [],
    absorptionSpectrum: {
      bands: ["red", "green", "blue"]
    },
    elementLocks: [
      { id: "lock-fe", x: 790, y: 150, element: "Fe-I", color: "red", wavelengthNm: 656, label: "656nm Red" },
      { id: "lock-mg", x: 845, y: 300, element: "Mg-I", color: "green", wavelengthNm: 532, label: "532nm Green" },
      { id: "lock-he", x: 790, y: 450, element: "He-I", color: "blue", wavelengthNm: 450, label: "450nm Blue" }
    ]
  },
  {
    id: 4,
    name: "Sector 04: Tidal Resonance",
    subtitle: "Account for the gravitational Tide Cycle as you align the prism, filter, and locks.",
    par: 2,
    baseScore: 1750,
    timeLimitSec: 160,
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
      { x: 260, y: 240, color: "blue" }
    ],
    blockers: [],
    absorptionSpectrum: {
      bands: ["red", "blue"]
    },
    elementLocks: [
      { id: "lock-h4", x: 180, y: 440, element: "H-α", color: "red", wavelengthNm: 656, label: "656nm Red" },
      { id: "lock-he4", x: 200, y: 180, element: "He-II", color: "blue", wavelengthNm: 450, label: "450nm Blue" }
    ]
  },
  {
    id: 5,
    name: "Sector 05: Grand Orrery",
    subtitle: "Master every subsystem—central Spectroscope, Planetary Arm, Epicycle, Tide Cycle, and Prism.",
    par: 5,
    baseScore: 2200,
    timeLimitSec: 180,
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
      bands: ["red", "green", "blue"]
    },
    elementLocks: [
      { id: "lock-fe5", x: 410, y: 240, element: "Fe-XIV", color: "red", wavelengthNm: 656, label: "656nm Red" },
      { id: "lock-o5", x: 500, y: 440, element: "O-III", color: "green", wavelengthNm: 532, label: "532nm Green" },
      { id: "lock-he5", x: 160, y: 270, element: "He-I", color: "blue", wavelengthNm: 450, label: "450nm Blue" }
    ]
  }
];
