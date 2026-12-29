import {
  normalizeUsername,
  validatePassword,
  validateUsername,
} from "@/lib/user-types";

export const ENV_ADMIN_ID = "env-admin";

export function getEnvAdminCredentials() {
  const username = normalizeUsername(process.env.ADMIN_USERNAME ?? "");
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (validateUsername(username) || validatePassword(password)) {
    return null;
  }
  return { username, password };
}

export function isEnvAdminConfigured() {
  return Boolean(getEnvAdminCredentials());
}

export function isEnvAdminUsername(username: string) {
  const credentials = getEnvAdminCredentials();
  return Boolean(credentials && credentials.username === normalizeUsername(username));
}
