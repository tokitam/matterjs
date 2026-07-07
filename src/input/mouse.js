import Matter from 'matter-js'

const { Mouse, MouseConstraint, World } = Matter

export function setupMouse(canvas, engine, onExplode) {
  const mouse = Mouse.create(canvas)

  const mouseConstraint = MouseConstraint.create(engine, {
    mouse,
    constraint: {
      stiffness: 0.15,
      render: { visible: false },
    },
  })

  World.add(engine.world, mouseConstraint)

  // クリック時: ドラッグでなければ爆発を起こす
  let dragStartPos = null
  let dragMoved = false

  canvas.addEventListener('mousedown', (e) => {
    dragStartPos = { x: e.offsetX, y: e.offsetY }
    dragMoved = false
  })

  canvas.addEventListener('mousemove', (e) => {
    if (dragStartPos) {
      const dx = e.offsetX - dragStartPos.x
      const dy = e.offsetY - dragStartPos.y
      if (Math.sqrt(dx * dx + dy * dy) > 5) dragMoved = true
    }
  })

  canvas.addEventListener('mouseup', (e) => {
    if (!dragMoved) {
      onExplode(e.offsetX, e.offsetY)
    }
    dragStartPos = null
  })

  return mouseConstraint
}
