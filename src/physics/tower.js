import Matter from 'matter-js'
import { paletteColor } from '../utils/color.js'

const { Bodies, World, Body } = Matter

const BLOCK_W = 62
const BLOCK_H = 26
const COLS = 3
const ROWS = 14

export function buildTower(engine, canvasWidth, canvasHeight) {
  const blocks = []
  const totalW = COLS * BLOCK_W + (COLS - 1) * 4
  const startX = (canvasWidth - totalW) / 2 + BLOCK_W / 2
  // 床面は y = canvasHeight なので、底辺がちょうど床に接する位置
  const startY = canvasHeight - BLOCK_H / 2

  for (let row = 0; row < ROWS; row++) {
    // 煉瓦積みパターン: 偶数段と奇数段を交互にずらす
    const offset = (row % 2 === 0) ? 0 : BLOCK_W * 0.5

    for (let col = 0; col < COLS; col++) {
      const x = startX + col * (BLOCK_W + 4) + offset
      const y = startY - row * (BLOCK_H + 1)

      const body = Bodies.rectangle(x, y, BLOCK_W, BLOCK_H, {
        friction: 0.5,
        frictionAir: 0.01,
        restitution: 0.15,
        density: 0.003,
        label: 'block',
      })

      const colorIndex = row % 6
      body.neonColor = paletteColor(colorIndex)
      body.colorIndex = colorIndex

      blocks.push(body)
    }
  }

  World.add(engine.world, blocks)
  return blocks
}

export function removeBlocks(engine, blocks) {
  World.remove(engine.world, blocks)
}

export function applyExplosion(blocks, x, y, radius = 160, strength = 0.045) {
  for (const block of blocks) {
    const dx = block.position.x - x
    const dy = block.position.y - y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < radius && dist > 0.1) {
      const force = strength * (1 - dist / radius)
      Body.applyForce(block, block.position, {
        x: (dx / dist) * force,
        y: (dy / dist) * force - force * 0.3, // 少し上向きに
      })
    }
  }
}
