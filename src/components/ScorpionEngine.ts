type ScorpionNode = Creature | Segment;

class Segment {
  readonly isSegment = true;
  readonly children: Segment[] = [];
  x = 0;
  y = 0;
  absAngle: number;
  relAngle: number;
  private readonly defAngle: number;

  constructor(
    readonly parent: ScorpionNode,
    readonly size: number,
    angle: number,
    private readonly range: number,
    private readonly stiffness: number,
  ) {
    parent.children.push(this);
    this.relAngle = angle;
    this.defAngle = angle;
    this.absAngle = parent.absAngle + angle;
    this.updateRelative(false, true);
  }

  updateRelative(iter: boolean, flex: boolean) {
    this.relAngle -= 2 * Math.PI * Math.floor((this.relAngle - this.defAngle) / (2 * Math.PI) + 0.5);
    if (flex) {
      this.relAngle = Math.min(
        this.defAngle + this.range / 2,
        Math.max(
          this.defAngle - this.range / 2,
          (this.relAngle - this.defAngle) / this.stiffness + this.defAngle,
        ),
      );
    }
    this.absAngle = this.parent.absAngle + this.relAngle;
    this.x = this.parent.x + Math.cos(this.absAngle) * this.size;
    this.y = this.parent.y + Math.sin(this.absAngle) * this.size;
    if (iter) {
      for (const child of this.children) child.updateRelative(iter, flex);
    }
  }

  draw(context: CanvasRenderingContext2D, iter: boolean) {
    context.beginPath();
    context.moveTo(this.parent.x, this.parent.y);
    context.lineTo(this.x, this.y);
    context.stroke();
    if (iter) {
      for (const child of this.children) child.draw(context, true);
    }
  }

  follow(context: CanvasRenderingContext2D, iter: boolean) {
    const x = this.parent.x;
    const y = this.parent.y;
    const distance = Math.hypot(this.x - x, this.y - y);
    this.x = x + (this.size * (this.x - x)) / distance;
    this.y = y + (this.size * (this.y - y)) / distance;
    this.absAngle = Math.atan2(this.y - y, this.x - x);
    this.relAngle = this.absAngle - this.parent.absAngle;
    this.updateRelative(false, true);
    if (iter) {
      for (const child of this.children) child.follow(context, true);
    }
  }
}

class LimbSystem {
  readonly nodes: Segment[] = [];
  readonly hip: ScorpionNode;
  protected readonly end: Segment;
  protected readonly creature: Creature;
  protected readonly speed: number;

  constructor(end: Segment, length: number, speed: number, creature: Creature) {
    this.end = end;
    this.creature = creature;
    this.speed = speed;
    creature.systems.push(this);
    let node: ScorpionNode = end;
    for (let i = 0; i < length; i += 1) {
      if (!node.isSegment) break;
      this.nodes.unshift(node);
      node = node.parent;
    }
    this.hip = this.nodes[0].parent;
  }

  protected moveTo(x: number, y: number) {
    this.nodes[0].updateRelative(true, true);
    const distance = Math.hypot(x - this.end.x, y - this.end.y);
    let length = Math.max(0, distance - this.speed);
    for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
      const node = this.nodes[i];
      const angle = Math.atan2(node.y - y, node.x - x);
      node.x = x + length * Math.cos(angle);
      node.y = y + length * Math.sin(angle);
      x = node.x;
      y = node.y;
      length = node.size;
    }
    for (const node of this.nodes) {
      node.absAngle = Math.atan2(node.y - node.parent.y, node.x - node.parent.x);
      node.relAngle = node.absAngle - node.parent.absAngle;
      for (const child of node.children) {
        if (!this.nodes.includes(child)) child.updateRelative(true, false);
      }
    }
  }

  update(_x: number, _y: number) {}
}

class LegSystem extends LimbSystem {
  private goalX: number;
  private goalY: number;
  private step = 0;
  private forwardness = 0;
  private readonly reach: number;
  private readonly swing: number;
  private readonly swingOffset: number;
  get isStepping() {
    return this.step === 0;
  }

  constructor(end: Segment, length: number, speed: number, creature: Creature) {
    super(end, length, speed, creature);
    this.goalX = end.x;
    this.goalY = end.y;
    this.reach = 0.9 * Math.hypot(this.end.x - this.hip.x, this.end.y - this.hip.y);
    let relativeAngle =
      this.creature.absAngle - Math.atan2(this.end.y - this.hip.y, this.end.x - this.hip.x);
    relativeAngle -= 2 * Math.PI * Math.floor(relativeAngle / (2 * Math.PI) + 0.5);
    this.swing =
      -relativeAngle + (2 * Number(relativeAngle < 0) - 1) * Math.PI / 2;
    this.swingOffset = this.creature.absAngle - this.hip.absAngle;
  }

