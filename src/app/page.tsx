import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";

import { LandingPage } from "@/components/landing/landing-page";

const schibstedGrotesk = Schibsted_Grotesk({
  display: "swap",
  subsets: ["latin"],
});

const title = "Runway: never cram the night before again";
const description =
  "Runway splits each assignment into steps, fits them around your classes, and replans every night from what you actually finished.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/" },
};

export default function Home() {
  return <LandingPage fontClassName={schibstedGrotesk.className} />;
}
