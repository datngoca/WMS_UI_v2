import Axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import { useNotifications } from "@/components/ui/notifications";
import { env } from "@/config/env";
import { paths } from "@/config/paths";
import { useAuthStore } from "@/features/auth/store/auth-store";
import type { ApiResponse, LoginResponse } from "@/types/api";

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

function authRequestInterceptor(config: InternalAxiosRequestConfig) {
  if (config.headers) {
    config.headers.Accept = "application/json";
    config.headers["Accept-Language"] = "vi";
    const token = useAuthStore.getState().token;
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  config.withCredentials = true;
  return config;
}

const getBaseUrl = () => {
  if (typeof window !== "undefined" && window.location.protocol === "https:") {
    // Tránh lỗi Mixed Content khi web chạy trên HTTPS: dùng proxy Vite /api/
    return "/api/";
  }
  let url = env.API_URL;
  if (
    typeof window !== "undefined" &&
    window.location.hostname &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    url = url.replace(/localhost|127\.0\.0\.1/, window.location.hostname);
  }
  return url.endsWith("/") ? `${url}api/` : `${url}/api/`;
};

export const api = Axios.create({
  baseURL: getBaseUrl(),
});

// Client riêng cho refresh token để tránh vòng lặp interceptor
const refreshClient = Axios.create({
  baseURL: env.API_URL + "/api/",
  withCredentials: true,
});

let refreshPromise: Promise<string | null> | null = null;

async function silentRefreshAccessToken(): Promise<string | null> {
  const { refreshToken, clearSession, setSession } = useAuthStore.getState();
  if (!refreshToken) {
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post<ApiResponse<LoginResponse>>("/auth/refresh", { refreshToken })
      .then((res) => {
        const payload = res.data?.data;
        if (payload?.jwt) {
          setSession({
            token: payload.jwt,
            refreshToken: payload.refreshToken ?? refreshToken,
            username: payload.username,
          });
          return payload.jwt;
        }
        clearSession();
        return null;
      })
      .catch(() => {
        clearSession();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

function redirectToLogin() {
  useAuthStore.getState().clearSession();
  const path = window.location.pathname;
  if (!path.startsWith("/auth/") && !path.startsWith("/shop")) {
    const redirectTo = path + window.location.search;
    window.location.href = paths.auth.login.getHref(redirectTo);
  }
}

api.interceptors.request.use(authRequestInterceptor);
api.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError<{ message?: string }>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const requestUrl = originalRequest?.url || "";
    const isAuthEndpoint =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register") ||
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/logout");

    // Tự động gia hạn Access Token bằng Refresh Token khi gặp 401
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;
      const newToken = await silentRefreshAccessToken();
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      }

      redirectToLogin();
      return Promise.reject(error);
    }

    const message =
      error.response?.data?.message ||
      (error.code === "ERR_NETWORK"
        ? "Không thể kết nối đến máy chủ WMS (kiểm tra Backend cổng 8080)."
        : error.message);

    useNotifications.getState().addNotification({
      type: "error",
      title: "Thao tác không thành công",
      message,
    });

    if (error.response?.status === 401 && !isAuthEndpoint) {
      redirectToLogin();
    }

    return Promise.reject(error);
  },
);
