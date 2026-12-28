export const ORB_COUNT = 8;
// The first orbs drift in the side margins when there's room: even ones left, odd ones right.
export const MARGIN_ORBS = 6;

type Point = { x: number; y: number };
export type Barrier = { left: number; top: number; right: number; bottom: number };
export type Orb = Point & {
  vx: number;
  vy: number;
  radius: number;
  // Scale along the axis; the other directions swell to keep the volume.
  squash: number;
  squashSpeed: number;
  axisX: number;
  axisY: number;
};
export type LavaWorld = { width: number; height: number; unit: number; barrier: Barrier; time: number; gather: Point | null };
export type Well = Point & { strength: number; isHolding: boolean };
type Pull = Point & { stiffness: number; damping: number };

export const BARRIER_ROUNDING = 30;
const MIN_SQUASH = 0.5;
const MAX_SPEED = 2400;
const GRAVITY = 16;
const GRAVITY_REACH = 0.35;
const CROWDING = 45;
const STEP = 1 / 90;

export const isLeftMarginOrb = (index: number) => index < MARGIN_ORBS && index % 2 === 0;

export const createOrb = (x: number, y: number, radius: number): Orb =>
  ({ x, y, vx: 0, vy: 0, radius, squash: 1, squashSpeed: 0, axisX: 1, axisY: 0 });

// Signed distance to the rounded text block, with the direction that leads out of it.
export function measureBarrier({ left, top, right, bottom }: Barrier, { x, y }: Point) {
  const dx = x - (left + right) / 2;
  const dy = y - (top + bottom) / 2;
  const signX = dx < 0 ? -1 : 1;
  const signY = dy < 0 ? -1 : 1;
  const qx = Math.abs(dx) - (right - left) / 2 + BARRIER_ROUNDING;
  const qy = Math.abs(dy) - (bottom - top) / 2 + BARRIER_ROUNDING;
  if (qx > 0 && qy > 0) {
    const length = Math.hypot(qx, qy);
    return { distance: length - BARRIER_ROUNDING, nx: (qx / length) * signX, ny: (qy / length) * signY };
  }
  return qx > qy
    ? { distance: qx - BARRIER_ROUNDING, nx: signX, ny: 0 }
    : { distance: qy - BARRIER_ROUNDING, nx: 0, ny: signY };
}

// Where an orb drifts when left alone: up and down the margins, or low in the pool.
export function restingOrb(index: number, { width, height, unit, barrier, time }: LavaWorld) {
  const climb = 0.5 + 0.5 * Math.sin(time * 0.16 + index * 2.4);
  const margin = Math.min(barrier.left, width - barrier.right);
  if (margin > unit * 0.9 && index < MARGIN_ORBS) {
    const across = margin * (0.5 + 0.4 * Math.sin(time * 0.13 + index * 1.9));
    return {
      x: index % 2 ? width - across : across,
      y: height - unit * 0.15 - climb * height * 0.72,
      radius: Math.min(margin * 0.3, unit * (0.29 + 0.07 * Math.sin(index * 3.3))),
    };
  }
  const slot = margin > unit * 0.9 ? 0.4 + (index - MARGIN_ORBS) * 0.2 : (index + 0.5) / ORB_COUNT;
  return {
    x: width * slot + Math.sin(time * 0.11 + index * 2.1) * unit * 0.25,
    y: height - unit * (0.1 + climb * 0.4),
    radius: unit * (0.14 + 0.04 * Math.sin(index * 3.3)),
  };
}

// Orbs can't cross the text, so ones pinned against it slide around the nearer end.
function detour(orb: Orb, target: Point, barrier: Barrier) {
  const middle = { x: (orb.x + target.x) / 2, y: (orb.y + target.y) / 2 };
  if (measureBarrier(barrier, middle).distance > 0) return { x: 0, y: 0 };
  const isBeside = orb.x < barrier.left || orb.x > barrier.right;
  if (isBeside) return { x: 0, y: orb.y + target.y < barrier.top + barrier.bottom ? -1 : 1 };
  return { x: orb.x + target.x < barrier.left + barrier.right ? -1 : 1, y: 0 };
}

