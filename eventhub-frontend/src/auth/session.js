const AUTH_KEYS = ["token", "role", "username", "userId"];

function decodeJwtPayload(token) {
  const payload = token?.split(".")[1];

  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(window.atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
}

export function clearSession() {
  AUTH_KEYS.forEach((key) => localStorage.removeItem(key));
  window.dispatchEvent(new Event("auth:changed"));
}

export function saveSession(authResponse) {
  localStorage.setItem("token", authResponse.token);
  localStorage.setItem("role", authResponse.role);
  localStorage.setItem("username", authResponse.username);
  localStorage.setItem("userId", authResponse.id);
  window.dispatchEvent(new Event("auth:changed"));
}

export function getSession() {
  const token = localStorage.getItem("token");

  if (!token) {
    return null;
  }

  const payload = decodeJwtPayload(token);
  const expiresAt = payload?.exp ? payload.exp * 1000 : null;

  if (!payload || (expiresAt && expiresAt <= Date.now())) {
    clearSession();
    return null;
  }

  return {
    token,
    role: localStorage.getItem("role"),
    username: localStorage.getItem("username"),
    userId: localStorage.getItem("userId")
  };
}
