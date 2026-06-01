import axios from "axios";

const api = axios.create({
  baseURL: (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000") + "/api/v1",
  timeout: 30_000,
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("ndos-auth");
      if (raw) {
        const { state } = JSON.parse(raw);
        if (state?.token) config.headers.Authorization = `Bearer ${state.token}`;
      }
    } catch {}
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("ndos-auth");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;

export const ndosApi = {
  login: (username: string, password: string) => {
    const form = new URLSearchParams();
    form.append("username", username);
    form.append("password", password);
    return api.post("/auth/login", form, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  },
  me: () => api.get("/auth/me"),
  getNodes:   (params?: any) => api.get("/nodes",  { params }),
  getNode:    (id: string)   => api.get(`/nodes/${id}`),
  createNode: (data: any)    => api.post("/nodes", data),
  updateNode: (id: string, data: any) => api.put(`/nodes/${id}`, data),
  deleteNode: (id: string)   => api.delete(`/nodes/${id}`),
  getSites:   ()             => api.get("/sites"),
  createSite: (data: any)    => api.post("/sites", data),
  getLinks:   ()             => api.get("/links"),
  createLink: (data: any)    => api.post("/links", data),
  getDocuments:     (params?: any) => api.get("/documents", { params }),
  uploadDocument:   (fd: FormData) => api.post("/documents/upload", fd, { headers: { "Content-Type": "multipart/form-data" } }),
  downloadDocument: (id: string)   => api.get(`/documents/${id}/download`, { responseType: "blob" }),
  getFiberCables:   ()             => api.get("/fiber/cables"),
  createFiberCable: (data: any)    => api.post("/fiber/cables", data),
  getFiberStrands:  (id: string)   => api.get(`/fiber/cables/${id}/strands`),
  updateStrand:     (id: string, data: any) => api.patch(`/fiber/strands/${id}`, data),
  getSegments:      (params?: any) => api.get("/ipam/segments", { params }),
  createSegment:    (data: any)    => api.post("/ipam/segments", data),
  getAddresses:     (params?: any) => api.get("/ipam/addresses", { params }),
  registerIp:       (data: any)    => api.post("/ipam/addresses", data),
  getSegmentUsage:  (id: string)   => api.get(`/ipam/segments/${id}/usage`),
  search: (q: string) => api.get("/search", { params: { q } }),
  getAudit: (params?: any) => api.get("/audit", { params }),
};
