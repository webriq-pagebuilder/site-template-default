import { createClient } from "next-sanity";
import { config } from "./config";

/**
 * Browser clients that act as the editor signed in to Sanity Studio, using the
 * session Studio already keeps: a token in localStorage, or Sanity's cookie.
 */
function createSessionClients() {
  const base = { ...config, useCdn: false, ignoreBrowserTokenWarning: true };
  const token = getStudioToken();

  return [
    ...(token ? [createClient({ ...base, token })] : []),
    createClient({ ...base, withCredentials: true }),
  ];
}

let sessionClient: ReturnType<typeof findSessionClient>;

/**
 * Resolves to the first client with a valid session, or null if signed out.
 * Checked once per page load.
 */
export function getSessionClient() {
  return (sessionClient ??= findSessionClient());
}

async function findSessionClient() {
  for (const client of createSessionClients()) {
    const user = await client.users.getById("me").catch(() => null);
    if (user?.id) return client;
  }

  return null;
}

function getStudioToken(): string | null {
  try {
    const item = window.localStorage.getItem(
      `__studio_auth_token_${config.projectId}`
    );
    return JSON.parse(item || "{}")?.token || null;
  } catch {
    return null;
  }
}
