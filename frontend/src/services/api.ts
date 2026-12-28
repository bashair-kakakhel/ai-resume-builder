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

api.interceptors.response.use(
  (response) => {
    if (response.data?.csrf_token) {
      setCsrfToken(response.data.csrf_token);
    }
    return response;
  },
  (error) => Promise.reject(error),
);
