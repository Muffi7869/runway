import {
  COPY_WINDOWS,
  DEMO_STEPS,
  REST_TIMES,
  SCENE_COUNT,
  clamp,
  easeOut,
  easePlayback,
  eased,
  mix,
  playbackDuration,
  progress,
  slotPosition,
} from "./timeline";

type Direction = 1 | -1;

type Playback = {
  from: number;
  to: number;
  rest: number;
  direction: Direction;
  elapsed: number;
  duration: number;
};

const NARROW_WIDTH = 860;
const WEEK_CENTER = 440;

/** One animated element. Skips style writes that would change nothing. */
class Layer {
  private transform = "";
  private opacity = "";
  private hidden: boolean | null = null;

  constructor(readonly element: HTMLElement) {}

  set(transform: string, opacity?: number) {
    if (this.transform !== transform) {
      this.transform = transform;
      this.element.style.transform = transform;
    }

    if (opacity === undefined) return;

    const next = opacity < 0.004 ? "0" : opacity.toFixed(3);
    if (this.opacity === next) return;
    this.opacity = next;
    this.element.style.opacity = next;

    // Fully faded layers are hidden so the browser stops compositing them.
    const hidden = next === "0";
    if (this.hidden !== hidden) {
      this.hidden = hidden;
      this.element.style.visibility = hidden ? "hidden" : "visible";
    }
  }

  place(x: number, y: number, z: number, scale: number, opacity: number) {
    this.set(
      `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(1)}px) scale(${scale.toFixed(4)})`,
      opacity,
    );
  }
}

/**
 * Drives the landing page hero.
 *
 * While the page is at the very top, one scroll gesture plays one scene at a
 * fixed speed instead of moving the page. After the last scene the page scrolls
 * normally. With reduced motion on, nothing is intercepted and jumps are instant.
 */
export class HeroAnimation {
  private readonly view: HTMLElement;
  private readonly world: Layer;
  private readonly week: Layer;
  private readonly card: Layer;
  private readonly scan: Layer;
  private readonly rows: Layer[];
  private readonly steps: Layer[];
  private readonly fullTime: Layer;
  private readonly timeLeft: Layer;
  private readonly ghost: Layer;
  private readonly now: Layer;
  private readonly checkin: Layer;
  private readonly thumb: Layer;
  private readonly toast: Layer;
  private readonly fills: Layer[];
  private readonly copies: Layer[];
  private readonly skip: Layer;

  private readonly reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  private readonly resizeObserver: ResizeObserver;

  private time = 0;
  private rest = 0;
  private playback: Playback | null = null;
  private queue: number[] = [];
  private queueTimer = 0;
  private restUntil = 0;
  /** True once the visitor has moved past the hero, so it stops holding them. */
  private released = false;

  private frame = 0;
  private lastFrame = 0;
  private intro = 0;
  private pointer = { x: 0, y: 0 };
  private lean = { x: 0, y: 0 };

  private narrow = false;
  private viewWidth = 0;
  private scale = 1;

  private lastWheel = 0;
  private wheelTotal = 0;
  private wheelStartedAtTop = true;
  private touchStart = 0;
  private touchOwned: boolean | null = null;
  private touchUsed = false;

