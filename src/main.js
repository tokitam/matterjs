import Matter from 'matter-js'
import { WebGLRenderer } from './renderer/WebGLRenderer.js'
import { ParticleSystem } from './renderer/ParticleSystem.js'
import { createWorld } from './physics/world.js'
import { buildTower, removeBlocks, applyExplosion } from './physics/tower.js'
import { setupMouse } from './input/mouse.js'

const { Engine, Events, Runner } = Matter

const canvas = document.getElementById('canvas')

function resize() {
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
}
resize()

const renderer = new WebGLRenderer(canvas)
const particles = new ParticleSystem()

const W = canvas.width
const H = canvas.height

const { engine } = createWorld(W, H)
let blocks = buildTower(engine, W, H)

// 衝突パーティクル放出
Events.on(engine, 'collisionStart', (e) => {
  for (const pair of e.pairs) {
    const { bodyA, bodyB } = pair
    const speed = Math.sqrt(
      (bodyA.velocity.x - bodyB.velocity.x) ** 2 +
      (bodyA.velocity.y - bodyB.velocity.y) ** 2
    )
    if (speed < 1.5) continue

    const cx = (bodyA.position.x + bodyB.position.x) / 2
    const cy = (bodyA.position.y + bodyB.position.y) / 2

    const color = bodyA.neonColor || bodyB.neonColor || [1, 1, 1]
    const count = Math.min(4 + Math.floor(speed * 1.5), 24)
    particles.emit(cx, cy, color, count, speed * 0.8)
  }
})

setupMouse(canvas, engine, (x, y) => {
  applyExplosion(blocks, x, y)
  // クリック位置に直接パーティクル放出
  particles.emit(x, y, [1, 0.8, 0.3], 30, 6)
})

// スペースキーでリセット
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault()
    removeBlocks(engine, blocks)
    blocks = buildTower(engine, W, H)
  }
})

window.addEventListener('resize', () => {
  resize()
  renderer.resize(canvas.width, canvas.height)
})

// ゲームループ
let lastTime = null

function loop(now) {
  requestAnimationFrame(loop)

  if (lastTime === null) {
    lastTime = now
    return
  }

  const dt = Math.min((now - lastTime) / 1000, 0.05)
  lastTime = now

  Engine.update(engine, dt * 1000)
  particles.update(dt)
  renderer.drawScene(blocks, particles)
}

requestAnimationFrame(loop)
