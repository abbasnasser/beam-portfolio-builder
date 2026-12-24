// Usernames that would collide with platform hosts or routes. Enforced in Proxy
// now, and must also be checked wherever usernames are created.
export const RESERVED_USERNAMES = new Set([
  "www",
  "app",
  "api",
  "admin",
  "dashboard",
  "login",
  "logout",
  "invite",
  "q",
  "p",
  "mail",
  "static",
  "assets",
  "support",
  "help",
  "blog",
  "cv",
]);

export const USERNAME_PATTERN = /^[a-z0-9-]{3,40}$/;

export function isUsernameAllowed(username: string): boolean {
  return USERNAME_PATTERN.test(username) && !RESERVED_USERNAMES.has(username);
}
