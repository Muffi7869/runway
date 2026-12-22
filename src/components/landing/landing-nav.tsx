"use client";

import { useEffect, useState } from "react";

import { RunwayLogo } from "../runway-logo";
import styles from "./landing.module.css";

const SECTIONS = [
  { id: "top", label: "The week" },
  { id: "pace", label: "How it learns" },
  { id: "data", label: "Your data" },
];

export function LandingNav({ repositoryUrl }: { repositoryUrl: string }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const update = () => {
      const line = window.scrollY + window.innerHeight * 0.45;
      const index = SECTIONS.findLastIndex(({ id }) => {
        const section = document.getElementById(id);
        return section !== null && section.offsetTop <= line;
      });

      setCurrent(Math.max(0, index));
    };

    const frame = requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <header className={styles.header}>
      <a className={styles.home} href="#top">
        <RunwayLogo size={28} />
        Runway
      </a>
      <nav aria-label="Main" className={styles.nav}>
        {SECTIONS.map(({ id, label }, index) => (
          <a
            aria-current={index === current ? "true" : undefined}
            className={styles.sectionLink}
            href={`#${id}`}
            key={id}
          >
            <span>{label}</span>
          </a>
        ))}
        <a href={repositoryUrl}>
          <span>Read the code</span>
        </a>
        <div
          aria-hidden="true"
          className={styles.marker}
          style={{ transform: `translateX(${current * 100}%)` }}
        />
      </nav>
    </header>
  );
}
