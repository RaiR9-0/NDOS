/**
 * NDOS — Cliente HTTP Axios
 * Inyecta automáticamente el JWT en cada request.
 */
import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL + "/api/v1",
  timeout: 30_000,
});

// Inyectar token JWT
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("ndos-auth");
    if (raw) {
      const { state } = JSON.parse(raw);
      if (state?.token) {
        config.headers.Authorization = `Bearer ${state.token}`;
      }
    }
  }
  return config;
});

// Manejo global de errores
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("ndos-auth");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;

// ─── Funciones de API tipadas ─────────────────────────────────────────────────

export const ndosApi = {
  // Auth
  login: (username: string, password: string) => {
    const form = new URLSearchParams();
    form.append("username", username);
    form.append("password", password);
    return api.post("/auth/login", form, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  },
  me: () => api.get("/auth/me"),

  // Nodos
  getNodes: (params?: Record<string, any>) => api.get("/nodes", { params }),
  getNode: (id: string) => api.get(`/nodes/${id}`),
  createNode: (data: any) => api.post("/nodes", data),
  updateNode: (id: string, data: any) => api.put(`/nodes/${id}`, data),
  deleteNode: (id: string) => api.delete(`/nodes/${id}`),

  // Sites
  getSites: () => api.get("/sites"),
  createSite: (data: any) => api.post("/sites", data),

  // Links
  getLinks: () => api.get("/links"),
  createLink: (data: any) => api.post("/links", data),

  // Documentos
  getDocuments: (params?: Record<string, any>) => api.get("/documents", { params }),
  uploadDocument: (formData: FormData) =>
    api.post("/documents/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  downloadDocument: (id: string) =>
    api.get(`/documents/${id}/download`, { responseType: "blob" }),
  getDocumentVersions: (id: string) => api.get(`/documents/${id}/versions`),

  // Fibra
  getFiberCables: () => api.get("/fiber/cables"),
  createFiberCable: (data: any) => api.post("/fiber/cables", data),
  getFiberStrands: (cableId: string) => api.get(`/fiber/cables/${cableId}/strands`),
  updateStrand: (id: string, data: any) => api.patch(`/fiber/strands/${id}`, data),

  // IPAM
  getSegments: (params?: Record<string, any>) => api.get("/ipam/segments", { params }),
  createSegment: (data: any) => api.post("/ipam/segments", data),
  getAddresses: (params?: Record<string, any>) => api.get("/ipam/addresses", { params }),
  registerIp: (data: any) => api.post("/ipam/addresses", data),
  getSegmentUsage: (id: string) => api.get(`/ipam/segments/${id}/usage`),

  // Búsqueda
  search: (q: string) => api.get("/search", { params: { q } }),

  // Auditoría
  getAudit: (params?: Record<string, any>) => api.get("/audit", { params }),
};
