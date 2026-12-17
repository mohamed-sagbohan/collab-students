import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { buildObject, PALETTES } from './objects'

/**
 * Plateau de tournage d'un objet : lumière, ombre au sol, caméra, mouvement.
 * Sert au direct (composant Scene3D) et au rendu des images fixes
 * (scripts/render-3d.mjs) : même cadrage, donc passage invisible de l'un à l'autre.
 *
 * Le rendu s'arrête dès que plus rien ne bouge : la 3D ne consomme rien
 * pendant la lecture d'une page.
 */
const REST = -0.32 // angle de repos, trois quarts
const HOP = { height: 0.34, duration: 0.62, stagger: 0.07 }

export function createStage(canvas, { name, theme = 'light', wide = false }) {
  const palette = PALETTES[theme]
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = env.texture
  scene.environmentIntensity = 0.55
  pmrem.dispose()

  const key = new THREE.DirectionalLight('#fff4e6', 2.5)
  key.position.set(-2.6, 8.5, 4.4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 7
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.03
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 })
  const rim = new THREE.DirectionalLight('#9fc8ff', 1.1)
  rim.position.set(5, 3, -4)
  scene.add(key, rim)

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.ShadowMaterial({ opacity: palette.shadow, color: theme === 'dark' ? '#000000' : '#1d3552' })
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = wide ? -0.17 : -0.01
  ground.receiveShadow = true
  scene.add(ground)

  const object = buildObject(name, palette)
  object.rotation.y = REST
  scene.add(object)
  const parts = object.children.map((part) => ({ part, y: part.position.y }))

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60)
  if (wide) {
    camera.position.set(0, 5.2, 14)
    camera.lookAt(0, 1.02, 0)
  } else {
    camera.position.set(0, 3.5, 8.6)
    camera.lookAt(0, 1.18, 0)
  }

  const aim = { x: 0, y: 0, spin: 0 } // cible
  const now = { x: 0, y: 0, spin: 0 } // position courante
  let frame = 0
  let last = 0
  let hopStart = -1

  function draw() {
    object.rotation.y = REST + now.spin + now.x * 0.3
    object.rotation.x = now.y * 0.08
    renderer.render(scene, camera)
  }

  function tick(time) {
    frame = 0
    const dt = Math.min(0.05, (time - last) / 1000 || 0.016)
    last = time
    let moving = false

    const ease = 1 - Math.exp(-dt * 6)
    for (const axis of ['x', 'y', 'spin']) {
      const gap = aim[axis] - now[axis]
      if (Math.abs(gap) > 0.0008) { now[axis] += gap * ease; moving = true } else now[axis] = aim[axis]
    }

    if (hopStart >= 0) {
      const t = (time - hopStart) / 1000
      let hopping = false
      parts.forEach(({ part, y }, i) => {
        const p = (t - i * HOP.stagger) / HOP.duration
        if (p < 1) hopping = true
        // Petit saut, puis un rebond amorti : la pièce se pose.
        const q = Math.min(1, Math.max(0, p))
        const lift = q < 0.7 ? Math.sin((q / 0.7) * Math.PI) : 0.14 * Math.sin(((q - 0.7) / 0.3) * Math.PI)
        part.position.y = y + lift * HOP.height
      })
      if (hopping) moving = true
      else hopStart = -1
    }

    draw()
    if (moving) frame = requestAnimationFrame(tick)
  }

  function wake() {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  return {
    resize(width, height, ratio = Math.min(window.devicePixelRatio, 2)) {
      if (!width || !height) return
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      draw()
    },
    /** Les pièces sautent et se posent, l'une après l'autre. */
    hop() {
      hopStart = performance.now()
      wake()
    },
    /** Suit le pointeur : x et y entre -1 et 1. */
    point(x, y) {
      aim.x = x
      aim.y = y
      wake()
    },
    /** Rotation pilotée par le défilement, en radians. */
    spin(angle) {
      aim.spin = angle
      wake()
    },
    dispose() {
      cancelAnimationFrame(frame)
      scene.traverse((node) => {
        node.geometry?.dispose()
        node.material?.dispose?.()
      })
      env.dispose()
      key.shadow.map?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
