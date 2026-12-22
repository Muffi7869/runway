"use client";

import { useEffect, useRef } from "react";

import { HeroAnimation } from "./hero-animation";
import styles from "./landing.module.css";
import { DEMO_EVENTS, DEMO_STEPS, blockHeight, slotPosition } from "./timeline";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const HOURS = [9, 11, 1, 3, 5, 7];
const PERCENTS = ["0%", "25%", "50%", "75%", "100%"];

const SCENES = [
  {
    title: "Paste the assignment",
    body: "AI reads it and pulls out the real steps, each with a time. Fix anything that looks off before it goes on your calendar.",
  },
  {
    title: "It finds the gaps",
    body: "Every step lands in time you have free, around lectures and labs, and early enough to finish before the deadline.",
  },
  {
    title: "Tuesday goes badly",
    body: "At 11:30 Runway asks what you got done. Tap 25% and go to bed.",
  },
  {
    title: "Wednesday adjusts",
    body: "What's left moves to Wednesday, and the steps after it slide to Thursday. You still finish a day early.",
  },
];

function DemoWeek() {
  return (
    <div className={`${styles.layer} ${styles.week}`} data-part="week">
      <div className={styles.dayNames}>
        {DAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className={styles.weekGrid} />
      <div className={styles.hourLabels}>
        {HOURS.map((hour) => (
          <div key={hour}>{hour}</div>
        ))}
      </div>
      {DEMO_EVENTS.map((event) => {
        const { x, y } = slotPosition(event);

        return (
          <div
            className={`${styles.event} ${styles[event.kind]}`}
            key={`${event.day}-${event.hour}`}
            style={{ height: blockHeight(event.hours), left: x, top: y }}
          >
            {event.title}
          </div>
        );
      })}
      <div className={styles.due}>Project due</div>
    </div>
  );
}

function AssignmentCard() {
  return (
    <div className={`${styles.layer} ${styles.card}`} data-part="card">
      <div className={styles.cardTitle}>Project 4, linked list</div>
      <div className={styles.cardDue}>Due Friday at 11:59 PM</div>
      <div className={styles.spec}>
        <div className={`${styles.layer} ${styles.scan}`} data-part="scan" />
        <p>
          Implement a doubly linked list with an iterator. Your list must pass
          the provided tests and your own. Submit both files before the
          deadline.
        </p>
      </div>
      <div className={styles.rows}>
        {DEMO_STEPS.map((step) => (
          <div className={styles.row} data-part="row" key={step.name}>
            <span>{step.name}</span>
            <span>{step.duration}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StudyBlocks() {
  return DEMO_STEPS.map((step, index) => (
    <div
      className={`${styles.layer} ${styles.block}`}
      data-part="step"
      key={step.name}
      style={{ height: blockHeight(step.hours) }}
    >
      {step.name}
      {step.hours > 1 ? (
        <div className={styles.blockTime}>
          {index === 2 ? (
            <>
              <span data-part="full-time">{step.duration}</span>
              <span className={styles.timeLeft} data-part="time-left">
                1 hr 30 left
              </span>
            </>
          ) : (
            step.duration
          )}
        </div>
      ) : null}
    </div>
  ));
}

export function LandingHero() {
  const rootRef = useRef<HTMLElement>(null);
  const animationRef = useRef<HeroAnimation | null>(null);

  useEffect(() => {
    if (!rootRef.current) return;

    const animation = new HeroAnimation(rootRef.current);
    animationRef.current = animation;

    return () => {
      animation.destroy();
      animationRef.current = null;
    };
  }, []);

  return (
    <section className={styles.hero} id="top" ref={rootRef}>
      <div aria-hidden="true" className={styles.view} data-part="view">
        <div className={styles.world} data-part="world">
          <DemoWeek />
          <div className={`${styles.layer} ${styles.ghost}`} data-part="ghost" />
          <StudyBlocks />
          <div className={`${styles.layer} ${styles.now}`} data-part="now" />
          <AssignmentCard />
          <div className={`${styles.layer} ${styles.checkin}`} data-part="checkin">
            <div className={styles.checkinLabel}>Tonight&apos;s check-in</div>
            <div className={styles.checkinTitle}>
              How much of the iterator did you finish?
            </div>
            <div className={styles.percents}>
              <div className={`${styles.layer} ${styles.thumb}`} data-part="thumb" />
              {PERCENTS.map((percent) => (
                <span key={percent}>{percent}</span>
              ))}
            </div>
          </div>
          <div className={`${styles.layer} ${styles.toast}`} data-part="toast">
            <strong>Add the iterator</strong>
            <span>
              <s>Tue</s> Wed
            </span>
          </div>
        </div>
      </div>

      <div className={styles.copy} data-part="copy">
        <h1 className={styles.headline}>Never cram the night before again.</h1>
        <p className={styles.text}>
          Runway splits each assignment into steps, fits them around your
          classes, and replans every night from what you actually finished.
        </p>
        <div className={styles.heroAction}>
          <button
            className={styles.button}
            onClick={() => animationRef.current?.playAll()}
            type="button"
          >
            Watch it plan a week
            <span aria-hidden="true" />
          </button>
        </div>
      </div>

      {SCENES.map((scene) => (
        <div
          className={`${styles.copy} ${styles.sceneCopy}`}
          data-part="copy"
          key={scene.title}
        >
          <h2 className={styles.sceneTitle}>{scene.title}</h2>
          <p className={styles.text}>{scene.body}</p>
        </div>
      ))}

      <div className={styles.progress}>
        {SCENES.map((scene, index) => (
          <button
            aria-label={`Play: ${scene.title}`}
            key={scene.title}
            onClick={() => animationRef.current?.playScene(index)}
            type="button"
          >
            <span />
            <span className={styles.progressFill} data-part="fill" />
          </button>
        ))}
        <a className={styles.skip} data-part="skip" href="#pace">
          Skip
        </a>
      </div>
    </section>
  );
}
