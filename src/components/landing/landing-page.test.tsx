import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LandingPage } from "./landing-page";

describe("LandingPage", () => {
  const markup = renderToStaticMarkup(<LandingPage fontClassName="font-test" />);

  it("links to sign in, the privacy policy and the code", () => {
    expect(markup).toContain('href="/login"');
    expect(markup).toContain('href="/privacy"');
    expect(markup).toContain('href="https://github.com/Muffi7869/runway"');
  });

  it("has one main heading and gives every nav link a target", () => {
    expect(markup.match(/<h1/g)).toHaveLength(1);
    ["top", "pace", "data"].forEach((id) => {
      expect(markup).toContain(`href="#${id}"`);
      expect(markup).toContain(`id="${id}"`);
    });
  });

  it("hides the animated week from screen readers and labels its controls", () => {
    expect(markup).toMatch(/aria-hidden="true"[^>]*data-part="view"/);
    expect(markup.match(/aria-label="Play: /g)).toHaveLength(4);
  });

  it("shows only invented work, with no course codes or email addresses", () => {
    expect(markup).not.toMatch(/\b[A-Z]{2,5}\s?\d{1,3}\b/);
    expect(markup).not.toContain("@");
  });
});
