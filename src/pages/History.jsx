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
  renaissance: {
    label: 'Renaissance Florence',
    year: '1500 CE',
    color: 0xd8b88a,
    story: 'You are an apprentice in Renaissance Florence. Complete tasks to learn about art, science, and humanism.',
    quests: [
      { id: 'workshop', title: 'Work in the artist\'s workshop', desc: 'Mix pigments and prepare a canvas. Learn about Renaissance art techniques.', done: false },
      { id: 'anatomy_theatre', title: 'Attend the anatomy theatre', desc: 'Watch a dissection. Learn about Renaissance medicine and the human body.', done: false },
      { id: 'printing_press', title: 'Use the printing press', desc: 'Print a page. Learn about the spread of knowledge in the Renaissance.', done: false },
    ],
  },
  enlightenment: {
    label: 'Enlightenment Paris',
    year: '1750 CE',
    color: 0xd8c8a8,
    story: 'You are a student in Enlightenment Paris. Complete tasks to learn about reason, science, and philosophy.',
    quests: [
      { id: 'salon', title: 'Attend a salon', desc: 'Discuss ideas with philosophers. Learn about the exchange of ideas in the Enlightenment.', done: false },
      { id: 'observatory', title: 'Observe at the observatory', desc: 'Look through a telescope. Learn about Enlightenment astronomy and the scientific method.', done: false },
      { id: 'cafe', title: 'Debate at a café', desc: 'Argue about liberty and government. Learn about Enlightenment political thought.', done: false },
    ],
  },
  twentieth_century: {
    label: '20th Century City',
    year: '1950 CE',
    color: 0x8a8a9a,
    story: 'You are a student in a 20th century city. Complete tasks to learn about technology, war, and social change.',
    quests: [
      { id: 'assembly_line', title: 'Work the assembly line', desc: 'Build a product step by step. Learn about mass production and Fordism.', done: false },
      { id: 'radio_station', title: 'Broadcast from the radio station', desc: 'Record a news bulletin. Learn about mass media and communication.', done: false },
      { id: 'space_race', title: 'Visit the space race exhibit', desc: 'See the first satellites. Learn about the Cold War and the space race.', done: false },
    ],
  },
  egypt: {
    label: 'Ancient Egypt',
    year: '2500 BCE',
    color: 0xd8b88a,
    story: 'You are a scribe in ancient Egypt. Complete tasks to learn about the pyramids, hieroglyphs, and the Nile.',
    quests: [
      { id: 'pyramid', title: 'Visit the Great Pyramid', desc: 'See the largest structure in the ancient world. Learn about Egyptian engineering and religion.', done: false },
      { id: 'hieroglyphs', title: 'Write hieroglyphs', desc: 'Carve a message in stone. Learn about Egyptian writing and record-keeping.', done: false },
      { id: 'nile', title: 'Sail the Nile', desc: 'Follow the river that feeds Egypt. Learn about agriculture and the annual flood.', done: false },
    ],
  },
  greece: {
    label: 'Ancient Greece',
    year: '450 BCE',
    color: 0xd8c8a8,
    story: 'You are a citizen of Athens. Complete tasks to learn about democracy, philosophy, and the Olympics.',
    quests: [
      { id: 'agora', title: 'Debate in the Agora', desc: 'Discuss politics with citizens. Learn about Athenian democracy and public life.', done: false },
      { id: 'academy', title: 'Study at the Academy', desc: 'Attend a lecture by a philosopher. Learn about Greek philosophy and science.', done: false },
      { id: 'olympics', title: 'Compete in the Olympics', desc: 'Run a race. Learn about the Olympic Games and Greek athletics.', done: false },
    ],
  },
  crusades: {
    label: 'The Crusades',
    year: '1150 CE',
    color: 0x8a8a9a,
    story: 'You are a knight on crusade. Complete tasks to learn about medieval warfare, religion, and the Holy Land.',
    quests: [
      { id: 'siege', title: 'Witness a siege', desc: 'See a castle under attack. Learn about medieval siege warfare and fortifications.', done: false },
      { id: 'pilgrimage', title: 'Join a pilgrimage', desc: 'Travel to a holy site. Learn about religion and pilgrimage in the Middle Ages.', done: false },
      { id: 'trade', title: 'Trade at a market', desc: 'Buy and sell goods. Learn about trade between Europe and the East.', done: false },
    ],
  },
  cold_war: {
    label: 'The Cold War',
    year: '1962 CE',
    color: 0x4a4a6a,
    story: 'You are a citizen during the Cold War. Complete tasks to learn about nuclear tension, the space race, and espionage.',
    quests: [
      { id: 'berlin_wall', title: 'Visit the Berlin Wall', desc: 'See the divided city. Learn about the Iron Curtain and divided Germany.', done: false },
      { id: 'space_race', title: 'Watch a rocket launch', desc: 'See the space race up close. Learn about the competition to reach space.', done: false },
      { id: 'duck_and_cover', title: 'Practice duck and cover', desc: 'Learn civil defense drills. Learn about nuclear fear and preparation.', done: false },
    ],
  },
  south_africa: {
    label: 'South Africa',
    year: '1990 CE',
    color: 0x8a6a4a,
    story: 'You are a citizen of South Africa. Complete tasks to learn about apartheid, resistance, and democracy.',
    quests: [
      { id: 'township', title: 'Visit a township', desc: 'See how people lived under apartheid. Learn about segregation and daily life.', done: false },
      { id: 'robben_island', title: 'Tour Robben Island', desc: 'See the prison where Mandela was held. Learn about the fight against apartheid.', done: false },
      { id: 'election', title: 'Vote in the first free election', desc: 'Cast a ballot. Learn about the end of apartheid and the birth of democracy.', done: false },
    ],
  },
  drc: {
    label: 'Democratic Republic of Congo',
    year: '1960 CE',
    color: 0x3a5a3a,
    story: 'You are a citizen of the newly independent DRC. Complete tasks to learn about colonialism, independence, and resources.',
    quests: [
      { id: 'independence', title: 'Celebrate independence', desc: 'Witness the end of colonial rule. Learn about decolonization in Africa.', done: false },
      { id: 'mining', title: 'Visit a mine', desc: 'See the country\'s mineral wealth. Learn about resources and economic development.', done: false },
      { id: 'river', title: 'Travel the Congo River', desc: 'Follow the great river. Learn about geography and transportation in the DRC.', done: false },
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
    } else if (eraId === 'renaissance') {
      // artist's workshop
      const workshop = new T.Mesh(new T.BoxGeometry(10, 6, 8), new T.MeshStandardMaterial({ color: 0xd8b88a }))
      workshop.position.set(-10, 3, 0)
      scene.add(workshop)
      // anatomy theatre (circular)
      const theatre = new T.Mesh(new T.CylinderGeometry(6, 6, 5, 16), new T.MeshStandardMaterial({ color: 0xc8a06a }))
      theatre.position.set(10, 2.5, -5)
      scene.add(theatre)
      // printing press
      const press = new T.Mesh(new T.BoxGeometry(2, 2, 1), new T.MeshStandardMaterial({ color: 0x8a6a4a }))
      press.position.set(5, 1, 8)
      scene.add(press)
    } else if (eraId === 'enlightenment') {
      // salon (elegant townhouse)
      const salon = new T.Mesh(new T.BoxGeometry(12, 8, 8), new T.MeshStandardMaterial({ color: 0xd8c8a8 }))
      salon.position.set(-8, 4, 0)
      scene.add(salon)
      // observatory (dome)
      const observatory = new T.Mesh(new T.SphereGeometry(5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0x8a8a9a }))
      observatory.position.set(12, 0, -8)
      scene.add(observatory)
      // café
      const cafe = new T.Mesh(new T.BoxGeometry(8, 5, 6), new T.MeshStandardMaterial({ color: 0xa89888 }))
      cafe.position.set(5, 2.5, 10)
      scene.add(cafe)
    } else if (eraId === 'twentieth_century') {
      // factory with assembly line
      const factory = new T.Mesh(new T.BoxGeometry(25, 6, 15), new T.MeshStandardMaterial({ color: 0x5a6a7a }))
      factory.position.set(0, 3, 0)
      scene.add(factory)
      // radio station tower
      const tower = new T.Mesh(new T.CylinderGeometry(0.5, 0.8, 20, 8), new T.MeshStandardMaterial({ color: 0x8a8a9a }))
      tower.position.set(20, 10, -10)
      scene.add(tower)
      // rocket/space exhibit
      const rocket = new T.Mesh(new T.ConeGeometry(1, 6, 8), new T.MeshStandardMaterial({ color: 0xd0c8b8 }))
      rocket.position.set(-15, 3, 5)
      scene.add(rocket)
    } else if (eraId === 'egypt') {
      // pyramids
      const pyramid = new T.Mesh(new T.ConeGeometry(10, 12, 4), new T.MeshStandardMaterial({ color: 0xd8b88a }))
      pyramid.position.set(-15, 6, -10)
      scene.add(pyramid)
      // sphinx
      const sphinx = new T.Mesh(new T.BoxGeometry(6, 3, 3), new T.MeshStandardMaterial({ color: 0xc8a06a }))
      sphinx.position.set(0, 1.5, -5)
      scene.add(sphinx)
      // nile river
      const nile = new T.Mesh(new T.BoxGeometry(40, 0.1, 8), new T.MeshStandardMaterial({ color: 0x1a5f9e }))
      nile.position.set(10, 0.05, 10)
      scene.add(nile)
    } else if (eraId === 'greece') {
      // parthenon
      const parthenon = new T.Mesh(new T.BoxGeometry(12, 8, 8), new T.MeshStandardMaterial({ color: 0xd8c8a8 }))
      parthenon.position.set(-10, 4, 0)
      scene.add(parthenon)
      // agora (open square)
      const agora = new T.Mesh(new T.CylinderGeometry(8, 8, 0.1, 16), new T.MeshStandardMaterial({ color: 0xc8a06a }))
      agora.position.set(10, 0.05, 5)
      scene.add(agora)
      // olympic stadium
      const stadium = new T.Mesh(new T.CylinderGeometry(10, 10, 5, 16), new T.MeshStandardMaterial({ color: 0xb8a888 }))
      stadium.position.set(15, 2.5, -10)
      scene.add(stadium)
    } else if (eraId === 'crusades') {
      // castle walls
      for (let i = 0; i < 4; i++) {
        const wall = new T.Mesh(new T.BoxGeometry(15, 8, 2), new T.MeshStandardMaterial({ color: 0x8a8a9a }))
        const th = (i / 4) * Math.PI * 2
        wall.position.set(Math.cos(th) * 12, 4, Math.sin(th) * 12)
        wall.rotation.y = th
        scene.add(wall)
      }
      // keep
      const keep = new T.Mesh(new T.BoxGeometry(8, 12, 8), new T.MeshStandardMaterial({ color: 0x9a9aaa }))
      keep.position.set(0, 6, 0)
      scene.add(keep)
      // market stalls
      for (let i = 0; i < 4; i++) {
        const stall = new T.Mesh(new T.BoxGeometry(2, 2, 1), new T.MeshStandardMaterial({ color: 0x8a6a4a }))
        stall.position.set(-8 + i * 3, 1, 15)
        scene.add(stall)
      }
    } else if (eraId === 'cold_war') {
      // berlin wall
      const wall = new T.Mesh(new T.BoxGeometry(20, 4, 1), new T.MeshStandardMaterial({ color: 0x8a8a9a }))
      wall.position.set(0, 2, 0)
      scene.add(wall)
      // watchtower
      const tower = new T.Mesh(new T.CylinderGeometry(1, 1, 8, 8), new T.MeshStandardMaterial({ color: 0x4a4a4f }))
      tower.position.set(-10, 4, -5)
      scene.add(tower)
      // rocket
      const rocket = new T.Mesh(new T.ConeGeometry(1, 6, 8), new T.MeshStandardMaterial({ color: 0xd0c8b8 }))
      rocket.position.set(15, 3, -10)
      scene.add(rocket)
    } else if (eraId === 'south_africa') {
      // township houses
      for (let i = 0; i < 6; i++) {
        const house = new T.Mesh(new T.BoxGeometry(3, 3, 3), new T.MeshStandardMaterial({ color: 0x8a6a4a }))
        house.position.set(-10 + (i % 3) * 5, 1.5, -5 + Math.floor(i / 3) * 6)
        scene.add(house)
      }
      // robben island prison
      const prison = new T.Mesh(new T.BoxGeometry(10, 5, 8), new T.MeshStandardMaterial({ color: 0x4a4a4f }))
      prison.position.set(15, 2.5, -10)
      scene.add(prison)
      // polling station
      const polling = new T.Mesh(new T.BoxGeometry(5, 3, 4), new T.MeshStandardMaterial({ color: 0xd8c8a8 }))
      polling.position.set(5, 1.5, 10)
      scene.add(polling)
    } else if (eraId === 'drc') {
      // independence square
      const square = new T.Mesh(new T.CylinderGeometry(10, 10, 0.1, 16), new T.MeshStandardMaterial({ color: 0xd8b88a }))
      square.position.set(0, 0.05, 0)
      scene.add(square)
      // mine
      const mine = new T.Mesh(new T.BoxGeometry(8, 4, 6), new T.MeshStandardMaterial({ color: 0x4a4a4f }))
      mine.position.set(-15, 2, -10)
      scene.add(mine)
      // congo river
      const river = new T.Mesh(new T.BoxGeometry(40, 0.1, 10), new T.MeshStandardMaterial({ color: 0x1a5f9e }))
      river.position.set(10, 0.05, 10)
      scene.add(river)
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
