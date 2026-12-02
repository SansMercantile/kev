/**
 * Pilot mode — unified XR/flat experience. Auto-detects if a VR device is
 * connected; if it is, renders in immersive XR (A-Frame). If not, renders in
 * flat-screen mode (mouse-look + WASD, Far Cry 3/COD feel). Same game, same
 * progression, both modes.
 *
 * Route: /pilot?vehicle=car
 */
import React, { useEffect, useRef, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import * as T from 'three'
import { PointerTap } from '../lib/pointerTap'
import { canPilot, useUnlock, FIELDS } from '../lib/progression'
import { useXRMode, usePilotInput } from '../lib/xrMode'
import { buildXRCockpit, trackXRControls } from '../lib/xrCockpit'
import '../styles/planets.css'

const VEHICLES = {
  // ground
  car: { label: 'Car', model: '/models/atlas-vehicle-car.json', color: 0x2a6fae, type: 'ground', speed: 30, turnRate: 2.0 },
  motorcycle: { label: 'Motorcycle', model: '/models/atlas-vehicle-motorcycle.json', color: 0x8a4a3a, type: 'ground', speed: 40, turnRate: 2.5 },
  bicycle: { label: 'Bicycle', model: '/models/atlas-vehicle-bicycle.json', color: 0x5a6a7a, type: 'ground', speed: 15, turnRate: 3.0 },
  truck: { label: 'Truck (semi)', model: '/models/atlas-vehicle-truck.json', color: 0x8a4a3a, type: 'ground', speed: 25, turnRate: 1.2 },
  tank: { label: 'Tank', model: '/models/atlas-vehicle-tank.json', color: 0x5a6a4a, type: 'ground', speed: 15, turnRate: 1.0 },
  apc: { label: 'APC', model: '/models/atlas-vehicle-apc.json', color: 0x5a6a4a, type: 'ground', speed: 25, turnRate: 1.5 },
  // air
  prop_plane: { label: 'Cessna', model: '/models/atlas-vehicle-prop_plane.json', color: 0x8a8a9a, type: 'air', speed: 80, turnRate: 1.2 },
  jet_airliner: { label: 'A320', model: '/models/atlas-vehicle-jet_airliner.json', color: 0xd0c8b8, type: 'air', speed: 150, turnRate: 0.8 },
  fighter_jet: { label: 'Fighter Jet', model: '/models/atlas-vehicle-fighter_jet.json', color: 0x5a6a7a, type: 'air', speed: 120, turnRate: 1.5 },
  bomber: { label: 'B-52', model: '/models/atlas-vehicle-bomber.json', color: 0x5a6a7a, type: 'air', speed: 100, turnRate: 0.6 },
  attack_helicopter: { label: 'Apache', model: '/models/atlas-vehicle-attack_helicopter.json', color: 0x5a6a4a, type: 'air', speed: 60, turnRate: 1.8 },
  helicopter: { label: 'Helicopter', model: '/models/atlas-vehicle-helicopter.json', color: 0x4a7a9a, type: 'air', speed: 50, turnRate: 1.5 },
  hot_air_balloon: { label: 'Hot air balloon', model: '/models/atlas-vehicle-hot_air_balloon.json', color: 0xe2562a, type: 'air', speed: 10, turnRate: 0.2 },
  // water
  sailboat: { label: 'Sailboat', model: '/models/atlas-vehicle-sailboat.json', color: 0x4a6a8a, type: 'water', speed: 8, turnRate: 0.5 },
  motor_yacht: { label: 'Motor yacht', model: '/models/atlas-vehicle-motor_yacht.json', color: 0x4a6a8a, type: 'water', speed: 15, turnRate: 0.7 },
  cargo_ship: { label: 'Container ship', model: '/models/atlas-vehicle-cargo_ship.json', color: 0x4a6a8a, type: 'water', speed: 12, turnRate: 0.3 },
  submarine: { label: 'Submarine', model: '/models/atlas-vehicle-submarine.json', color: 0x1a2a4a, type: 'water', speed: 15, turnRate: 0.6 },
  warship: { label: 'Warship', model: '/models/atlas-vehicle-warship.json', color: 0x4a6a8a, type: 'water', speed: 20, turnRate: 0.8 },
  frigate: { label: 'Frigate', model: '/models/atlas-vehicle-frigate.json', color: 0x4a6a8a, type: 'water', speed: 18, turnRate: 0.7 },
  aircraft_carrier: { label: 'Aircraft carrier', model: '/models/atlas-vehicle-aircraft_carrier.json', color: 0x4a6a8a, type: 'water', speed: 15, turnRate: 0.4 },
  // rail
  locomotive: { label: 'Diesel locomotive', model: '/models/atlas-vehicle-locomotive.json', color: 0x5a6a7a, type: 'rail', speed: 40, turnRate: 0.5 },
  passenger_train: { label: 'Passenger coach', model: '/models/atlas-vehicle-passenger_train.json', color: 0x4a7a9a, type: 'rail', speed: 50, turnRate: 0.6 },
  freight_train: { label: 'Boxcar', model: '/models/atlas-vehicle-freight_train.json', color: 0x8a4a3a, type: 'rail', speed: 35, turnRate: 0.4 },
  steam_locomotive: { label: 'Steam locomotive', model: '/models/atlas-vehicle-steam_locomotive.json', color: 0x2a2a32, type: 'rail', speed: 30, turnRate: 0.4 },
  high_speed_train: { label: 'TGV', model: '/models/atlas-vehicle-high_speed_train.json', color: 0x4a7a9a, type: 'rail', speed: 80, turnRate: 0.7 },
  metro: { label: 'Metro', model: '/models/atlas-vehicle-metro.json', color: 0x4a7a9a, type: 'rail', speed: 40, turnRate: 0.6 },
  tram: { label: 'Tram', model: '/models/atlas-vehicle-tram.json', color: 0x4a7a9a, type: 'rail', speed: 20, turnRate: 0.5 },
  monorail: { label: 'Monorail', model: '/models/atlas-vehicle-monorail.json', color: 0x4a7a9a, type: 'rail', speed: 45, turnRate: 0.6 },
  maglev: { label: 'Maglev', model: '/models/atlas-vehicle-maglev.json', color: 0x4a7a9a, type: 'rail', speed: 100, turnRate: 0.8 },
  // space
  rocket: { label: 'Falcon 9', model: '/models/atlas-vehicle-rocket.json', color: 0xd0c8b8, type: 'space', speed: 200, turnRate: 0.3 },
  space_shuttle: { label: 'Space Shuttle', model: '/models/atlas-vehicle-space_shuttle.json', color: 0xd0c8b8, type: 'space', speed: 250, turnRate: 0.4 },
  soyuz: { label: 'Soyuz', model: '/models/atlas-vehicle-soyuz.json', color: 0xd0c8b8, type: 'space', speed: 180, turnRate: 0.3 },
  dragon_capsule: { label: 'Dragon', model: '/models/atlas-vehicle-dragon_capsule.json', color: 0xd0c8b8, type: 'space', speed: 220, turnRate: 0.4 },
  iss: { label: 'ISS', model: '/models/atlas-vehicle-iss.json', color: 0xd0c8b8, type: 'space', speed: 50, turnRate: 0.1 },
  satellite: { label: 'Satellite', model: '/models/atlas-vehicle-satellite.json', color: 0x8a8a9a, type: 'space', speed: 30, turnRate: 0.2 },
  rover: { label: 'Mars rover', model: '/models/atlas-vehicle-rover.json', color: 0xb5532a, type: 'ground', speed: 5, turnRate: 0.3 },
  lander: { label: 'Lunar lander', model: '/models/atlas-vehicle-lander.json', color: 0xd0c8b8, type: 'space', speed: 20, turnRate: 0.2 },
  // personal
  rollerblades: { label: 'Rollerblades', model: '/models/atlas-vehicle-rollerblades.json', color: 0x5a6a7a, type: 'ground', speed: 10, turnRate: 2.0 },
  skateboard: { label: 'Skateboard', model: '/models/atlas-vehicle-skateboard.json', color: 0xc8a06a, type: 'ground', speed: 12, turnRate: 2.5 },
}

async function loadAtlasModel(url) {
  const manifest = await fetch(url).then((r) => { if (!r.ok) throw new Error('model not found'); return r.json() })
  const chunk = manifest.chunks[0]
  const compressed = !!chunk.gzip && typeof DecompressionStream !== 'undefined'
  const response = await fetch(compressed ? chunk.gzip : chunk.url)
  const payload = await response.arrayBuffer()
  const sig = new Uint8Array(payload, 0, Math.min(2, payload.byteLength))
  const buffer = compressed && sig[0] === 0x1f && sig[1] === 0x8b
    ? await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : payload
  const parts = []
  manifest.parts.forEach((p) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(buffer, p.positions, p.vertexCount * 3), 3))
    g.setAttribute('normal', new T.BufferAttribute(new Int16Array(buffer, p.normals, p.vertexCount * 3), 3, true))
    g.setIndex(new T.BufferAttribute(new Uint32Array(buffer, p.indices, p.indexCount), 1))
    parts.push({ geometry: g, system: p.system, name: p.name })
  })
  return parts
}

