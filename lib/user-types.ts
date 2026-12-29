export type UserRole = "admin" | "user";

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  createdAt: number;
}

export interface PublicUser {
  id: string;
  username: string;
  role: UserRole;
  createdAt: number;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

export function validateUsername(username: string) {
  if (!/^[a-z0-9_-]{3,32}$/.test(username)) {
    return "Username must be 3-32 characters and use letters, numbers, _ or -.";
  }
  return null;
}

export function validatePassword(password: string) {
  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  return null;
}
