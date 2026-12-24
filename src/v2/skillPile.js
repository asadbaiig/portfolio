import Matter from 'matter-js';

const { Bodies, Body, Composite, Engine } = Matter;
const WALL = 200;
const STEP = 1000 / 60; // the longest step matter-js accepts without a warning

// Drops the skill buttons into their box as solid objects. They stay real buttons: only their transform changes.
export default function createPile(box, chips) {
  const engine = Engine.create({ gravity: { y: 1.1 }, enableSleeping: true });
  let width = 0, height = 0, walls = [], frame = 0, held = null, active = false, last = 0;
  const bodies = chips.map(chip => {
    const w = chip.offsetWidth, h = chip.offsetHeight;
    return Object.assign(Bodies.rectangle(0, 0, w, h, { chamfer: { radius: h / 2 - 1, quality: innerWidth < 760 ? 1 : 3 }, restitution: 0.35, friction: 0.25, frictionAir: 0.012, density: 0.001 }), { w, h });
  });

  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || (w === width && h === height)) return;
    width = w; height = h;
    Composite.remove(engine.world, walls);
    const side = { isStatic: true, friction: 0.4 };
    walls = [
      Bodies.rectangle(w / 2, h + WALL / 2, w + WALL * 2, WALL, side),
      Bodies.rectangle(-WALL / 2, h / 2 - 1000, WALL, h + 3000, side),
      Bodies.rectangle(w + WALL / 2, h / 2 - 1000, WALL, h + 3000, side),
    ];
    Composite.add(engine.world, walls);
    bodies.forEach(b => {
      Matter.Sleeping.set(b, false);
      Body.setPosition(b, { x: Math.min(Math.max(b.position.x, b.w / 2), w - b.w / 2), y: Math.min(b.position.y, h - b.h / 2) });
    });
  };

  fit();
  bodies.forEach((b, i) => {
    const across = ((i * 0.382) % 1) * 0.8 + 0.1;
    Body.setPosition(b, { x: Math.min(Math.max(across * width, b.w / 2), width - b.w / 2), y: -60 - i * 62 });
    Body.setAngle(b, ((i * 7) % 5 - 2) * 0.16);
  });
  Composite.add(engine.world, bodies);

  const draw = () => bodies.forEach((b, i) => {
    chips[i].style.transform = `translate(${b.position.x - b.w / 2}px,${b.position.y - b.h / 2}px) rotate(${b.angle}rad)`;
  });
  const loop = now => {
    const gap = Math.min(50, now - last); last = now;
    if (held) {
      // Pull the held chip after the pointer, and keep it inside the box.
      const x = Math.min(Math.max(held.x, held.body.w / 2), width - held.body.w / 2), y = Math.min(held.y, height - held.body.h / 2);
      Body.setVelocity(held.body, { x: (x - held.body.position.x) * 0.28, y: (y - held.body.position.y) * 0.28 });
    }
    for (let left = gap; left > 0.5; left -= STEP) Engine.update(engine, Math.min(left, STEP));
    draw();
    const moving = held || bodies.some(b => !b.isSleeping);
    frame = active && moving ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (!active || frame) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };
  const rouse = () => bodies.forEach(b => Matter.Sleeping.set(b, false));

  const local = event => { const r = box.getBoundingClientRect(); return [event.clientX - r.left, event.clientY - r.top]; };
  const down = event => {
    const index = chips.indexOf(event.target.closest('.chip'));
    if (index < 0) return;
    const [x, y] = local(event);
    held = { body: bodies[index], x: bodies[index].position.x, y: bodies[index].position.y, dx: x - bodies[index].position.x, dy: y - bodies[index].position.y, fromX: x, fromY: y, moved: false };
    rouse(); wake();
  };
  const move = event => {
    if (!held) return;
    const [x, y] = local(event);
    if (!held.moved && Math.hypot(x - held.fromX, y - held.fromY) > 6) held.moved = true;
    if (held.moved) { held.x = x - held.dx; held.y = y - held.dy; }
  };
  let thrown = false;
  const up = () => {
    if (!held) return;
    thrown = held.moved;
    held = null;
    setTimeout(() => { thrown = false; });
  };
  // A throw should not also count as choosing the skill.
  const click = event => { if (thrown) { event.stopPropagation(); event.preventDefault(); } };
  box.addEventListener('pointerdown', down);
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  box.addEventListener('click', click, true);
  const observer = new ResizeObserver(() => { fit(); wake(); });
  observer.observe(box);
  draw();

  return {
    run(on) { active = on; if (on) wake(); else { cancelAnimationFrame(frame); frame = 0; } },
    hop(index) {
      rouse();
      Body.setVelocity(bodies[index], { x: (index % 2 ? 1 : -1) * 1.5, y: -11 });
      Body.setAngularVelocity(bodies[index], (index % 2 ? 1 : -1) * 0.06);
      wake();
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      box.removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      box.removeEventListener('click', click, true);
      chips.forEach(chip => { chip.style.transform = ''; });
      Engine.clear(engine);
    },
  };
}
