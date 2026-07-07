import Matter from 'matter-js'

const { Engine, World, Bodies, Events } = Matter

export function createWorld(width, height) {
  const engine = Engine.create({
    gravity: { x: 0, y: 1.2 },
  })

  const floor = Bodies.rectangle(width / 2, height + 25, width * 2, 50, {
    isStatic: true,
    label: 'floor',
    friction: 0.5,
    restitution: 0.1,
  })
  const wallL = Bodies.rectangle(-25, height / 2, 50, height * 2, {
    isStatic: true,
    label: 'wall',
    friction: 0.3,
    restitution: 0.2,
  })
  const wallR = Bodies.rectangle(width + 25, height / 2, 50, height * 2, {
    isStatic: true,
    label: 'wall',
    friction: 0.3,
    restitution: 0.2,
  })

  World.add(engine.world, [floor, wallL, wallR])

  return { engine, floor, wallL, wallR }
}
