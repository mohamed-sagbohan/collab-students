import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * Bibliothèque « Le bureau » : un objet par espace du site. Tout est modélisé
 * ici à partir de formes simples (aucun fichier 3D à télécharger). Le sol est
 * à y = 0 ; chaque enfant direct du groupe est une « pièce », que la scène
 * peut soulever séparément (voir stage.js).
 */
export const PALETTES = {
  light: {
    white: '#fbfcfe', soft: '#d3deea', ink: '#22364f', accent: '#c8461a',
    sun: '#f3b23c', sky: '#7fb4e3', leaf: '#3f9c74', shadow: 0.2,
  },
  dark: {
    white: '#eef3f9', soft: '#93a8bf', ink: '#48658a', accent: '#ee7d4c',
    sun: '#f5bd55', sky: '#7fb4e3', leaf: '#4fb88a', shadow: 0.45,
  },
}

function kit(palette) {
  const cache = {}
  const mat = (color, opts) => {
    const key = color + JSON.stringify(opts ?? '')
    cache[key] ??= new THREE.MeshStandardMaterial({
      color: palette[color] ?? color, roughness: 0.48, metalness: 0.02, ...opts,
    })
    return cache[key]
  }
  const place = (mesh, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s } = {}) => {
    mesh.position.set(x, y, z)
    mesh.rotation.set(rx, ry, rz)
    if (s) mesh.scale.set(...(Array.isArray(s) ? s : [s, s, s]))
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }
  const mesh = (geo, color, at, opts) => place(new THREE.Mesh(geo, mat(color, opts)), at)

  return {
    mesh,
    box: (w, h, d, color, at, r = 0.08, opts) =>
      mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), color, at, opts),
    cyl: (top, bottom, h, color, at, seg = 48) => mesh(new THREE.CylinderGeometry(top, bottom, h, seg), color, at),
    ball: (r, color, at) => mesh(new THREE.SphereGeometry(r, 40, 28), color, at),
    ring: (r, tube, color, at, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(r, tube, 18, 64, arc), color, at),
    lathe: (points, color, at) =>
      mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 56), color, at, { side: THREE.DoubleSide }),
    /** Forme plate épaissie, aux arêtes adoucies. */
    slab: (points, depth, color, at, bevel = 0.04) => {
      const shape = points instanceof THREE.Shape ? points : new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20,
      })
      geo.translate(0, 0, -depth / 2)
      return mesh(geo, color, at)
    },
    group: (at, ...children) => {
      const g = new THREE.Group()
      g.add(...children)
      g.position.set(at.x ?? 0, at.y ?? 0, at.z ?? 0)
      g.rotation.set(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0)
      g.scale.setScalar(at.s ?? 1)
      return g
    },
  }
}

const CURSOR = [[0, 0], [0, -1], [0.24, -0.78], [0.42, -1.16], [0.6, -1.08], [0.43, -0.71], [0.74, -0.7]]
const CHECK = [[-0.42, 0.02], [-0.28, 0.16], [-0.1, -0.02], [0.3, 0.4], [0.44, 0.26], [-0.1, -0.3]]

