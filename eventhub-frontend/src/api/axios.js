import axios from "axios";
import { clearSession, getSession } from "../auth/session";

const defaultApiBaseUrl = window.location.protocol === "https:"
  ? "https://localhost:8443/api"
  : "http://localhost:8080/api";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl
});

api.interceptors.request.use((config) => {
  const token = getSession()?.token;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearSession();
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error, fallback = "The request failed.") {
  if (!error.response) {
    return "Cannot reach the backend. Make sure the Spring Boot API is running on http://localhost:8080.";
  }

  const status = error.response.status;
  const serverMessage = error.response.data?.error;

  if (serverMessage?.includes("No static resource")) {
    return "This endpoint is not available on the backend currently running on port 8080. Restart the Spring Boot API so it loads the latest code.";
  }

  if (serverMessage && serverMessage !== "An unexpected error occurred") {
    return serverMessage;
  }

  if (status === 401 || status === 403) {
    return "Your login session cannot access this feature. Login again with an approved account.";
  }

  if (status === 404) {
    return "This feature is not available on the running backend. Restart the Spring Boot API so it loads the latest code.";
  }

  if (status >= 500) {
    return "The backend failed while handling this request. Restart the Spring Boot API and check its terminal output for the exact error.";
  }

  return fallback;
}

export default api;
