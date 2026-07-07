import { jitterColor } from '../utils/color.js'

const MAX_PARTICLES = 2048
// 各パーティクル: x, y, vx, vy, life, maxLife, r, g, b, size
const STRIDE = 10

export class ParticleSystem {
  constructor() {
    this._data = new Float32Array(MAX_PARTICLES * STRIDE)
    this._count = 0
    this._next = 0
  }

  emit(x, y, color, count = 12, speed = 4.5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const s = speed * (0.4 + Math.random() * 0.8)
      const life = 0.35 + Math.random() * 0.55
      const rgb = jitterColor(color, 0.2)
      const size = 4 + Math.random() * 6

      const idx = (this._next % MAX_PARTICLES) * STRIDE
      this._data[idx + 0] = x
      this._data[idx + 1] = y
      this._data[idx + 2] = Math.cos(angle) * s
      this._data[idx + 3] = Math.sin(angle) * s
      this._data[idx + 4] = life
      this._data[idx + 5] = life
      this._data[idx + 6] = rgb[0]
      this._data[idx + 7] = rgb[1]
      this._data[idx + 8] = rgb[2]
      this._data[idx + 9] = size

      this._next++
      this._count = Math.min(this._count + 1, MAX_PARTICLES)
    }
  }

  update(dt) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const idx = i * STRIDE
      if (this._data[idx + 4] <= 0) continue

      this._data[idx + 0] += this._data[idx + 2] * dt * 60
      this._data[idx + 1] += this._data[idx + 3] * dt * 60
      this._data[idx + 3] += 0.18 * dt * 60  // 重力
      this._data[idx + 2] *= Math.pow(0.92, dt * 60) // 空気抵抗
      this._data[idx + 4] -= dt
    }
  }

  // GPU転送用フラット配列を生成（生存パーティクルのみ）
  buildBuffers() {
    const positions = []
    const colors = []
    const lifes = []
    const sizes = []

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const idx = i * STRIDE
      if (this._data[idx + 4] <= 0) continue

      const life = this._data[idx + 4] / this._data[idx + 5]
      positions.push(this._data[idx + 0], this._data[idx + 1])
      colors.push(this._data[idx + 6], this._data[idx + 7], this._data[idx + 8])
      lifes.push(life)
      sizes.push(this._data[idx + 9])
    }

    return {
      positions: new Float32Array(positions),
      colors: new Float32Array(colors),
      lifes: new Float32Array(lifes),
      sizes: new Float32Array(sizes),
      count: positions.length / 2,
    }
  }
}