function roundedRect(w, h, r, tail) {
  const s = new THREE.Shape()
  const [x, y] = [-w / 2, -h / 2]
  s.moveTo(x + r, y)
  if (tail) {
    s.lineTo(x + r + 0.12, y)
    s.lineTo(x + r, y - 0.34)
    s.lineTo(x + r + 0.5, y)
  }
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

/* ── Éléments réutilisés ─────────────────────────────────────── */

function monitor(k, at, screen) {
  return k.group(at,
    k.box(3.1, 1.98, 0.18, 'ink', { y: 1.72 }, 0.1),
    k.box(2.84, 1.72, 0.04, 'sky', { y: 1.72, z: 0.09 }, 0.04),
    k.box(0.34, 0.66, 0.16, 'soft', { y: 0.45, z: -0.1 }),
    k.box(1.3, 0.1, 0.78, 'soft', { y: 0.05 }),
    ...screen
  )
}

function keyboard(k, at) {
  const keys = []
  for (let row = 0; row < 4; row++) {
    if (row === 3) {
      keys.push(k.box(1.2, 0.13, 0.19, 'white', { y: 0.17, z: 0.34 }, 0.04))
      for (const x of [-1.02, -0.78, 0.78, 1.02]) keys.push(k.box(0.19, 0.13, 0.19, 'white', { x, y: 0.17, z: 0.34 }, 0.04))
      continue
    }
    for (let col = 0; col < 10; col++) {
      const color = row === 0 && col === 0 ? 'sun' : row === 1 && col === 9 ? 'accent' : 'white'
      keys.push(k.box(0.19, 0.13, 0.19, color, { x: -1.04 + col * 0.231, y: 0.17, z: -0.34 + row * 0.227 }, 0.04))
    }
  }
  return k.group(at, k.box(2.5, 0.15, 1, 'ink', { y: 0.08 }, 0.06), ...keys)
}

function mouse(k, at) {
  return k.group(at,
    k.ball(0.3, 'white', { y: 0.1, s: [0.8, 0.62, 1.2] }),
    k.cyl(0.05, 0.05, 0.06, 'accent', { y: 0.27, z: -0.12, rz: Math.PI / 2 }, 24)
  )
}

function folder(k, at) {
  const back = [[-1, 0], [-1, 1.36], [-0.9, 1.46], [-0.3, 1.46], [-0.14, 1.28], [0.9, 1.28], [1, 1.18], [1, 0]]
  return k.group(at,
    k.slab(back, 0.06, 'accent', { z: -0.2, y: 0.05 }),
    k.box(1.6, 1.3, 0.04, 'white', { x: -0.08, y: 0.86, z: -0.06, rz: 0.04 }, 0.02),
    k.box(1.6, 1.24, 0.04, 'soft', { x: 0.1, y: 0.8, z: 0.03, rz: -0.04 }, 0.02),
    k.box(2.08, 1.08, 0.1, 'sun', { y: 0.56, z: 0.24, rx: 0.16 }, 0.05)
  )
}

function bookStack(k, at) {
  const book = (w, color, y, ry) => k.group({ y, ry },
    k.box(w, 0.07, 1.5, color, { y: 0.17 }, 0.03),
    k.box(w, 0.07, 1.5, color, { y: -0.17 }, 0.03),
    k.box(0.08, 0.4, 1.5, color, { x: -w / 2 + 0.03 }, 0.035),
    k.box(w - 0.14, 0.28, 1.38, 'white', { x: 0.01 }, 0.02)
  )
  return k.group(at, book(2.2, 'ink', 0.22, 0.1), book(2, 'accent', 0.64, -0.16), book(1.8, 'sun', 1.06, 0.2))
}

/* ── Objets ──────────────────────────────────────────────────── */

const BUILDERS = {
  /** Accueil : le poste de travail complet. */
  desk: (k) => [
    k.box(7, 0.16, 4, 'soft', { y: -0.08, z: 0.5 }, 0.08),
    monitor(k, { z: -0.5 }, [
      k.box(1.3, 0.95, 0.08, 'white', { x: -0.5, y: 1.78, z: 0.18 }, 0.04),
      k.box(0.9, 0.1, 0.05, 'accent', { x: -0.6, y: 2.04, z: 0.24 }, 0.02),
      k.box(1, 0.07, 0.04, 'soft', { x: -0.55, y: 1.84, z: 0.23 }, 0.02),
      k.box(0.8, 0.07, 0.04, 'soft', { x: -0.65, y: 1.69, z: 0.23 }, 0.02),
      k.box(0.8, 0.6, 0.08, 'sun', { x: 0.75, y: 1.5, z: 0.26 }, 0.04),
      k.slab(CURSOR, 0.1, 'white', { x: 0.5, y: 2.2, z: 0.46, s: 0.62 }),
    ]),
    keyboard(k, { z: 1.35, x: -0.1 }),
    mouse(k, { x: 1.75, z: 1.35, ry: -0.2 }),
    folder(k, { x: -2.55, z: 0.1, ry: 0.5, s: 0.72 }),
    k.group({ x: 2.6, z: -0.1 },
      k.lathe([[0, 0], [0.32, 0], [0.36, 0.06], [0.36, 0.78], [0.31, 0.78], [0.31, 0.12], [0, 0.12]], 'accent'),
      k.ring(0.2, 0.055, 'accent', { x: 0.4, y: 0.4 }),
      k.cyl(0.3, 0.3, 0.02, 'ink', { y: 0.66 })
    ),
  ],
  computer: (k) => [
    monitor(k, { z: -0.2 }, [
      k.box(1.5, 1.05, 0.08, 'white', { x: -0.35, y: 1.74, z: 0.18 }, 0.04),
      k.box(1, 0.11, 0.05, 'accent', { x: -0.48, y: 2.04, z: 0.24 }, 0.02),
      k.box(1.2, 0.07, 0.04, 'soft', { x: -0.38, y: 1.8, z: 0.23 }, 0.02),
      k.box(0.9, 0.07, 0.04, 'soft', { x: -0.53, y: 1.62, z: 0.23 }, 0.02),
      k.slab(CURSOR, 0.1, 'sun', { x: 0.5, y: 1.95, z: 0.4, s: 0.7 }),
    ]),
    mouse(k, { x: 1.35, z: 1, ry: -0.25 }),
  ],
  /** Tableau de bord : un écran dont les indicateurs prennent du relief. */
  dashboard: (k) => [
    monitor(k, {}, [
      ...[0.45, 0.8, 0.6, 1.1].map((h, i) =>
        k.box(0.26, h, 0.3, i === 3 ? 'accent' : 'white', { x: -0.95 + i * 0.36, y: 1.02 + h / 2, z: 0.26 }, 0.05)),
      k.ring(0.34, 0.1, 'white', { x: 0.9, y: 1.95, z: 0.2 }),
      k.ring(0.34, 0.115, 'sun', { x: 0.9, y: 1.95, z: 0.24, rz: 0.4 }, Math.PI * 1.3),
      k.box(0.8, 0.12, 0.08, 'white', { x: 0.9, y: 1.25, z: 0.16 }, 0.04),
    ]),
  ],
  folder: (k) => [folder(k, { s: 1.35, ry: -0.35 })],
  books: (k) => [
    ...bookStack(k, {}).children.slice(),
    k.group({ x: 0.2, y: 1.3, z: 0.1, rz: -0.1, ry: 0.3 },
      k.slab([[-0.75, 0], [0, -0.32], [0.75, 0], [0, 0.32]], 0.06, 'ink', { y: 0.4, rx: -Math.PI / 2 }),
      k.cyl(0.36, 0.4, 0.34, 'ink', { y: 0.2 }),
      k.box(0.04, 0.46, 0.04, 'accent', { x: 0.62, y: 0.18, z: 0.1 }, 0.02),
      k.ball(0.08, 'accent', { x: 0.62, y: -0.06, z: 0.1 })
    ),
  ],
  /** Leçon et frappe : trois touches de clavier. */
  keys: (k) => ['A', 'Z', 'E'].map((letter, i) => {
    const cap = new RoundedBoxGeometry(1.05, 0.85, 1.05, 5, 0.12)
    const p = cap.attributes.position
    for (let n = 0; n < p.count; n++) {
      if (p.getY(n) > 0) { p.setX(n, p.getX(n) * 0.8); p.setZ(n, p.getZ(n) * 0.8) }
    }
    cap.computeVertexNormals()
    const color = ['white', 'accent', 'white'][i]
    return k.group({ x: (i - 1) * 1.22, z: 0.3, y: [0.34, 0.62, 0.34][i], rx: 0.72, ry: [0.1, 0, -0.1][i], s: 1.15 },
      k.mesh(cap, color, { y: 0.43 }),
      k.mesh(letterGeometry(letter), color === 'white' ? 'ink' : 'white', { y: 0.865, rx: -Math.PI / 2 })
    )
  }),
  trophy: (k) => [
    k.box(1.5, 0.42, 1.2, 'ink', { y: 0.21 }, 0.08),
    k.box(0.7, 0.2, 0.05, 'sun', { y: 0.22, z: 0.61 }, 0.03),
    k.group({ y: 0.42 },
      k.lathe([[0, 0], [0.46, 0], [0.44, 0.1], [0.14, 0.2], [0.12, 0.52], [0.34, 0.68], [0.72, 1], [0.84, 1.75], [0.77, 1.75], [0.64, 1.06], [0, 0.78]], 'sun'),
      k.ring(0.34, 0.07, 'sun', { x: -0.86, y: 1.28, rz: Math.PI / 2 }, Math.PI),
      k.ring(0.34, 0.07, 'sun', { x: 0.86, y: 1.28, rz: -Math.PI / 2 }, Math.PI)
    ),
    k.slab(CHECK, 0.06, 'accent', { y: 1.72, z: 0.82, rx: -0.12, s: 0.72 }, 0.03),
  ],
  chart: (k) => [
    k.box(3.1, 0.16, 1.5, 'white', { y: 0.08 }),
    ...[0.7, 1.15, 0.95, 1.65, 2.15].map((h, i) =>
      k.box(0.4, h, 0.55, ['sky', 'sky', 'ink', 'sun', 'accent'][i], { x: -1.14 + i * 0.57, y: 0.16 + h / 2 }, 0.07)),
  ],
  /** Utilisateurs : trois pions, trois rôles. */
  people: (k) => [[-1.05, 0.25, 'sky', 0.88], [0, -0.1, 'accent', 1.12], [1.05, 0.25, 'sun', 0.88]].map(([x, z, color, s]) =>
    k.group({ x, z, s },
      k.lathe([[0, 0], [0.52, 0], [0.54, 0.1], [0.46, 0.2], [0.36, 0.55], [0.24, 1.05], [0.28, 1.16], [0, 1.2]], color),
      k.ball(0.38, 'white', { y: 1.48 })
    )),
  /** Suivi en direct : une balise et ses ondes. */
  live: (k) => [
    k.cyl(0.85, 0.95, 0.24, 'ink', { y: 0.12 }),
    k.cyl(0.1, 0.16, 1.2, 'soft', { y: 0.8 }),
    k.ball(0.36, 'accent', { y: 1.62 }),
    k.ring(0.72, 0.06, 'sun', { y: 1.62, rx: Math.PI / 2 - 0.85 }),
    k.ring(1.12, 0.055, 'sky', { y: 1.62, rx: Math.PI / 2 - 0.85 }),
  ],
  messages: (k) => [
    k.group({ x: -0.4, y: 1.5, z: -0.2, ry: 0.18 },
      k.slab(roundedRect(2, 1.2, 0.28, true), 0.22, 'accent', {}),
      ...[-0.45, 0, 0.45].map((x) => k.ball(0.13, 'white', { x, z: 0.16 }))
    ),
    k.group({ x: 0.75, y: 0.62, z: 0.55, ry: -0.2 },
      k.slab(roundedRect(1.5, 0.84, 0.22), 0.2, 'white', {}),
      k.box(0.95, 0.1, 0.06, 'ink', { y: 0.12, z: 0.16 }, 0.03),
      k.box(0.65, 0.1, 0.06, 'soft', { x: -0.15, y: -0.12, z: 0.16 }, 0.03)
    ),
  ],
  phone: (k) => [
    k.group({ y: 1.22, rx: -0.12, ry: -0.3 },
      k.box(1.26, 2.36, 0.18, 'ink', {}, 0.09),
      k.box(1.1, 2.12, 0.04, 'sky', { z: 0.08 }, 0.04),
      k.ball(0.28, 'white', { y: 0.5, z: 0.1, s: [1, 1, 0.4] }),
      k.box(0.6, 0.09, 0.05, 'white', { y: 0.06, z: 0.12 }, 0.03),
      k.cyl(0.19, 0.19, 0.08, 'leaf', { x: -0.27, y: -0.64, z: 0.13, rx: Math.PI / 2 }),
      k.cyl(0.19, 0.19, 0.08, 'accent', { x: 0.27, y: -0.64, z: 0.13, rx: Math.PI / 2 })
    ),
    k.ring(0.45, 0.06, 'sun', { x: 0.72, y: 1.95, rz: -0.8 }, 1.6),
    k.ring(0.78, 0.06, 'sun', { x: 0.72, y: 1.95, rz: -0.8 }, 1.6),
  ],
  /** Éditeur : une feuille et son crayon. */
  pencil: (k) => [
    k.group({ ry: 0.22 },
      k.box(2.1, 0.07, 2.5, 'white', { y: 0.04 }, 0.03),
      ...[-0.75, -0.4, -0.05, 0.3].map((z, i) =>
        k.box([1.1, 1.5, 1.5, 0.8][i], 0.05, 0.1, i ? 'soft' : 'ink', { x: [-0.2, 0, 0, -0.35][i], y: 0.08, z }, 0.02))
    ),
    k.group({ x: 0.62, y: 0.08, z: 0.5, rz: -0.5, rx: -0.2 },
      k.mesh(new THREE.ConeGeometry(0.17, 0.42, 6), 'white', { y: 0.21, rx: Math.PI }),
      k.mesh(new THREE.ConeGeometry(0.06, 0.15, 6), 'ink', { y: 0.07, rx: Math.PI }),
      k.cyl(0.17, 0.17, 1.6, 'sun', { y: 1.22 }, 6),
      k.cyl(0.175, 0.175, 0.16, 'soft', { y: 2.1 }, 24),
      k.cyl(0.165, 0.165, 0.24, 'accent', { y: 2.3 }, 24)
    ),
  ],
  envelope: (k) => [
    k.group({ y: 1.05, ry: -0.3, rx: -0.12 },
      k.box(1.9, 1.3, 0.05, 'soft', { y: 0.42, z: -0.04 }, 0.02),
      k.box(1.3, 0.09, 0.04, 'ink', { y: 0.86, z: 0.01 }, 0.02),
      k.box(2.3, 1.45, 0.16, 'white', { y: -0.12, z: -0.2 }, 0.06),
      k.slab([[-1.1, -0.78], [-1.1, 0.55], [0, -0.2], [1.1, 0.55], [1.1, -0.78]], 0.06, 'accent', { y: -0.05, z: 0.1 }),
      k.cyl(0.24, 0.24, 0.08, 'sun', { y: -0.36, z: 0.2, rx: Math.PI / 2 })
    ),
  ],
  shield: (k) => {
    const s = new THREE.Shape()
    s.moveTo(0, 1.15)
    s.quadraticCurveTo(0.5, 0.92, 0.98, 0.88)
    s.quadraticCurveTo(1.05, -0.55, 0, -1.2)
    s.quadraticCurveTo(-1.05, -0.55, -0.98, 0.88)
    s.quadraticCurveTo(-0.5, 0.92, 0, 1.15)
    return [
      k.group({ y: 1.3, ry: -0.32 },
        k.slab(s, 0.22, 'ink', {}, 0.08),
        k.slab(s, 0.1, 'sky', { z: 0.2, s: 0.8 }, 0.05),
        k.slab(CHECK, 0.1, 'white', { z: 0.34, y: -0.08, s: 1.25 }, 0.04)
      ),
    ]
  },
  /** Connexion : un cadenas et sa clé. */
  padlock: (k) => [
    k.group({ x: -0.25, ry: 0.3 },
      k.box(1.7, 1.35, 0.7, 'accent', { y: 0.68 }, 0.2),
      k.ring(0.52, 0.12, 'soft', { y: 1.62 }, Math.PI),
      k.cyl(0.12, 0.12, 0.4, 'soft', { x: -0.52, y: 1.45 }),
      k.cyl(0.12, 0.12, 0.4, 'soft', { x: 0.52, y: 1.45 }),
      k.cyl(0.17, 0.17, 0.06, 'ink', { y: 0.82, z: 0.36, rx: Math.PI / 2 }),
      k.box(0.13, 0.4, 0.06, 'ink', { y: 0.58, z: 0.36 }, 0.03)
    ),
    k.group({ x: 1.35, y: 0.1, z: 0.8, rx: Math.PI / 2, rz: 0.5 },
      k.ring(0.26, 0.09, 'sun', {}),
      k.box(0.13, 1, 0.13, 'sun', { y: -0.8 }, 0.04),
      k.box(0.26, 0.12, 0.12, 'sun', { x: 0.14, y: -1.2 }, 0.03),
      k.box(0.2, 0.12, 0.12, 'sun', { x: 0.12, y: -0.98 }, 0.03)
    ),
  ],
  /** Inscription : une carte à son nom. */
  card: (k) => [
    k.group({ y: 1.15, ry: -0.3, rx: -0.15 },
      k.box(2.5, 1.65, 0.12, 'white', {}, 0.06),
      k.box(2.5, 0.36, 0.14, 'accent', { y: 0.645 }, 0.06),
      k.ball(0.22, 'ink', { x: -0.72, y: 0.12, z: 0.06, s: [1, 1, 0.5] }),
      k.ball(0.38, 'ink', { x: -0.72, y: -0.4, z: 0.06, s: [1, 0.62, 0.3] }),
      k.box(1, 0.13, 0.06, 'ink', { x: 0.5, y: 0.12, z: 0.08 }, 0.03),
      k.box(1, 0.1, 0.06, 'soft', { x: 0.5, y: -0.14, z: 0.08 }, 0.03),
      k.box(0.65, 0.1, 0.06, 'soft', { x: 0.33, y: -0.38, z: 0.08 }, 0.03)
    ),
    k.group({ x: 1.35, y: 0.42, z: 0.7 },
      k.cyl(0.4, 0.4, 0.14, 'leaf', { rx: Math.PI / 2 }),
      k.slab(CHECK, 0.05, 'white', { z: 0.1, y: -0.03, s: 0.55 }, 0.02)
    ),
  ],
  /** Guide : les marches et le drapeau d'arrivée. */
  steps: (k) => [
    k.box(1, 0.45, 1.4, 'sky', { x: -1.1, y: 0.225 }),
    k.box(1, 0.95, 1.4, 'white', { x: 0, y: 0.475 }),
    k.box(1, 1.45, 1.4, 'ink', { x: 1.1, y: 0.725 }),
    k.group({ x: 1.1, y: 1.45 },
      k.cyl(0.045, 0.045, 1.35, 'soft', { y: 0.67 }, 20),
      k.slab([[0, 0], [0, 0.58], [0.82, 0.29]], 0.05, 'accent', { x: 0.06, y: 0.7 }, 0.025)
    ),
  ],
  /** Administration : le pupitre de commande. */
  console: (k) => [
    k.group({ ry: -0.3 },
      k.box(3, 0.5, 1.7, 'ink', { y: 0.25 }, 0.1),
      k.group({ y: 0.72, rx: 0.42 },
        k.box(2.9, 0.3, 1.7, 'white', {}, 0.1),
        ...[[-1.05, -0.28, 'accent'], [-0.65, 0.2, 'sun'], [-0.25, -0.05, 'sky']].flatMap(([x, z, color]) => [
          k.box(0.1, 0.05, 1.1, 'soft', { x, y: 0.16 }, 0.02),
          k.box(0.28, 0.18, 0.24, color, { x, y: 0.22, z }, 0.06),
        ]),
        k.cyl(0.36, 0.4, 0.2, 'ink', { x: 0.75, y: 0.22, z: -0.25 }),
        k.box(0.06, 0.06, 0.26, 'sun', { x: 0.83, y: 0.33, z: -0.36, ry: -0.6 }, 0.02),
        ...[['leaf', 0.4], ['sun', 0.75], ['accent', 1.1]].map(([color, x]) =>
          k.cyl(0.12, 0.13, 0.12, color, { x, y: 0.2, z: 0.45 }))
      )
    ),
  ],
  /** Document (traitement de texte). */
  document: (k) => [
    k.group({ y: 1.25, ry: -0.35, rx: -0.12 },
      k.box(1.75, 2.35, 0.12, 'white', {}, 0.05),
      k.box(1, 0.16, 0.06, 'accent', { x: -0.22, y: 0.82, z: 0.07 }, 0.03),
      ...[0.48, 0.22, -0.04, -0.3, -0.56].map((y, i) =>
        k.box([1.3, 1.3, 1.1, 1.3, 0.7][i], 0.09, 0.05, 'soft', { x: [0, 0, -0.1, 0, -0.3][i], y, z: 0.07 }, 0.03)),
      k.box(0.5, 0.36, 0.08, 'sky', { x: 0.4, y: -0.84, z: 0.08 }, 0.03)
    ),
  ],
}

/* Légendes des touches, dessinées en formes (aucune police 3D à charger). */
function letterGeometry(letter) {
  const strokes = {
    A: [[[-0.2, -0.24], [0, 0.24]], [[0, 0.24], [0.2, -0.24]], [[-0.12, -0.08], [0.12, -0.08]]],
    Z: [[[-0.17, 0.22], [0.17, 0.22]], [[0.17, 0.22], [-0.17, -0.22]], [[-0.17, -0.22], [0.17, -0.22]]],
    E: [[[-0.14, 0.22], [-0.14, -0.22]], [[-0.14, 0.22], [0.16, 0.22]], [[-0.14, 0], [0.1, 0]], [[-0.14, -0.22], [0.16, -0.22]]],
  }[letter]
  const shapes = strokes.map(([[x1, y1], [x2, y2]]) => {
    const len = Math.hypot(x2 - x1, y2 - y1)
    const [ux, uy] = [((x2 - x1) / len) * 0.04, ((y2 - y1) / len) * 0.04]
    const pts = [[x1 - ux - uy, y1 - uy + ux], [x2 + ux - uy, y2 + uy + ux], [x2 + ux + uy, y2 + uy - ux], [x1 - ux + uy, y1 - uy - ux]]
    return new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
  })
  return new THREE.ExtrudeGeometry(shapes, { depth: 0.015, bevelEnabled: false })
}

export const OBJECT_NAMES = Object.keys(BUILDERS)

// Petits objets agrandis : tous occupent à peu près la même place à l'image.
const SCALE = { computer: 0.94, books: 1.25, envelope: 1.15, card: 1.1, console: 1, live: 1.12, document: 1.05 }

export function buildObject(name, palette) {
  const group = new THREE.Group()
  group.scale.setScalar(SCALE[name] ?? 1)
  group.add(...BUILDERS[name](kit(palette)))
  return group
}
