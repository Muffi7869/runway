const ROOT_PATH = "/";
const PRIVACY_PATH = "/privacy";
const CRON_PATHS = ["/api/cron/reminder", "/api/cron/morning"] as const;

export const PUBLIC_PATHS = [
  "/login",
  "/auth/callback",
  "/private",
  PRIVACY_PATH,
  ROOT_PATH,
] as const;

export type RouteOwnerStatus = "anonymous" | "not_owner" | "owner";

export type RouteAction =
  | "pass"
  | "redirect_login"
  | "redirect_app"
  | "sign_out_and_redirect_private";

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path);
}

export function skipsOwnerCheck(pathname: string): boolean {
  return (
    pathname === ROOT_PATH ||
    pathname === PRIVACY_PATH ||
    CRON_PATHS.some((path) => pathname === path)
  );
}

export function getRouteAction(
  pathname: string,
  ownerStatus: RouteOwnerStatus,
): RouteAction {
  if (pathname === "/login" && ownerStatus === "owner") {
    return "redirect_app";
  }

  if (isPublicPath(pathname)) {
    return "pass";
  }

  if (ownerStatus === "anonymous") {
    return "redirect_login";
  }

  if (ownerStatus === "not_owner") {
    return "sign_out_and_redirect_private";
  }

  return "pass";
}
