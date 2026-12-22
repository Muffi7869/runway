import Link from "next/link";

import { LandingHero } from "./landing-hero";
import { LandingNav } from "./landing-nav";
import styles from "./landing.module.css";
import { PaceChart } from "./pace-chart";

const REPOSITORY_URL = "https://github.com/Muffi7869/runway";

const DATA_FACTS = [
  {
    name: "The assignment you paste",
    fact: "Goes to the AI, which breaks it into steps.",
  },
  {
    name: "Your calendar",
    fact: "Never goes to the AI. Plain code finds the free time.",
  },
  {
    name: "Your study blocks",
    fact: "Go in their own Runway calendar. Delete it and they're gone.",
  },
  {
    name: "The code",
    fact: "Public on GitHub, with more than 480 automated tests.",
  },
];

export function LandingPage({ fontClassName }: { fontClassName: string }) {
  return (
    <div className={`${fontClassName} ${styles.page}`} data-landing>
      <LandingNav repositoryUrl={REPOSITORY_URL} />
      <main>
        <LandingHero />

        <section className={`${styles.section} ${styles.pace}`} id="pace">
          <div>
            <h2 className={styles.sectionTitle}>
              It learns how long you really take
            </h2>
            <p className={styles.text}>
              You think a problem set takes 2 hours. Runway sees it took 3, and
              plans the next one closer to that.
            </p>
          </div>
          <PaceChart />
        </section>

        <section className={styles.section} id="data">
          <h2 className={styles.sectionTitle}>Where your stuff goes</h2>
          <div className={styles.facts}>
            {DATA_FACTS.map(({ name, fact }) => (
              <div className={styles.fact} key={name}>
                <h3>{name}</h3>
                <p>{fact}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={`${styles.section} ${styles.closing}`}>
          <h2 className={styles.closingTitle}>
            Due Friday.
            <br />
            Done Thursday.
          </h2>
          <a className={styles.button} href={REPOSITORY_URL}>
            Read the code
            <span aria-hidden="true" />
          </a>
        </section>
      </main>

      <footer className={styles.footer}>
        <span>© 2026 Runway</span>
        <nav aria-label="Footer">
          <Link href="/privacy">Privacy</Link>
          <Link href="/login" prefetch={false}>
            Sign in
          </Link>
        </nav>
        <span>Made by Mufaddal Rajkotwala</span>
      </footer>
    </div>
  );
}