function moveOrb(orb: Orb, pull: Pull, force: Point, barrier: Barrier, unit: number, delta: number) {
  let ax = (pull.x - orb.x) * pull.stiffness - orb.vx * pull.damping + force.x;
  let ay = (pull.y - orb.y) * pull.stiffness - orb.vy * pull.damping + force.y;
  const before = measureBarrier(barrier, orb);
  const overlap = orb.radius - before.distance;
  if (overlap > 0) {
    ax += before.nx * overlap * 40;
    ay += before.ny * overlap * 40;
  }
  if (overlap > -orb.radius * 0.3) {
    const slide = detour(orb, pull, barrier);
    ax += slide.x * unit * pull.stiffness * 2;
    ay += slide.y * unit * pull.stiffness * 2;
  }
  orb.vx += ax * delta;
  orb.vy += ay * delta;
  const speed = Math.hypot(orb.vx, orb.vy);
  if (speed > MAX_SPEED) {
    orb.vx *= MAX_SPEED / speed;
    orb.vy *= MAX_SPEED / speed;
  }
  orb.x += orb.vx * delta;
  orb.y += orb.vy * delta;

  const { distance, nx, ny } = measureBarrier(barrier, orb);
  const inside = orb.radius * MIN_SQUASH - distance;
  if (inside > 0) {
    orb.x += nx * inside;
    orb.y += ny * inside;
    const inward = Math.min(0, orb.vx * nx + orb.vy * ny);
    orb.vx -= nx * inward;
    orb.vy -= ny * inward;
  }

  const isTouching = distance < orb.radius;
  const stretch = Math.min(0.3, speed / 3500);
  const goal = isTouching ? Math.max(MIN_SQUASH, distance / Math.max(1, orb.radius)) : 1 + stretch;
  if (isTouching || stretch > 0.03) {
    let toX = isTouching ? nx : orb.vx / Math.max(1, speed);
    let toY = isTouching ? ny : orb.vy / Math.max(1, speed);
    if (toX * orb.axisX + toY * orb.axisY < 0) { toX = -toX; toY = -toY; }
    const turn = 1 - Math.exp(-18 * delta);
    orb.axisX += (toX - orb.axisX) * turn;
    orb.axisY += (toY - orb.axisY) * turn;
    const length = Math.hypot(orb.axisX, orb.axisY) || 1;
    orb.axisX /= length;
    orb.axisY /= length;
  }
  orb.squashSpeed += ((goal - orb.squash) * 420 - orb.squashSpeed * 15) * delta;
  orb.squash = Math.min(1.35, Math.max(MIN_SQUASH * 0.9, orb.squash + orb.squashSpeed * delta));
}

// Neighbours nudge apart, so orbs gathering in one place huddle instead of stacking.
function crowding(orbs: Orb[], orb: Orb) {
  const force = { x: 0, y: 0 };
  for (const other of orbs) {
    if (other === orb) continue;
    const dx = orb.x - other.x;
    const dy = orb.y - other.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const overlap = Math.max(0, (orb.radius + other.radius) * 0.85 - distance);
    force.x += (dx / distance) * overlap * CROWDING;
    force.y += (dy / distance) * overlap * CROWDING;
  }
  return force;
}

// The cursor is a well: strong up close, gone about an orb's width away.
function gravity(orb: Orb, well: Well, unit: number) {
  const dx = well.x - orb.x;
  const dy = well.y - orb.y;
  const pull = well.strength * GRAVITY * Math.exp(-(dx * dx + dy * dy) / (2 * (unit * GRAVITY_REACH) ** 2));
  return { x: dx * pull, y: dy * pull };
}

export function stepOrbs(orbs: Orb[], world: LavaWorld, well: Well, delta: number) {
  const steps = Math.max(1, Math.ceil(delta / STEP));
  const pulls = orbs.map((orb, index): Pull => {
    const rest = restingOrb(index, world);
    orb.radius += (rest.radius - orb.radius) * (1 - Math.exp(-3 * delta));
    if (world.gather && isLeftMarginOrb(index)) {
      const angle = index * 1.05 + world.time * 1.3;
      const reach = world.unit * 0.12;
      return { x: world.gather.x + Math.cos(angle) * reach, y: world.gather.y + Math.sin(angle) * reach, stiffness: 70, damping: 13 };
    }
    if (!well.isHolding) return { x: rest.x, y: rest.y, stiffness: 1.6, damping: 1.7 };
    // Each orb is a little lazier than the last, so the group strings out behind.
    const angle = index * 2.4 + world.time * 0.7;
    const reach = world.unit * 0.3 * Math.sqrt(index);
    const stiffness = 75 / (1 + index * 0.55);
    return { x: well.x + Math.cos(angle) * reach, y: well.y + Math.sin(angle) * reach, stiffness, damping: Math.sqrt(stiffness) * 1.15 };
  });
  for (let step = 0; step < steps; step++) {
    orbs.forEach((orb, index) => {
      const force = { x: 0, y: 0 };
      if (!well.isHolding) {
        const apart = crowding(orbs, orb);
        const toward = gravity(orb, well, world.unit);
        force.x = apart.x + toward.x;
        force.y = apart.y + toward.y;
      }
      moveOrb(orb, pulls[index], force, world.barrier, world.unit, delta / steps);
    });
  }
}