  override update(_x: number, _y: number) {
    this.moveTo(this.goalX, this.goalY);
    if (this.step === 0) {
      const distance = Math.hypot(this.end.x - this.goalX, this.end.y - this.goalY);
      if (distance > 1) {
        this.step = 1;
        this.goalX =
          this.hip.x +
          this.reach * Math.cos(this.swing + this.hip.absAngle + this.swingOffset) +
          (2 * Math.random() - 1) * this.reach / 2;
        this.goalY =
          this.hip.y +
          this.reach * Math.sin(this.swing + this.hip.absAngle + this.swingOffset) +
          (2 * Math.random() - 1) * this.reach / 2;
      }
    } else {
      const theta = Math.atan2(this.end.y - this.hip.y, this.end.x - this.hip.x) - this.hip.absAngle;
      const distance = Math.hypot(this.end.x - this.hip.x, this.end.y - this.hip.y);
      const forwardness = distance * Math.cos(theta);
      const change = this.forwardness - forwardness;
      this.forwardness = forwardness;
      if (change * change < 1) {
        this.step = 0;
        this.goalX = this.hip.x + (this.end.x - this.hip.x);
        this.goalY = this.hip.y + (this.end.y - this.hip.y);
      }
    }
  }
}

class Creature {
  readonly isSegment = false;
  readonly children: Segment[] = [];
  readonly systems: LimbSystem[] = [];
  absAngle: number;
  fSpeed = 0;
  rSpeed = 0;
  speed = 0;

  constructor(
    public x: number,
    public y: number,
    angle: number,
    private readonly fAccel: number,
    private readonly fFric: number,
    private readonly fRes: number,
    private readonly fThresh: number,
    private readonly rAccel: number,
    private readonly rFric: number,
    private readonly rRes: number,
    private readonly rThresh: number,
  ) {
    this.absAngle = angle;
  }

  follow(context: CanvasRenderingContext2D, x: number, y: number) {
    const distance = Math.hypot(this.x - x, this.y - y);
    const angle = Math.atan2(y - this.y, x - this.x);
    let acceleration = this.fAccel;
    if (this.systems.length > 0) {
      let stepping = 0;
      for (const system of this.systems) {
        if (system instanceof LegSystem) stepping += Number(system.isStepping);
      }
      acceleration *= stepping / this.systems.length;
    }
    this.fSpeed += acceleration * Number(distance > this.fThresh);
    this.fSpeed *= 1 - this.fRes;
    this.speed = Math.max(0, this.fSpeed - this.fFric);
    let difference = this.absAngle - angle;
    difference -= 2 * Math.PI * Math.floor(difference / (2 * Math.PI) + 0.5);
    if (Math.abs(difference) > this.rThresh && distance > this.fThresh) {
      this.rSpeed -= this.rAccel * (2 * Number(difference > 0) - 1);
    }
    this.rSpeed *= 1 - this.rRes;
    if (Math.abs(this.rSpeed) > this.rFric) {
      this.rSpeed -= this.rFric * (2 * Number(this.rSpeed > 0) - 1);
    } else {
      this.rSpeed = 0;
    }
    this.absAngle += this.rSpeed;
    this.absAngle -= 2 * Math.PI * Math.floor(this.absAngle / (2 * Math.PI) + 0.5);
    this.x += this.speed * Math.cos(this.absAngle);
    this.y += this.speed * Math.sin(this.absAngle);
    this.absAngle += Math.PI;
    for (const child of this.children) child.follow(context, true);
    for (const system of this.systems) system.update(x, y);
    this.absAngle -= Math.PI;
    this.draw(context, true);
  }

  draw(context: CanvasRenderingContext2D, iter: boolean) {
    const radius = 4;
    context.beginPath();
    context.arc(
      this.x,
      this.y,
      radius,
      Math.PI / 4 + this.absAngle,
      (7 * Math.PI) / 4 + this.absAngle,
    );
    context.moveTo(
      this.x + radius * Math.cos((7 * Math.PI) / 4 + this.absAngle),
      this.y + radius * Math.sin((7 * Math.PI) / 4 + this.absAngle),
    );
    context.lineTo(
      this.x + radius * Math.cos(this.absAngle) * Math.SQRT2,
      this.y + radius * Math.sin(this.absAngle) * Math.SQRT2,
    );
    context.lineTo(
      this.x + radius * Math.cos(Math.PI / 4 + this.absAngle),
      this.y + radius * Math.sin(Math.PI / 4 + this.absAngle),
    );
    context.stroke();
    if (iter) {
      for (const child of this.children) child.draw(context, true);
    }
  }
}