  constructor(root: HTMLElement) {
    const all = (name: string) =>
      Array.from(
        root.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
        (element) => new Layer(element),
      );
    const one = (name: string) => {
      const [layer] = all(name);
      if (!layer) throw new Error(`Missing landing hero part: ${name}`);
      return layer;
    };

    this.view = one("view").element;
    this.world = one("world");
    this.week = one("week");
    this.card = one("card");
    this.scan = one("scan");
    this.rows = all("row");
    this.steps = all("step");
    this.fullTime = one("full-time");
    this.timeLeft = one("time-left");
    this.ghost = one("ghost");
    this.now = one("now");
    this.checkin = one("checkin");
    this.thumb = one("thumb");
    this.toast = one("toast");
    this.fills = all("fill");
    this.copies = all("copy");
    this.skip = one("skip");

    window.addEventListener("scroll", this.handleScroll, { passive: true });
    window.addEventListener("wheel", this.handleWheel, { passive: false });
    window.addEventListener("touchstart", this.handleTouchStart, { passive: true });
    window.addEventListener("touchmove", this.handleTouchMove, { passive: false });
    window.addEventListener("pointermove", this.handlePointer, { passive: true });
    window.addEventListener("keydown", this.handleKey);

    this.resizeObserver = new ResizeObserver(this.measure);
    this.resizeObserver.observe(this.view);
    this.handleScroll();
    this.measure();
    this.view.style.opacity = "1";
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.queueTimer);
    this.resizeObserver.disconnect();
    window.removeEventListener("scroll", this.handleScroll);
    window.removeEventListener("wheel", this.handleWheel);
    window.removeEventListener("touchstart", this.handleTouchStart);
    window.removeEventListener("touchmove", this.handleTouchMove);
    window.removeEventListener("pointermove", this.handlePointer);
    window.removeEventListener("keydown", this.handleKey);
  }

  /** Plays the whole week from the start. */
  playAll() {
    this.queue = Array.from({ length: SCENE_COUNT }, (_, index) => index + 1);
    if (this.time > 0.01) this.playTo(0, 800);
    else this.playNext();
  }

  /** Rewinds or skips to a scene, then plays it. */
  playScene(scene: number) {
    this.queue = [scene + 1];
    if (Math.abs(this.time - REST_TIMES[scene]) > 0.02) this.playTo(scene, 800);
    else this.playNext();
  }

  private playNext = () => {
    const rest = this.queue.shift();
    if (rest !== undefined) this.playTo(rest);
  };

  private playTo(rest: number, duration?: number) {
    window.clearTimeout(this.queueTimer);
    const to = REST_TIMES[rest];
    if (to === this.time) return;

    const direction: Direction = to > this.time ? 1 : -1;
    if (this.playback) {
      this.rest = direction > 0 ? Math.max(0, rest - 1) : rest + 1;
    }

    this.playback = {
      from: this.time,
      to,
      rest,
      direction,
      elapsed: 0,
      duration: duration ?? playbackDuration(this.time, rest),
    };
    this.wake();
  }

  /** Whether a scroll in this direction belongs to the animation. */
  private holds(direction: Direction): boolean {
    if (this.reducedMotion.matches || window.scrollY > 1) return false;
    if (direction < 0) return this.rest > 0 || this.playback !== null;

    return (
      !this.released &&
      (this.playback !== null ||
        this.rest < SCENE_COUNT ||
        performance.now() < this.restUntil)
    );
  }

  private nudge(direction: Direction) {
    if (direction < 0) this.released = false;

    if (this.playback) {
      // Changing direction mid-scene turns it around.
      if (this.playback.direction !== direction) {
        this.queue = [];
        this.playTo(this.rest);
      }
      return;
    }

    const next = this.rest + direction;
    if (performance.now() < this.restUntil || next < 0 || next > SCENE_COUNT) {
      return;
    }

    this.queue = [];
    this.playTo(next);
  }

  private handleScroll = () => {
    if (window.scrollY > window.innerHeight * 0.4) this.released = true;
  };

  private handleWheel = (event: WheelEvent) => {
    if (
      event.ctrlKey ||
      !event.deltaY ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY)
    ) {
      return;
    }

    const now = performance.now();
    const direction: Direction = event.deltaY > 0 ? 1 : -1;

    if (now - this.lastWheel > 160) {
      this.wheelTotal = 0;
      this.wheelStartedAtTop = window.scrollY <= 1;
    }
    this.lastWheel = now;

    if (direction < 0 && !this.wheelStartedAtTop) return;
    if (!this.holds(direction)) return;
    if (event.cancelable) event.preventDefault();

    this.wheelTotal += event.deltaMode ? event.deltaY * 30 : event.deltaY;
    if (Math.abs(this.wheelTotal) >= 8) {
      this.wheelTotal = 0;
      this.nudge(direction);
    }
  };

  private handleTouchStart = (event: TouchEvent) => {
    this.touchStart = event.touches[0].clientY;
    this.touchOwned = null;
    this.touchUsed = false;
  };

  private handleTouchMove = (event: TouchEvent) => {
    if (event.touches.length > 1) return;

    const distance = this.touchStart - event.touches[0].clientY;
    const direction: Direction = distance > 0 ? 1 : -1;

    if (this.touchOwned === null) {
      if (Math.abs(distance) < 1) return;
      this.touchOwned = this.holds(direction);
    }
    if (!this.touchOwned) return;
    if (event.cancelable) event.preventDefault();

    if (!this.touchUsed && Math.abs(distance) > 22) {
      this.touchUsed = true;
      this.nudge(direction);
    }
  };

  private handleKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    const space = event.key === " ";
    const target = event.target;
    if (
      space &&
      target instanceof Element &&
      target.closest("a, button, input, textarea, select")
    ) {
      return;
    }

    let direction: Direction | null = null;
    if (event.key === "ArrowDown" || event.key === "PageDown") direction = 1;
    else if (event.key === "ArrowUp" || event.key === "PageUp") direction = -1;
    else if (space) direction = event.shiftKey ? -1 : 1;

    if (direction === null || !this.holds(direction)) return;
    event.preventDefault();
    this.nudge(direction);
  };

  private handlePointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    this.pointer = {
      x: event.clientX / window.innerWidth - 0.5,
      y: event.clientY / window.innerHeight - 0.5,
    };
    if (this.time < 1.2 && window.scrollY < window.innerHeight) this.wake();
  };

  private measure = () => {
    const width = this.view.clientWidth;
    const height = this.view.clientHeight;
    this.narrow = window.innerWidth <= NARROW_WIDTH;
    this.viewWidth = width;
    this.scale = Math.min(width / (this.narrow ? 540 : 890), height / 640);
    this.wake();
  };

  private wake = () => {
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  };

  private tick = (now: number) => {
    const delta = this.lastFrame ? Math.min(50, now - this.lastFrame) : 16;
    this.lastFrame = now;

    const still = this.reducedMotion.matches;
    const { playback } = this;

    if (playback) {
      playback.elapsed = still ? playback.duration : playback.elapsed + delta;
      const amount = clamp(playback.elapsed / playback.duration, 0, 1);
      this.time = mix(playback.from, playback.to, easePlayback(amount));

      if (amount >= 1) {
        this.time = playback.to;
        this.rest = playback.rest;
        this.playback = null;
        this.restUntil = now + 250;
        if (this.queue.length) {
          this.queueTimer = window.setTimeout(this.playNext, this.rest ? 900 : 200);
        }
      }
    }

    const follow = still ? 1 : 1 - Math.exp(-delta / 220);
    const targetX = still ? 0 : this.pointer.x;
    const targetY = still ? 0 : this.pointer.y;
    this.lean.x += (targetX - this.lean.x) * follow;
    this.lean.y += (targetY - this.lean.y) * follow;
    this.intro = still ? 1 : Math.min(1, this.intro + delta / 1500);

    this.draw();

    const leaning =
      this.time < 1.2 &&
      Math.abs(targetX - this.lean.x) + Math.abs(targetY - this.lean.y) > 0.001;

    if (this.playback || this.intro < 1 || leaning) {
      this.frame = requestAnimationFrame(this.tick);
    } else {
      this.frame = 0;
      this.lastFrame = 0;
    }
  };

  private draw() {
    const { time } = this;
    const night = eased(time, 3.3, 3.75) * (1 - eased(time, 4.3, 4.7));

    this.drawCamera();
    this.drawWeek(night);
    this.drawAssignment();
    this.drawSteps(night);
    this.drawCheckin();
    this.drawCopy();
  }

  private drawCamera() {
    const { time, narrow, scale, viewWidth } = this;
    const flat = eased(time, 0.25, 1.15);
    const tilt = 1 - flat;
    const arrival = easeOut(this.intro);
    const openingScale = narrow
      ? Math.min(viewWidth / 900, scale * 0.82)
      : scale * 1.04;
    const zoom = mix(scale, openingScale, tilt) * mix(0.92, 1, arrival);

    // Phones zoom in and follow whichever days are changing.
    let focus = WEEK_CENTER;
    const half = viewWidth / scale / 2;
    if (narrow && half < WEEK_CENTER) {
      const planning = mix(WEEK_CENTER, 290, eased(time, 2.1, 2.8));
      const replanning = mix(400, 480, eased(time, 4.45, 5.2));
      focus = clamp(
        mix(planning, replanning, eased(time, 3, 3.5)),
        half - 8,
        888 - half,
      );
    }

    const x = tilt * (narrow ? 0 : 58) + (WEEK_CENTER - focus) * zoom * flat;
    const y = tilt * ((1 - arrival) * 60 + (narrow ? 34 : 0));
    const rotateX = tilt * (50 - this.lean.y * 7);
    const rotateZ = tilt * (-30 + this.lean.x * 7);

    this.world.set(
      `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${zoom.toFixed(4)}) rotateX(${rotateX.toFixed(3)}deg) rotateZ(${rotateZ.toFixed(3)}deg)`,
    );
  }

  private drawWeek(night: number) {
    const { time } = this;
    const behindCard = eased(time, 0.7, 1.25) * (1 - eased(time, 1.95, 2.35));

    this.week.place(
      0,
      0,
      0,
      1 - behindCard * 0.05,
      1 - behindCard * 0.72 - night * 0.45,
    );
  }

  private drawAssignment() {
    const { time } = this;
    const arrive = eased(time, 0.8, 1.3);
    const leave = eased(time, 2.15, 2.6);
    this.card.place(
      190,
      40 + (1 - arrive) * 150 - leave * 40,
      1,
      mix(0.94, 1, arrive) - leave * 0.05,
      arrive * (1 - leave),
    );

    const reading = progress(time, 1.25, 1.6);
    this.scan.place(0, 14 + reading * 81, 0, 1, reading > 0 && reading < 1 ? 0.75 : 0);

    this.rows.forEach((row, index) => {
      const shown = easeOut(progress(time, 1.3 + index * 0.08, 1.52 + index * 0.08));
      const taken = progress(time, 1.98 + index * 0.09, 2.08 + index * 0.09);
      row.set(
        `translate3d(0,${((1 - shown) * 18).toFixed(2)}px,0)`,
        shown * (1 - taken * 0.75),
      );
    });
  }

  private drawSteps(night: number) {
    const { time } = this;
    const tilt = 1 - eased(time, 0.25, 1.15);

    this.steps.forEach((layer, index) => {
      const step = DEMO_STEPS[index];
      const planned = slotPosition(step.planned);

      // Opening view: the blocks drop into the week, then lift away.
      if (time < 1.5) {
        const drop = easeOut(
          progress(this.intro, 0.12 + index * 0.09, 0.5 + index * 0.09),
        );
        const lift = eased(time, 0.2 + index * 0.05, 0.75 + index * 0.05);
        layer.place(
          planned.x,
          planned.y,
          tilt * (34 + (1 - drop) * 260) + lift * 140,
          1,
          drop * (1 - lift),
        );
        return;
      }

      // From its row in the assignment card to a free slot.
      const flight = eased(time, 2 + index * 0.09, 2.62 + index * 0.09);
      const arc = Math.sin(flight * Math.PI);
      let x = mix(222, planned.x, flight);
      let y =
        mix(246 + index * 50 - (step.hours - 1) * 22, planned.y, flight) - arc * 46;
      let z = 2 + arc * 40;
      let scale = mix(0.86, 1, flight);

      if (step.replanned) {
        // The last step moves first, which clears room for the ones before it.
        const order = DEMO_STEPS.length - 1 - index;
        const next = slotPosition(step.replanned);
        const move = eased(time, 4.45 + order * 0.1, 5 + order * 0.1);
        const hop = Math.sin(move * Math.PI);
        x = mix(x, next.x, move);
        y = mix(y, next.y, move) - hop * 34;
        z += hop * 50;
        scale += hop * 0.05;
      }

      const shown = progress(time, 1.98 + index * 0.09, 2.06 + index * 0.09);
      const dimmed = index === 2 ? 0 : 0.55;
      layer.place(x, y, z, scale, shown * (1 - night * dimmed));
    });

    const updated = progress(time, 4.5, 4.75);
    this.fullTime.set("none", 1 - updated);
    this.timeLeft.set("none", updated);

    const missed = slotPosition(DEMO_STEPS[2].planned);
    this.ghost.place(missed.x, missed.y, 0, 1, progress(time, 4.6, 4.8) * 0.9);
  }

  private drawCheckin() {
    const { time, narrow } = this;
    this.now.place(
      220.2,
      66 + eased(time, 3.05, 3.6) * 536,
      3,
      1,
      progress(time, 3, 3.1) * (1 - progress(time, 4.4, 4.6)),
    );

    const arrive = eased(time, 3.45, 3.85);
    const leave = eased(time, 4.3, 4.65);
    this.checkin.place(
      narrow ? 190 : 424,
      (narrow ? 176 : 372) + (1 - arrive) * 130 + leave * 50,
      60,
      mix(0.95, 1, arrive),
      arrive * (1 - leave),
    );
    this.thumb.set(
      `translate3d(${(76.4 * eased(time, 3.9, 4.15)).toFixed(2)}px,0,0)`,
    );

    const toast = eased(time, 5, 5.3);
    this.toast.place(232, 540 + (1 - toast) * 60, 60, mix(0.95, 1, toast), toast);
  }

  private drawCopy() {
    const { time } = this;

    this.copies.forEach((copy, index) => {
      const [start, end] = COPY_WINDOWS[index];
      const arrive = eased(time, start, start + 0.26);
      const leave = eased(time, end - 0.22, end);
      copy.set(
        `translate3d(0,${((1 - arrive) * 36 - leave * 36).toFixed(2)}px,0)`,
        arrive * (1 - leave),
      );
    });

    this.fills.forEach((fill, index) => {
      const amount = progress(time, REST_TIMES[index], REST_TIMES[index + 1]);
      fill.set(`scaleX(${amount.toFixed(4)})`);
    });
    this.skip.set("none", 1 - progress(time, 5.2, 5.5));
  }
}
