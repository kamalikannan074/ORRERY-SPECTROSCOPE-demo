/**
 * G1287: Orrery Spectroscope - Level Definitions
 * Logical coordinate space: 1000 x 600 (center at 500, 300)
 */
window.ORRERY_LEVELS = [
  {
    id: 1,
    name: "Sector 01: First Light",
    subtitle: "Align the primary mirror to direct starlight into the spectroscope.",
    par: 1,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [110, 180, 250],
    emitters: [
      { x: 160, y: 300, angle: 0, color: "white" }
    ],
    mirrors: [
      { x: 500, y: 300, angle: 0, rotatable: true }
    ],
    prisms: [],
    filters: [],
    blockers: [],
    receivers: [
      { x: 500, y: 490, color: "white", label: "White" }
    ],
    orbitRing: null
  },
  {
    id: 2,
    name: "Sector 02: Eclipse Bypass",
    subtitle: "Route the beam around the dark moon occluding the central axis.",
    par: 3,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [90, 180, 255],
    emitters: [
      { x: 140, y: 300, angle: 0, color: "white" }
    ],
    mirrors: [
      { x: 320, y: 300, angle: 90, rotatable: true },
      { x: 320, y: 140, angle: 90, rotatable: true },
      { x: 680, y: 140, angle: 0, rotatable: true }
    ],
    prisms: [],
    filters: [],
    blockers: [
      { x: 500, y: 300, radius: 34, label: "Umbra" }
    ],
    receivers: [
      { x: 680, y: 300, color: "white", label: "White" }
    ],
    orbitRing: null
  },
  {
    id: 3,
    name: "Sector 03: Chromatic Dispersion",
    subtitle: "Rotate the optical prism to separate white light into R-G-B wavelengths.",
    par: 2,
    orreryCenter: { x: 420, y: 300 },
    decorativeRings: [120, 210, 280],
    emitters: [
      { x: 130, y: 300, angle: 0, color: "white" }
    ],
    mirrors: [],
    prisms: [
      { x: 420, y: 300, angle: 270, rotatable: true }
    ],
    filters: [],
    blockers: [],
    receivers: [
      { x: 620, y: 100, color: "red", label: "656nm Red" },
      { x: 720, y: 300, color: "green", label: "532nm Green" },
      { x: 620, y: 500, color: "blue", label: "450nm Blue" }
    ],
    orbitRing: null
  },
  {
    id: 4,
    name: "Sector 04: Orbital Occlusion",
    subtitle: "Shift the orbital ring phase to clear the eclipsing moon, then align the prism and mirror.",
    par: 3,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [110, 245],
    emitters: [
      { x: 140, y: 300, angle: 0, color: "white" }
    ],
    mirrors: [
      { x: 680, y: 480, angle: 45, rotatable: true }
    ],
    prisms: [
      { x: 500, y: 300, angle: 315, rotatable: true }
    ],
    filters: [],
    blockers: [],
    receivers: [
      { x: 680, y: 120, color: "red", label: "656nm Red" },
      { x: 820, y: 340, color: "blue", label: "450nm Blue" }
    ],
    orbitRing: {
      radius: 180,
      stepDeg: 45,
      initialPhase: 0,
      moons: [
        { relAngle: 180, radius: 26, label: "Phobos" }
      ]
    }
  },
  {
    id: 5,
    name: "Sector 05: Resonance Array",
    subtitle: "Combine mirror routing, orbital phase, and spectral dispersion to lock all three sensors.",
    par: 4,
    orreryCenter: { x: 500, y: 300 },
    decorativeRings: [170, 250],
    emitters: [
      { x: 140, y: 160, angle: 0, color: "white" }
    ],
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
    receivers: [
      { x: 560, y: 140, color: "red", label: "656nm Red" },
      { x: 560, y: 500, color: "green", label: "532nm Green" },
      { x: 480, y: 460, color: "blue", label: "450nm Blue" }
    ],
    orbitRing: {
      radius: 100,
      stepDeg: 45,
      initialPhase: 0,
      moons: [
        { relAngle: 180, radius: 24, label: "Deimos" }
      ]
    }
  }
];
