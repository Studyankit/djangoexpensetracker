import axios from "axios";

export const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("finsight_access");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && localStorage.getItem("finsight_refresh")) {
      try {
        const refresh = localStorage.getItem("finsight_refresh");
        const { data } = await axios.post("/api/auth/refresh/", { refresh });
        localStorage.setItem("finsight_access", data.access);
        error.config.headers.Authorization = `Bearer ${data.access}`;
        return api(error.config);
      } catch {
        localStorage.removeItem("finsight_access");
        localStorage.removeItem("finsight_refresh");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);