export function createScorpionCursor(canvas: HTMLCanvasElement) {
  const canvasContext = canvas.getContext("2d");
  if (!canvasContext) throw new Error("The scorpion cursor requires a 2D canvas.");
  const context: CanvasRenderingContext2D = canvasContext;

  let width = window.innerWidth;
  let height = window.innerHeight;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  resize();
  window.addEventListener("resize", resize);

  const mouse = { x: width / 2, y: height / 2 };
  let lastMove = performance.now();
  const idleThreshold = 1500;
  const onPointerMove = (event: PointerEvent) => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    lastMove = performance.now();
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  const scale = 2.5;
  let creature = new Creature(
    width / 2,
    height / 2,
    0,
    scale * 10,
    scale * 2,
    0.5,
    16,
    0.5,
    0.085,
    0.5,
    0.3,
  );
  let spinal: ScorpionNode = creature;

  for (let i = 0; i < 4; i += 1) {
    spinal = new Segment(spinal, scale * 4, 0, (Math.PI * 2) / 3, 1.1);
    for (const side of [-1, 1]) {
      let node = new Segment(spinal, scale * 3, side, 0.1, 2);
      for (let part = 0; part < 3; part += 1) {
        node = new Segment(node, scale * 0.1, -side * 0.1, 0.1, 2);
      }
    }
  }

  const legs = 4;
  for (let i = 0; i < legs; i += 1) {
    if (i > 0) {
      for (let part = 0; part < 5; part += 1) {
        spinal = new Segment(spinal, scale * 4, 0, 1.571, 1.5);
        for (const side of [-1, 1]) {
          let node = new Segment(spinal, scale * 3, side * 1.571, 0.1, 1.5);
          for (let joint = 0; joint < 3; joint += 1) {
            node = new Segment(node, scale * 3, -side * 0.3, 0.1, 2);
          }
        }
      }
    }
    for (const side of [-1, 1]) {
      let node = new Segment(spinal, scale * 10, side * 0.785, 0, 8);
      node = new Segment(node, scale * 14, -side * 0.785, 6.28, 1);
      node = new Segment(node, scale * 14, side * 1.571, Math.PI, 2);
      for (let joint = 0; joint < 3; joint += 1) {
        new Segment(node, scale * 4, (joint / 2 - 0.5) * 1.2, 0.1, 4);
      }
      new LegSystem(node, 3, scale * 10, creature);
    }
  }

  const tail = 18;
  for (let i = 0; i < tail; i += 1) {
    spinal = new Segment(spinal, scale * 4, 0, (Math.PI * 2) / 3, 1.1);
    for (const side of [-1, 1]) {
      let node = new Segment(spinal, scale * 3, side, 0.1, 2);
      for (let joint = 0; joint < 3; joint += 1) {
        node = new Segment(node, (scale * 3 * (tail - i)) / tail, -side * 0.1, 0.1, 2);
      }
    }
  }

  let wanderTarget = { x: width * 0.7, y: height * 0.4 };
  let wanderPauseUntil = 0;
  function pickWanderTarget() {
    const margin = 120;
    wanderTarget = {
      x: margin + Math.random() * (width - margin * 2),
      y: margin + Math.random() * (height - margin * 2),
    };
  }

  let frameId = 0;
  let running = true;
  function loop(now: number) {
    if (!running) return;
    context.clearRect(0, 0, width, height);
    context.strokeStyle = getComputedStyle(canvas).color || "#ffffff";
    context.lineWidth = 1.1;
    const idle = now - lastMove > idleThreshold;

    if (!idle) {
      const dx = mouse.x - creature.x;
      const dy = mouse.y - creature.y;
      const distance = Math.hypot(dx, dy) || 0.0001;
      const standoff = 70;
      let chaseX: number;
      let chaseY: number;
      if (distance > standoff) {
        chaseX = mouse.x - (dx / distance) * standoff;
        chaseY = mouse.y - (dy / distance) * standoff;
      } else {
        chaseX = creature.x + Math.cos(now * 0.0005) * 3;
        chaseY = creature.y + Math.sin(now * 0.0007) * 3;
      }
      wanderPauseUntil = 0;
      creature.follow(context, chaseX, chaseY);
    } else {
      if (wanderPauseUntil === 0) {
        pickWanderTarget();
        wanderPauseUntil = now + 400;
      }
      if (now < wanderPauseUntil) {
        creature.follow(
          context,
          creature.x + Math.cos(now * 0.0009) * 10,
          creature.y + Math.sin(now * 0.0011) * 10,
        );
      } else {
        const dx = wanderTarget.x - creature.x;
        const dy = wanderTarget.y - creature.y;
        if (Math.hypot(dx, dy) < 40) {
          wanderPauseUntil = now + 1200 + Math.random() * 1800;
          pickWanderTarget();
          creature.follow(context, creature.x, creature.y);
        } else {
          creature.follow(context, wanderTarget.x, wanderTarget.y);
        }
      }
    }

    frameId = window.requestAnimationFrame(loop);
  }

  frameId = window.requestAnimationFrame(loop);

  const onVisibilityChange = () => {
    if (document.hidden) {
      window.cancelAnimationFrame(frameId);
    } else if (running) {
      frameId = window.requestAnimationFrame(loop);
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    running = false;
    window.cancelAnimationFrame(frameId);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
}
