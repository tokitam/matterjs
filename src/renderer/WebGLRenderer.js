import blockVert from './shaders/block.vert?raw'
import blockFrag from './shaders/block.frag?raw'
import particleVert from './shaders/particle.vert?raw'
import particleFrag from './shaders/particle.frag?raw'
import quadVert from './shaders/quad.vert?raw'
import bloomFrag from './shaders/bloom.frag?raw'
import compositeFrag from './shaders/composite.frag?raw'

function compileShader(gl, type, src) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, src)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader))
  }
  return shader
}

function createProgram(gl, vertSrc, fragSrc) {
  const prog = gl.createProgram()
  gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, vertSrc))
  gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, fragSrc))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog))
  }
  return prog
}

function createFBO(gl, w, h) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  const fbo = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)

  return { fbo, tex }
}

export class WebGLRenderer {
  constructor(canvas) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true })
    if (!gl) throw new Error('WebGL not supported')
    this.gl = gl

    this._blockProg = createProgram(gl, blockVert, blockFrag)
    this._particleProg = createProgram(gl, particleVert, particleFrag)
    this._bloomProg = createProgram(gl, quadVert, bloomFrag)
    this._compositeProg = createProgram(gl, quadVert, compositeFrag)

    this._initBlockBuffers()
    this._initParticleBuffers()
    this._initQuadBuffer()

    this.resize(canvas.width, canvas.height)
  }

  resize(w, h) {
    const gl = this.gl
    this.width = w
    this.height = h

    if (this._sceneFBO) {
      gl.deleteTexture(this._sceneFBO.tex)
      gl.deleteFramebuffer(this._sceneFBO.fbo)
      gl.deleteTexture(this._blurHFBO.tex)
      gl.deleteFramebuffer(this._blurHFBO.fbo)
      gl.deleteTexture(this._blurVFBO.tex)
      gl.deleteFramebuffer(this._blurVFBO.fbo)
    }

    this._sceneFBO = createFBO(gl, w, h)
    this._blurHFBO = createFBO(gl, w, h)
    this._blurVFBO = createFBO(gl, w, h)
  }

  _initBlockBuffers() {
    const gl = this.gl
    // 最大100ブロック × 4頂点 × (2+2+3+1) floats
    const maxBlocks = 100
    const floatsPerVert = 8
    const vertsPerBlock = 4

    this._blockBuf = gl.createBuffer()
    this._blockData = new Float32Array(maxBlocks * vertsPerBlock * floatsPerVert)

    this._blockIdxBuf = gl.createBuffer()
    // 最大100ブロック × 6インデックス
    const indices = new Uint16Array(maxBlocks * 6)
    for (let i = 0; i < maxBlocks; i++) {
      const v = i * 4
      const idx = i * 6
      indices[idx + 0] = v + 0; indices[idx + 1] = v + 1; indices[idx + 2] = v + 2
      indices[idx + 3] = v + 2; indices[idx + 4] = v + 3; indices[idx + 5] = v + 0
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this._blockIdxBuf)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
  }

  _initParticleBuffers() {
    const gl = this.gl
    const MAX = 2048
    this._partPosBuf = gl.createBuffer()
    this._partColBuf = gl.createBuffer()
    this._partLifeBuf = gl.createBuffer()
    this._partSizeBuf = gl.createBuffer()
  }

  _initQuadBuffer() {
    const gl = this.gl
    this._quadBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this._quadBuf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,  1, -1,  1,  1,
      -1, -1,  1,  1, -1,  1,
    ]), gl.STATIC_DRAW)
  }

  _buildBlockData(blocks) {
    const data = this._blockData
    let offset = 0

    for (const block of blocks) {
      const { x, y } = block.position
      const angle = block.angle
      const w = 62 / 2
      const h = 26 / 2
      const [r, g, b] = block.neonColor
      // 速度に応じた輝度変動
      const spd = Math.sqrt(block.velocity.x ** 2 + block.velocity.y ** 2)
      const brightness = 1.0 + Math.min(spd * 0.04, 0.8)

      const cos = Math.cos(angle)
      const sin = Math.sin(angle)

      // 4コーナー: BL, BR, TR, TL
      const corners = [
        [-w, -h], [w, -h], [w, h], [-w, h],
      ]
      const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]]

      for (let i = 0; i < 4; i++) {
        const [lx, ly] = corners[i]
        const wx = x + lx * cos - ly * sin
        const wy = y + lx * sin + ly * cos
        data[offset++] = wx
        data[offset++] = wy
        data[offset++] = uvs[i][0]
        data[offset++] = uvs[i][1]
        data[offset++] = r
        data[offset++] = g
        data[offset++] = b
        data[offset++] = brightness
      }
    }

    return offset
  }

  drawScene(blocks, particleSystem) {
    const gl = this.gl

    // --- シーンFBOに描画 ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, this._sceneFBO.fbo)
    gl.viewport(0, 0, this.width, this.height)
    gl.clearColor(0.02, 0.0, 0.05, 1.0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    // ブロックは不透明描画
    gl.disable(gl.BLEND)
    this._drawBlocks(blocks)

    // パーティクルは additive blend で発光感を出す
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    this._drawParticles(particleSystem)

    // --- ブルームH パス ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, this._blurHFBO.fbo)
    gl.clear(gl.COLOR_BUFFER_BIT)
    this._drawBloom(this._sceneFBO.tex, [1, 0])

    // --- ブルームV パス ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, this._blurVFBO.fbo)
    gl.clear(gl.COLOR_BUFFER_BIT)
    this._drawBloom(this._blurHFBO.tex, [0, 1])

    // --- 合成パス: canvas に直接描画 ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, this.width, this.height)
    gl.disable(gl.BLEND)
    gl.clear(gl.COLOR_BUFFER_BIT)
    this._drawComposite()
  }

  _drawBlocks(blocks) {
    if (blocks.length === 0) return
    const gl = this.gl
    const prog = this._blockProg
    gl.useProgram(prog)

    const floatBytes = 4
    const stride = 8 * floatBytes

    const vertCount = this._buildBlockData(blocks)
    gl.bindBuffer(gl.ARRAY_BUFFER, this._blockBuf)
    gl.bufferData(gl.ARRAY_BUFFER, this._blockData.subarray(0, vertCount), gl.DYNAMIC_DRAW)

    const aPos = gl.getAttribLocation(prog, 'aPosition')
    const aUV = gl.getAttribLocation(prog, 'aUV')
    const aCol = gl.getAttribLocation(prog, 'aColor')
    const aBri = gl.getAttribLocation(prog, 'aBrightness')

    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, stride, 0)
    gl.enableVertexAttribArray(aUV)
    gl.vertexAttribPointer(aUV, 2, gl.FLOAT, false, stride, 2 * floatBytes)
    gl.enableVertexAttribArray(aCol)
    gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, stride, 4 * floatBytes)
    gl.enableVertexAttribArray(aBri)
    gl.vertexAttribPointer(aBri, 1, gl.FLOAT, false, stride, 7 * floatBytes)

    gl.uniform2f(gl.getUniformLocation(prog, 'uResolution'), this.width, this.height)

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this._blockIdxBuf)
    gl.drawElements(gl.TRIANGLES, blocks.length * 6, gl.UNSIGNED_SHORT, 0)
  }

  _drawParticles(particleSystem) {
    const { positions, colors, lifes, sizes, count } = particleSystem.buildBuffers()
    if (count === 0) return

    const gl = this.gl
    const prog = this._particleProg
    gl.useProgram(prog)

    gl.uniform2f(gl.getUniformLocation(prog, 'uResolution'), this.width, this.height)

    const aPos = gl.getAttribLocation(prog, 'aPosition')
    gl.bindBuffer(gl.ARRAY_BUFFER, this._partPosBuf)
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const aCol = gl.getAttribLocation(prog, 'aColor')
    gl.bindBuffer(gl.ARRAY_BUFFER, this._partColBuf)
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(aCol)
    gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, 0, 0)

    const aLife = gl.getAttribLocation(prog, 'aLife')
    gl.bindBuffer(gl.ARRAY_BUFFER, this._partLifeBuf)
    gl.bufferData(gl.ARRAY_BUFFER, lifes, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(aLife)
    gl.vertexAttribPointer(aLife, 1, gl.FLOAT, false, 0, 0)

    const aSize = gl.getAttribLocation(prog, 'aSize')
    gl.bindBuffer(gl.ARRAY_BUFFER, this._partSizeBuf)
    gl.bufferData(gl.ARRAY_BUFFER, sizes, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(aSize)
    gl.vertexAttribPointer(aSize, 1, gl.FLOAT, false, 0, 0)

    gl.drawArrays(gl.POINTS, 0, count)
  }

  _drawBloom(srcTex, direction) {
    const gl = this.gl
    const prog = this._bloomProg
    gl.useProgram(prog)
    gl.disable(gl.BLEND)

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, srcTex)
    gl.uniform1i(gl.getUniformLocation(prog, 'uTexture'), 0)
    gl.uniform2f(gl.getUniformLocation(prog, 'uResolution'), this.width, this.height)
    gl.uniform2f(gl.getUniformLocation(prog, 'uDirection'), direction[0], direction[1])

    this._drawQuad(prog)
  }

  _drawComposite() {
    const gl = this.gl
    const prog = this._compositeProg
    gl.useProgram(prog)

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this._sceneFBO.tex)
    gl.uniform1i(gl.getUniformLocation(prog, 'uScene'), 0)

    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this._blurVFBO.tex)
    gl.uniform1i(gl.getUniformLocation(prog, 'uBloom'), 1)

    gl.uniform1f(gl.getUniformLocation(prog, 'uBloomStrength'), 3.5)

    this._drawQuad(prog)
  }

  _drawQuad(prog) {
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this._quadBuf)
    const aPos = gl.getAttribLocation(prog, 'aPosition')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }
}
