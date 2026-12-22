import { describe, expect, it } from "vitest";

import {
  COPY_WINDOWS,
  DEMO_EVENTS,
  DEMO_STEPS,
  REST_TIMES,
  SCENE_COUNT,
  SCENE_DURATIONS,
  easePlayback,
  eased,
  playbackDuration,
  progress,
  type Slot,
} from "./timeline";

type Placed = Slot & { hours: number };

function overlapping(items: readonly Placed[]): number {
  let count = 0;

  items.forEach((a, index) => {
    items.slice(index + 1).forEach((b) => {
      if (
        a.day === b.day &&
        a.hour < b.hour + b.hours &&
        b.hour < a.hour + a.hours
      ) {
        count += 1;
      }
    });
  });

  return count;
}

describe("landing timeline", () => {
  it("has one rest after every scene, in order", () => {
    expect(REST_TIMES).toHaveLength(SCENE_COUNT + 1);
    expect(SCENE_DURATIONS).toHaveLength(SCENE_COUNT);
    expect(COPY_WINDOWS).toHaveLength(SCENE_COUNT + 1);
    expect([...REST_TIMES].sort((a, b) => a - b)).toEqual([...REST_TIMES]);
  });

  it("shows exactly one block of copy at every rest", () => {
    REST_TIMES.forEach((time) => {
      const visible = COPY_WINDOWS.filter(
        ([start, end]) => time >= start + 0.26 && time <= end - 0.22,
      );

      expect(visible).toHaveLength(1);
    });
  });

  it("clamps progress and keeps the easing ends exact", () => {
    expect(progress(-1, 0, 2)).toBe(0);
    expect(progress(1, 0, 2)).toBe(0.5);
    expect(progress(9, 0, 2)).toBe(1);
    expect(eased(0, 0, 1)).toBe(0);
    expect(eased(1, 0, 1)).toBe(1);
    expect(easePlayback(0)).toBe(0);
    expect(easePlayback(1)).toBe(1);
  });

  it("plays a full scene at its own pace and rewinds faster", () => {
    expect(playbackDuration(REST_TIMES[1], 2)).toBeCloseTo(SCENE_DURATIONS[1]);
    expect(playbackDuration(REST_TIMES[2], 1)).toBeLessThan(SCENE_DURATIONS[1]);
    expect(playbackDuration(REST_TIMES[2] - 0.01, 2)).toBe(500);
  });

  it("never overlaps a study block with anything, before or after replanning", () => {
    const first = DEMO_STEPS.map((step) => ({ ...step.planned, hours: step.hours }));
    const second = DEMO_STEPS.map((step) => ({
      ...(step.replanned ?? step.planned),
      hours: step.hours,
    }));

    expect(overlapping([...DEMO_EVENTS, ...first])).toBe(0);
    expect(overlapping([...DEMO_EVENTS, ...second])).toBe(0);
  });

  it("still finishes the project before Friday", () => {
    DEMO_STEPS.forEach((step) => {
      expect((step.replanned ?? step.planned).day).toBeLessThan(4);
    });
  });
});
