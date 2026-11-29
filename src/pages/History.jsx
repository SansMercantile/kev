/**
 * History — walk through ancient Rome, a medieval castle, and an industrial
 * factory with story quests and NPCs. Students complete historical missions
 * and learn how people lived in each era.
 *
 * Route: /history?era=rome
 */
import React, { useEffect, useRef, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { PointerTap } from '../lib/pointerTap'
import '../styles/planets.css'

const ERAS = {
  rome: {
    label: 'Ancient Rome',
    year: '50 BCE',
    color: 0xc8a06a,
    story: 'You are a Roman citizen in the Forum. Complete tasks to learn about daily life in the Republic.',
    quests: [
      { id: 'forum', title: 'Visit the Forum', desc: 'The center of Roman political life. Find the Senate House.', done: false },
      { id: 'colosseum', title: 'See the Colosseum', desc: 'Watch gladiators train. Learn about Roman entertainment.', done: false },
      { id: 'aqueduct', title: 'Follow the aqueduct', desc: 'Trace the water supply. Learn about Roman engineering.', done: false },
    ],
  },
  medieval: {
    label: 'Medieval Castle',
    year: '1200 CE',
    color: 0x8a8a9a,
    story: 'You are a squire in a medieval castle. Complete tasks to learn about feudal life.',
    quests: [
      { id: 'great_hall', title: 'Attend the Great Hall', desc: 'Meet the lord. Learn about feudal hierarchy.', done: false },
      { id: 'blacksmith', title: 'Visit the blacksmith', desc: 'See how armor is made. Learn about medieval crafts.', done: false },
      { id: 'chapel', title: 'Pray in the chapel', desc: 'Learn about the role of the Church in medieval life.', done: false },
    ],
  },
  industrial: {
    label: 'Industrial Factory',
    year: '1850 CE',
    color: 0x5a6a7a,
    story: 'You are a worker in an industrial factory. Complete tasks to learn about the Industrial Revolution.',
    quests: [
      { id: 'loom', title: 'Operate the power loom', desc: 'See how textiles are mass-produced. Learn about mechanization.', done: false },
      { id: 'engine', title: 'Stoke the steam engine', desc: 'Feed the boiler. Learn about steam power.', done: false },
      { id: 'foreman', title: 'Report to the foreman', desc: 'Learn about factory labor and working conditions.', done: false },
    ],
  },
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

export default function History() {
  const hostRef = useRef(null)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const eraId = ERAS[searchParams.get('era')] ? searchParams.get('era') : 'rome'
  const era = ERAS[eraId]

  const [stage, setStage] = useState('intro')  // intro | explore | quest | complete
  const [message, setMessage] = useState(era.story)
  const [currentQuest, setCurrentQuest] = useState(0)
  const [questsDone, setQuestsDone] = useState(new Set())

  const stateRef = useRef({ stage, currentQuest, questsDone, era })
  useEffect(() => { stateRef.current = { stage, currentQuest, questsDone, era } }, [stage, currentQuest, questsDone, era])

  useEffect(() => {
    if (stage !== 'explore') return undefined
    const el = hostRef.current
    if (!el) return undefined
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.ACESFilmicToneMapping
    el.appendChild(renderer.domElement)

    const scene = new T.Scene()
    scene.background = new T.Color(eraId === 'rome' ? '#d8b88a' : eraId === 'medieval' ? '#8a8a7a' : '#4a4a4f')
    const camera = new T.PerspectiveCamera(50, 1, 0.1, 500)
    camera.position.set(20, 15, 30)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.target.set(0, 3, 0)
    controls.maxDistance = 100

    // ground
    const ground = new T.Mesh(new T.CircleGeometry(80, 64), new T.MeshStandardMaterial({ color: eraId === 'rome' ? 0xc8a06a : eraId === 'medieval' ? 0x6a6a5a : 0x3a3a3f, roughness: 0.9 }))
    ground.rotation.x = -Math.PI / 2
    scene.add(ground)

    // era-specific structures
    if (eraId === 'rome') {
      // colosseum
      const colosseum = new T.Mesh(new T.CylinderGeometry(15, 15, 8, 32), new T.MeshStandardMaterial({ color: 0xc8a06a }))
      colosseum.position.set(-20, 4, 0)
      scene.add(colosseum)
      // forum columns
      for (let i = 0; i < 6; i++) {
        const col = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 8, 8), new T.MeshStandardMaterial({ color: 0xd8c8a8 }))
        col.position.set(-5 + i * 2, 4, 10)
        scene.add(col)
      }
      // aqueduct
      for (let i = 0; i < 5; i++) {
        const arch = new T.Mesh(new T.TorusGeometry(2, 0.5, 8, 16, Math.PI), new T.MeshStandardMaterial({ color: 0xb8a888 }))
        arch.position.set(10 + i * 4, 4, -15)
        arch.rotation.x = Math.PI / 2
        scene.add(arch)
      }
    } else if (eraId === 'medieval') {
      // castle keep
      const keep = new T.Mesh(new T.BoxGeometry(12, 10, 10), new T.MeshStandardMaterial({ color: 0x8a8a9a }))
      keep.position.set(0, 5, 0)
      scene.add(keep)
      // towers
      for (let i = 0; i < 4; i++) {
        const th = (i / 4) * Math.PI * 2
        const tower = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 12, 8), new T.MeshStandardMaterial({ color: 0x9a9aaa }))
        tower.position.set(Math.cos(th) * 10, 6, Math.sin(th) * 10)
        scene.add(tower)
      }
      // chapel
      const chapel = new T.Mesh(new T.BoxGeometry(6, 8, 4), new T.MeshStandardMaterial({ color: 0xa89888 }))
      chapel.position.set(15, 4, 5)
      scene.add(chapel)
    } else if (eraId === 'industrial') {
      // factory building
      const factory = new T.Mesh(new T.BoxGeometry(20, 8, 12), new T.MeshStandardMaterial({ color: 0x5a6a7a }))
      factory.position.set(0, 4, 0)
      scene.add(factory)
      // smokestacks
      for (let i = 0; i < 3; i++) {
        const stack = new T.Mesh(new T.CylinderGeometry(1, 1.5, 15, 8), new T.MeshStandardMaterial({ color: 0x4a4a4f }))
        stack.position.set(-5 + i * 5, 7.5, -10)
        scene.add(stack)
      }
      // power loom
      const loom = new T.Mesh(new T.BoxGeometry(3, 2, 2), new T.MeshStandardMaterial({ color: 0x8a6a4a }))
      loom.position.set(5, 1, 5)
      scene.add(loom)
    }

    scene.add(new T.AmbientLight(0xffffff, 0.6))
    const sun = new T.DirectionalLight(0xfff5e8, 1.2)
    sun.position.set(50, 100, 50)
    scene.add(sun)

    // NPC markers (quest targets)
    const npcs = []
    era.quests.forEach((quest, i) => {
      const npc = new T.Mesh(new T.SphereGeometry(0.5, 12, 8), new T.MeshStandardMaterial({ color: 0xc9a227, emissive: 0xc9a227, emissiveIntensity: 0.5 }))
      npc.position.set(-10 + i * 8, 1, 5)
      npc.userData.questId = quest.id
      npc.userData.questIndex = i
      scene.add(npc)
      npcs.push(npc)
    })

    // picking
    const raycaster = new T.Raycaster()
    const pointer = new T.Vector2()
    const tap = new PointerTap()
    const down = (e) => tap.down(e.pointerId, e.clientX, e.clientY, e.pointerType === 'touch' ? 12 : 5)
    const move = (e) => tap.move(e.pointerId, e.clientX, e.clientY)
    const up = (e) => {
      if (!tap.up(e.pointerId, e.clientX, e.clientY)) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(npcs, false)
      if (hits[0]) {
        const questIndex = hits[0].object.userData.questIndex
        const quest = era.quests[questIndex]
        const s = stateRef.current
        if (!s.questsDone.has(quest.id)) {
          setMessage(`${quest.title}: ${quest.desc}`)
          setCurrentQuest(questIndex)
        } else {
          setMessage(`You've already completed "${quest.title}". ${s.questsDone.size === era.quests.length ? 'All quests done!' : 'Find the next quest.'}`)
        }
      }
    }
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up)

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
      // pulse quest markers
      npcs.forEach((npc, i) => {
        if (!stateRef.current.questsDone.has(era.quests[i].id)) {
          npc.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3 + i) * 0.2)
        } else {
          npc.material.emissiveIntensity = 0.2
        }
      })
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      controls.dispose()
      renderer.dispose()
      el.removeChild(renderer.domElement)
    }
  }, [stage, eraId])

  const completeQuest = (questId) => {
    const next = new Set(questsDone)
    next.add(questId)
    setQuestsDone(next)
    if (next.size === era.quests.length) {
      setStage('complete')
      setMessage(`✓ All quests complete! You've learned about ${era.label}.`)
    } else {
      setMessage(`Quest complete! ${era.quests.length - next.size} remaining.`)
    }
  }

  return (
    <div className="planet-page">
      <header className="planet-header">
        <div className="planet-title">
          <span className="planet-kicker">History — {era.year}</span>
          <h1>{era.label}</h1>
          <span className="planet-sub">{era.story}</span>
        </div>
        <div className="body-selector">
          {Object.entries(ERAS).map(([id, e]) => (
            <button key={id} type="button"
              className={eraId === id ? 'body-btn active' : 'body-btn'}
              onClick={() => { setStage('intro'); setQuestsDone(new Set()); window.location.search = `?era=${id}` }}>
              {e.label}
            </button>
          ))}
        </div>
      </header>

      {stage === 'intro' && (
        <div className="story-panel">
          <h2>{era.label}</h2>
          <p>{era.story}</p>
          <div className="quest-list">
            <h3>Your quests:</h3>
            <ul>
              {era.quests.map((q) => <li key={q.id}>{q.title}</li>)}
            </ul>
          </div>
          <button className="kev-btn kev-btn-primary" onClick={() => setStage('explore')}>
            Begin exploring
          </button>
        </div>
      )}

      {stage === 'explore' && (
        <>
          <div className="planet-stage" ref={hostRef} />
          <footer className="garage-status">
            <div className="status-message">{message}</div>
            {currentQuest !== null && !questsDone.has(era.quests[currentQuest].id) && (
              <button className="kev-btn kev-btn-primary" onClick={() => completeQuest(era.quests[currentQuest].id)}>
                Complete: {era.quests[currentQuest].title}
              </button>
            )}
            <div className="quest-progress">{questsDone.size}/{era.quests.length} quests complete</div>
          </footer>
        </>
      )}

      {stage === 'complete' && (
        <div className="story-panel">
          <h2>✓ {era.label} complete</h2>
          <p>You've learned about life in {era.label}. You completed all {era.quests.length} quests.</p>
          <div className="case-actions">
            <button className="kev-btn kev-btn-primary" onClick={() => navigate('/enrollment')}>
              Back to my subjects
            </button>
            <button className="kev-btn kev-btn-secondary" onClick={() => { setStage('intro'); setQuestsDone(new Set()) }}>
              Explore another era
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
