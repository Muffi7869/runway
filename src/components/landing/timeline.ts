/**
 * The hero animation is one timeline. A single number, `time`, decides where
 * every element is, so the scene can play, reverse or jump without drifting.
 */

export const SCENE_COUNT = 4;

/** Timeline positions where the animation rests. Index 0 is the opening view. */
export const REST_TIMES = [0, 1.8, 2.95, 4.2, 5.55] as const;

/** How long each scene takes to play, in milliseconds. */
export const SCENE_DURATIONS = [1850, 1700, 1750, 1950] as const;

/** When each block of copy fades in and is gone again. */
export const COPY_WINDOWS = [
  [-1, 0.62],
  [0.56, 2.1],
  [2.02, 3.2],
  [3.12, 4.46],
  [4.38, 9],
] as const;

export const FIRST_HOUR = 9;
export const HOUR_HEIGHT = 45;
export const DAY_WIDTH = 163.2;

export type Slot = { day: number; hour: number };

export type DemoStep = {
  name: string;
  duration: string;
  hours: number;
  /** Where the first plan puts it. */
  planned: Slot;
  /** Where it goes after Tuesday's check-in, if it moves. */
  replanned?: Slot;
};

/** Invented work. Nothing here comes from a real calendar. */
export const DEMO_STEPS: readonly DemoStep[] = [
  { name: "Read the spec", duration: "1 hr", hours: 1, planned: { day: 0, hour: 12 } },
  { name: "Build the list", duration: "2 hr", hours: 2, planned: { day: 0, hour: 16 } },
  {
    name: "Add the iterator",
    duration: "2 hr",
    hours: 2,
    planned: { day: 1, hour: 17 },
    replanned: { day: 2, hour: 16 },
  },
  {
    name: "Write tests",
    duration: "1 hr",
    hours: 1,
    planned: { day: 2, hour: 16 },
    replanned: { day: 3, hour: 14 },
  },
  {
    name: "Fix and submit",
    duration: "1 hr",
    hours: 1,
    planned: { day: 3, hour: 14 },
    replanned: { day: 3, hour: 16 },
  },
];

export type DemoEvent = Slot & {
  title: string;
  hours: number;
  kind: "class" | "problems" | "essay";
};

export const DEMO_EVENTS: readonly DemoEvent[] = [
  { day: 0, hour: 10, hours: 1, title: "Statistics", kind: "class" },
  { day: 2, hour: 10, hours: 1, title: "Statistics", kind: "class" },
  { day: 4, hour: 10, hours: 1, title: "Statistics", kind: "class" },
  { day: 1, hour: 11, hours: 1.5, title: "Writing", kind: "class" },
  { day: 3, hour: 11, hours: 1.5, title: "Writing", kind: "class" },
  { day: 0, hour: 14, hours: 1, title: "Computing", kind: "class" },
  { day: 2, hour: 14, hours: 1, title: "Computing", kind: "class" },
  { day: 4, hour: 14, hours: 1, title: "Computing", kind: "class" },
  { day: 1, hour: 14.5, hours: 2, title: "Computing lab", kind: "class" },
  { day: 2, hour: 12, hours: 1.5, title: "Problem set", kind: "problems" },
  { day: 4, hour: 12, hours: 1.5, title: "Problem set", kind: "problems" },
  { day: 0, hour: 18.5, hours: 1.5, title: "Essay outline", kind: "essay" },
  { day: 3, hour: 18, hours: 2, title: "Essay draft", kind: "essay" },
];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** How far `time` is through start..end, from 0 to 1. */
export function progress(time: number, start: number, end: number): number {
  return clamp((time - start) / (end - start), 0, 1);
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

/** Playback speed curve: mostly steady, with a soft start and stop. */
export function easePlayback(t: number): number {
  return 0.5 * t + 0.5 * t * t * (3 - 2 * t);
}

/** Eased progress, the form nearly every movement uses. */
export function eased(time: number, start: number, end: number): number {
  return easeInOut(progress(time, start, end));
}

/** Pixel position of a day and hour inside the 880 x 620 demo week. */
export function slotPosition({ day, hour }: Slot): { x: number; y: number } {
  return { x: 60 + day * DAY_WIDTH, y: 66 + (hour - FIRST_HOUR) * HOUR_HEIGHT };
}

export function blockHeight(hours: number): number {
  return hours * HOUR_HEIGHT - 4;
}

/** Milliseconds to play from `time` to a rest. Rewinding is quicker. */
export function playbackDuration(time: number, restIndex: number): number {
  const target = REST_TIMES[restIndex];
  const forward = target >= time;
  const scene = clamp(forward ? restIndex - 1 : restIndex, 0, SCENE_COUNT - 1);
  const length = REST_TIMES[scene + 1] - REST_TIMES[scene];
  const share = Math.min(1, Math.abs(target - time) / length);

  return Math.max(500, SCENE_DURATIONS[scene] * (forward ? 1 : 0.6) * share);
}
