// XR immersive cockpit: physical controls you grab in VR (throttle, yoke,
// buttons). Maps controller grabs to pilot inputs. Falls back to flat mode.

import * as T from 'three'

// Build a physical cockpit rig around the player in XR mode.
// Returns { group, throttle, yoke, buttons } with grab handlers.
export function buildXRCockpit(vehicle, onInput) {
  const group = new T.Group()

  // cockpit frame
  const frame = new T.Mesh(
    new T.BoxGeometry(2, 1.5, 1),
    new T.MeshStandardMaterial({ color: 0x2a2a32, roughness: 0.7 })
  )
  frame.position.y = 1.2
  group.add(frame)

  // dashboard (instrument panel)
  const dash = new T.Mesh(
    new T.BoxGeometry(1.8, 0.6, 0.1),
    new T.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.5 })
  )
  dash.position.set(0, 1.3, -0.5)
  group.add(dash)

  // throttle lever (left hand)
  const throttle = new T.Group()
  const throttleBase = new T.Mesh(
    new T.BoxGeometry(0.1, 0.3, 0.1),
    new T.MeshStandardMaterial({ color: 0x4a7a9a })
  )
  throttle.add(throttleBase)
  const throttleHandle = new T.Mesh(
    new T.SphereGeometry(0.06, 12, 8),
    new T.MeshStandardMaterial({ color: 0xc9a227, emissive: 0xc9a227, emissiveIntensity: 0.5 })
  )
  throttleHandle.position.y = 0.2
  throttle.add(throttleHandle)
  throttle.position.set(-0.6, 1.0, -0.4)
  throttle.userData.control = 'throttle'
  group.add(throttle)

  // yoke (right hand)
  const yoke = new T.Group()
  const yokeColumn = new T.Mesh(
    new T.CylinderGeometry(0.02, 0.02, 0.4, 8),
    new T.MeshStandardMaterial({ color: 0x5a6a7a })
  )
  yoke.add(yokeColumn)
  const yokeGrip = new T.Mesh(
    new T.TorusGeometry(0.12, 0.02, 8, 16, Math.PI),
    new T.MeshStandardMaterial({ color: 0xc9a227, emissive: 0xc9a227, emissiveIntensity: 0.5 })
  )
  yokeGrip.rotation.x = Math.PI / 2
  yokeGrip.position.y = 0.2
  yoke.add(yokeGrip)
  yoke.position.set(0.3, 1.0, -0.4)
  yoke.userData.control = 'yoke'
  group.add(yoke)

  // action buttons (2: action + brake)
  const buttons = []
  for (let i = 0; i < 2; i++) {
    const btn = new T.Mesh(
      new T.CylinderGeometry(0.04, 0.04, 0.03, 12),
      new T.MeshStandardMaterial({ color: i === 0 ? 0x16a34a : 0xe2562a, emissive: i === 0 ? 0x16a34a : 0xe2562a, emissiveIntensity: 0.5 })
    )
    btn.position.set(-0.2 + i * 0.4, 1.0, -0.45)
    btn.userData.control = i === 0 ? 'action' : 'brake'
    group.add(btn)
    buttons.push(btn)
  }

  // HUD elements (text sprites for speed/altitude)
  const hud = new T.Group()
  hud.position.set(0, 1.5, -0.6)
  group.add(hud)

  return { group, throttle, yoke, buttons, hud }
}

// Track controller grabs and map to pilot inputs.
// Returns a function to call each frame with the XR input sources.
export function trackXRControls(cockpit, session, onInput) {
  const input = { throttle: 0, steer: 0, action: false, brake: false }
  const grabbed = { left: null, right: null }

  session.addEventListener('squeezestart', (e) => {
    const hand = e.inputSource.handedness
    // check if grabbing the throttle or yoke
    const ray = new T.Raycaster()
    const tempMatrix = new T.Matrix4()
    tempMatrix.identity().extractRotation(e.inputSource.targetRaySpace.matrixWorld)
    ray.ray.origin.setFromMatrixPosition(e.inputSource.targetRaySpace.matrixWorld)
    ray.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix)

    const throttleHit = ray.intersectObject(cockpit.throttle, true)
    const yokeHit = ray.intersectObject(cockpit.yoke, true)
    const btnHits = cockpit.buttons.map((b) => ray.intersectObject(b, true)).flat()

    if (throttleHit.length) {
      grabbed[hand] = 'throttle'
    } else if (yokeHit.length) {
      grabbed[hand] = 'yoke'
    } else if (btnHits.length) {
      const control = btnHits[0].object.userData.control
      if (control === 'action') input.action = true
      if (control === 'brake') input.brake = true
    }
  })

  session.addEventListener('squeezeend', (e) => {
    grabbed[e.inputSource.handedness] = null
  })

  session.addEventListener('selectstart', () => { input.action = true })
  session.addEventListener('selectend', () => { input.action = false })

  // per-frame update: read controller positions for grabbed controls
  return () => {
    for (const source of session.inputSources) {
      if (!source.handedness) continue
      const hand = source.handedness
      const control = grabbed[hand]
      if (!control) continue

      // thumbstick for fine control
      if (source.gamepad && source.gamepad.axes.length >= 4) {
        if (control === 'throttle') {
          input.throttle = -(source.gamepad.axes[3] || 0)  // right thumbstick Y
        } else if (control === 'yoke') {
          input.steer = source.gamepad.axes[2] || 0  // right thumbstick X
        }
      }
    }
    onInput(input)
  }
}
