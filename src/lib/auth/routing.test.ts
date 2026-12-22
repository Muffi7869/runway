import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  getRouteAction,
  isPublicPath,
  skipsOwnerCheck,
} from "./routing";

const publicPaths = ["/", "/privacy", "/login", "/auth/callback", "/private"];

const protectedPaths = [
  "/week",
  "/assignments",
  "/classes",
  "/settings",
  "/api/google/connect",
  "/api/google/callback",
  "/privacy/extra",
  "/privacyx",
  "/privacy-policy",
];

describe("route access decisions", () => {
  it.each(publicPaths)("matches the public path exactly: %s", (pathname) => {
    expect(isPublicPath(pathname)).toBe(true);
  });

  it.each(protectedPaths)("keeps the path protected: %s", (pathname) => {
    expect(isPublicPath(pathname)).toBe(false);
    expect(getRouteAction(pathname, "anonymous")).toBe("redirect_login");
  });

  it("serves the landing page to everyone without an owner check", () => {
    expect(skipsOwnerCheck("/")).toBe(true);
    expect(getRouteAction("/", "anonymous")).toBe("pass");
    expect(getRouteAction("/", "not_owner")).toBe("pass");
    expect(getRouteAction("/", "owner")).toBe("pass");
  });

  it.each(protectedPaths)(
    "does not skip the owner check on a protected path: %s",
    (pathname) => {
      expect(skipsOwnerCheck(pathname)).toBe(false);
    },
  );

  it.each(protectedPaths)(
    "signs out a non-owner on a protected path: %s",
    (pathname) => {
      expect(getRouteAction(pathname, "not_owner")).toBe(
        "sign_out_and_redirect_private",
      );
    },
  );

  it("leaves a non-owner alone on the privacy page", () => {
    expect(skipsOwnerCheck("/privacy")).toBe(true);
    expect(getRouteAction("/privacy", "not_owner")).toBe("pass");
  });

  it.each(["/api/cron/reminder", "/api/cron/morning"])(
    "lets the cron route perform its own bearer check: %s",
    (pathname) => {
      expect(skipsOwnerCheck(pathname)).toBe(true);
    },
  );

  it.each(["/api/cron", "/api/cron/other", "/api/cron/reminder/extra"])(
    "does not bypass owner checks for an unnamed cron path: %s",
    (pathname) => {
      expect(skipsOwnerCheck(pathname)).toBe(false);
    },
  );

  it("sends the owner from the sign-in page into the app", () => {
    expect(getRouteAction("/login", "owner")).toBe("redirect_app");
  });

  it("preserves the old public-path behavior", () => {
    expect(getRouteAction("/login", "anonymous")).toBe("pass");
    expect(getRouteAction("/auth/callback", "anonymous")).toBe("pass");
    expect(getRouteAction("/auth/callback", "not_owner")).toBe("pass");
    expect(getRouteAction("/private", "anonymous")).toBe("pass");
    expect(getRouteAction("/private", "not_owner")).toBe("pass");
  });
});

describe("privacy page source", () => {
  const source = readFileSync(
    new URL("../../app/privacy/page.tsx", import.meta.url),
    "utf8",
  );

  it.each([
    "Limited Use",
    "never sent to AI services",
    "myaccount.google.com",
    "https://github.com/Muffi7869/runway",
  ])("contains the required phrase: %s", (phrase) => {
    expect(source).toContain(phrase);
  });

  it("contains no email-address marker", () => {
    expect(source).not.toContain("@");
  });
});