export default function Pilot() {
  const hostRef = useRef(null)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const vehicleId = VEHICLES[searchParams.get('vehicle')] ? searchParams.get('vehicle') : 'car'
  const vehicle = VEHICLES[vehicleId]
  const field = Object.values(FIELDS).find((f) => f.vehicle === vehicleId)
  const fieldId = field ? Object.keys(FIELDS).find((k) => FIELDS[k] === field) : null

  const xrMode = useXRMode()
  const input = usePilotInput(xrMode)
  const [unlocked, setUnlocked] = useState(false)
  const [unlocksLeft, setUnlocksLeft] = useState(0)
  const [view, setView] = useState('cockpit')
  const [speed, setSpeed] = useState(0)
  const [fuel, setFuel] = useState(100)
  const [damage, setDamage] = useState(0)
  const [message, setMessage] = useState('')

  const stateRef = useRef({ view, keys: {}, vehicle })
  const inputRef = useRef({ throttle: 0, steer: 0, action: false, look: { yaw: 0, pitch: 0 } })
  useEffect(() => { stateRef.current = { view, keys: stateRef.current.keys, vehicle } }, [view, vehicle])
  useEffect(() => { inputRef.current = { ...inputRef.current, ...input } }, [input])

  // check unlock status
  useEffect(() => {
    if (fieldId && canPilot(fieldId)) {
      setUnlocked(true)
      setUnlocksLeft(4)  // consume one use on entry
      setMessage(`Piloting the ${vehicle.label}. ${xrMode === 'xr' ? 'VR controllers to steer, thumbstick to throttle' : 'WASD to move, mouse to steer, Space to brake'}.`)
    } else {
      setMessage(`You need to pass the ${field?.label} exam first to unlock pilot mode.`)
    }
  }, [fieldId, vehicle, xrMode])

  useEffect(() => {
    if (!unlocked || xrMode === 'detecting') return undefined
    const el = hostRef.current
    if (!el) return undefined

    let xrCockpit = null
    let xrControls = null
    if (xrMode === 'xr' && navigator.xr && navigator.xr.session) {
      // XR immersive cockpit: physical controls you grab in VR
      xrCockpit = buildXRCockpit(vehicle, (input) => {})
      xrControls = trackXRControls(xrCockpit, navigator.xr.session, (input) => {
        // map XR controls to the same input shape
        Object.assign(inputRef.current, input)
      })
      setMessage('VR cockpit active. Grab the throttle (left) and yoke (right) to fly.')
    }

    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.ACESFilmicToneMapping
    el.appendChild(renderer.domElement)

    const scene = new T.Scene()
    scene.background = new T.Color(vehicle.type === 'space' ? '#000208' : '#87ceeb')
    const camera = new T.PerspectiveCamera(70, 1, 0.1, 5000)

    const ground = new T.Mesh(new T.CircleGeometry(2000, 64), new T.MeshStandardMaterial({ color: vehicle.type === 'water' ? 0x1a5f9e : 0x3a5f3a, roughness: 0.9 }))
    ground.rotation.x = -Math.PI / 2
    scene.add(ground)
    scene.add(new T.AmbientLight(0xffffff, 0.6))
    const sun = new T.DirectionalLight(0xfff5e8, 1.5)
    sun.position.set(100, 200, 100)
    scene.add(sun)

    const vehicleGroup = new T.Group()
    scene.add(vehicleGroup)
    loadAtlasModel(vehicle.model).then((parts) => {
      const box = new T.Box3()
      parts.forEach((p) => box.union(new T.Box3().setFromBufferAttribute(p.geometry.attributes.position)))
      const size = box.getSize(new T.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z) || 1
      const s = 4 / maxDim
      const center = box.getCenter(new T.Vector3())
      parts.forEach((p) => {
        const mat = new T.MeshStandardMaterial({ color: vehicle.color, roughness: 0.6, metalness: 0.1, side: T.DoubleSide })
        const mesh = new T.Mesh(p.geometry, mat)
        mesh.position.sub(center).multiplyScalar(s)
        vehicleGroup.add(mesh)
      })
    }).catch(() => {})

    // physics state
    const pos = new T.Vector3(0, 0.5, 0)
    const vel = new T.Vector3()
    let heading = 0
    let throttle = 0

    const resize = () => {
      camera.aspect = el.clientWidth / el.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(el.clientWidth, el.clientHeight)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()

    const clock = new T.Clock()
    let raf = 0
    const animate = () => {
      raf = requestAnimationFrame(animate)
      const dt = Math.min(clock.getDelta(), 0.05)
      const v = vehicle

      // unified input (keyboard/mouse for flat, controllers for XR)
      const inp = inputRef.current
      const forward = inp.throttle > 0.1 ? inp.throttle : 0
      const back = inp.throttle < -0.1 ? -inp.throttle : 0
      const steer = inp.steer
      const brake = inp.action ? 1 : 0

      // throttle
      throttle = T.MathUtils.damp(throttle, forward - back, 3, dt)
      if (brake) throttle = T.MathUtils.damp(throttle, 0, 8, dt)

      // fuel consumption
      if (Math.abs(throttle) > 0.05) {
        setFuel((f) => Math.max(0, f - dt * 0.5 * Math.abs(throttle)))
      }

      // steering
      heading += steer * v.turnRate * dt * (1 - Math.abs(throttle) * 0.5)

      // velocity with acceleration
      const dir = new T.Vector3(Math.sin(heading), 0, Math.cos(heading))
      const targetVel = dir.clone().multiplyScalar(throttle * v.speed)
      vel.lerp(targetVel, dt * 3)
      pos.addScaledVector(vel, dt)

      // damage from collisions (ground vehicles hitting obstacles)
      if ((v.type === 'ground' || v.type === 'rail') && Math.abs(throttle) > 0.8) {
        setDamage((d) => Math.min(100, d + dt * 0.5))
      }

      // keep on ground (or in air/space)
      if (v.type === 'ground' || v.type === 'rail') pos.y = 0.5
      if (v.type === 'air') pos.y = Math.max(10, pos.y + (forward - back) * dt * 20)
      if (v.type === 'space') pos.y = Math.max(0, pos.y + (forward - back) * dt * 30)
      if (v.type === 'water') pos.y = 0.3

      // fuel empty: stop
      if (fuel <= 0) {
        throttle = 0
        setMessage('Out of fuel! Return to the exam to refuel.')
      }

      // vehicle transform
      vehicleGroup.position.copy(pos)
      vehicleGroup.rotation.y = heading

      // camera
      if (view === 'cockpit') {
        const cockpitOffset = new T.Vector3(0, 1.5, 0.5)
        const worldOffset = cockpitOffset.applyQuaternion(vehicleGroup.quaternion)
        camera.position.copy(pos).add(worldOffset)
        camera.rotation.set(input.look.pitch, heading + input.look.yaw, 0, 'YXZ')
      } else {
        const chaseOffset = new T.Vector3(0, 5, -12)
        const worldOffset = chaseOffset.applyQuaternion(vehicleGroup.quaternion)
        camera.position.copy(pos).add(worldOffset)
        camera.lookAt(pos.x, pos.y + 2, pos.z)
      }

      setSpeed(Math.abs(vel.length()))
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      renderer.dispose()
      el.removeChild(renderer.domElement)
    }
  }, [vehicle, unlocked, xrMode, view, input])

  return (
    <div className="planet-page">
      <header className="planet-header">
        <div className="planet-title">
          <span className="planet-kicker">Pilot mode — {field?.label} · {xrMode === 'xr' ? 'VR' : 'Flat-screen'}</span>
          <h1>{vehicle.label}</h1>
          <span className="planet-sub">
            {unlocked ? `${unlocksLeft} pilot ${unlocksLeft === 1 ? 'use' : 'uses'} remaining · ${message}` : 'Locked'}
          </span>
        </div>
      </header>

      {!unlocked && (
        <div className="pilot-locked">
          <h2>🔒 Pilot mode locked</h2>
          <p>{message}</p>
          <button className="kev-btn kev-btn-primary" onClick={() => navigate(`/exam?field=${fieldId}`)}>
            Take the {field?.label} exam
          </button>
        </div>
      )}

      {unlocked && (
        <>
          <div className="planet-stage" ref={hostRef} />
          <div className="pilot-hud">
            <div className="hud-item">Speed: <strong>{speed.toFixed(0)}</strong> {vehicle.type === 'air' ? 'kts' : 'km/h'}</div>
            <div className="hud-item">Fuel: <strong className={fuel < 20 ? 'hud-warn' : ''}>{fuel.toFixed(0)}%</strong></div>
            <div className="hud-item">Damage: <strong className={damage > 50 ? 'hud-warn' : ''}>{damage.toFixed(0)}%</strong></div>
            <div className="hud-item">View: <strong>{view === 'cockpit' ? 'Cockpit' : 'Chase'}</strong></div>
            <button type="button" className="kev-btn kev-btn-secondary" onClick={() => setView(view === 'cockpit' ? 'chase' : 'cockpit')}>
              Toggle view
            </button>
            <button type="button" className="kev-btn kev-btn-secondary" onClick={() => navigate(`/exam?field=${fieldId}`)}>
              Exit
            </button>
          </div>
        </>
      )}
    </div>
  )
}
