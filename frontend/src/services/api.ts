import axios from "axios";

export const api = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
});

let csrfToken = "";

export function setCsrfToken(token: string) {
  csrfToken = token;
}

export async function ensureCsrf() {
  const { data } = await api.get("/auth/csrf");
  setCsrfToken(data.csrf_token);
  return data.csrf_token as string;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || "get").toLowerCase();
  if (!["get", "head", "options"].includes(method)) {
    if (!csrfToken) {
      await ensureCsrf();
    }
    config.headers["X-CSRF-Token"] = csrfToken;
  }
  return config;
});

export function apiError(error: any, fallback = "Something went wrong. Please try again.") {
  const detail = error?.response?.data?.detail;
  if (Array.isArray(detail)) return detail[0]?.msg || fallback;
  if (typeof detail === "string" && detail.trim()) return detail;
  return fallback;
}

api.interceptors.response.use(
  (response) => {
    if (response.data?.csrf_token) {
      setCsrfToken(response.data.csrf_token);
    }
    return response;
  },
  async (error) => {
    const data = error?.response?.data;
    if (typeof Blob !== "undefined" && data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await data.text());
      } catch {
        // Keep the original blob when the body is not JSON.
      }
    }
    return Promise.reject(error);
  },
);
