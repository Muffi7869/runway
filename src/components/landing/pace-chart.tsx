"use client";

import { useEffect, useRef } from "react";

import styles from "./landing.module.css";

const CHART_MINUTES = 240;

const PROBLEM_SETS = [
  { name: "Set 1", planned: 120, over: 60, result: "1 hr over" },
  { name: "Set 2", planned: 150, over: 35, result: "35 min over" },
  { name: "Set 3", planned: 170, over: 10, result: "10 min over" },
  { name: "Set 4", planned: 180, over: 0, result: "3 hr planned" },
];

function share(minutes: number) {
  return `${(minutes / CHART_MINUTES) * 100}%`;
}

export function PaceChart() {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        chart
          .querySelectorAll<HTMLElement>("[data-bar]")
          .forEach((bar, index) =>
            bar.animate(
              [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
              {
                delay: index * 110,
                duration: 700,
                easing: "cubic-bezier(.2,.8,.2,1)",
                fill: "backwards",
              },
            ),
          );
      },
      { threshold: 0.6 },
    );
    observer.observe(chart);

    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <div className={styles.chart} ref={chartRef}>
        <div aria-hidden="true" className={styles.chartGrid} />
        {PROBLEM_SETS.map((set) => (
          <div className={styles.chartRow} key={set.name}>
            <span className={styles.chartName}>{set.name}</span>
            <div className={styles.bar} data-bar>
              <div
                className={set.over ? styles.plannedBar : styles.nextBar}
                style={{ width: share(set.planned) }}
              />
              {set.over ? (
                <div className={styles.overBar} style={{ width: share(set.over) }} />
              ) : null}
            </div>
            <strong className={set.over ? styles.overText : styles.plannedText}>
              {set.result}
            </strong>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className={`${styles.chartRow} ${styles.chartScale}`}>
        <span />
        <div>
          <span>1 hr</span>
          <span>2 hr</span>
          <span>3 hr</span>
          <span>4 hr</span>
        </div>
        <span />
      </div>
      <p className={styles.chartNote}>
        <span className={styles.plannedText}>Planned time</span>, then{" "}
        <span className={styles.overText}>what it ran over by</span>. Example
        from one class.
      </p>
    </div>
  );
}
