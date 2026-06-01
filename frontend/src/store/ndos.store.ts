/**
 * NDOS — Store global Zustand
 * Maneja autenticación, estado de UI y nodo seleccionado.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string | null;
  role: "admin" | "engineer" | "documenter" | "operator" | "viewer";
  is_active: boolean;
}

export interface NodeSummary {
  id: string;
  name: string;
  type: string;
  status: string;
  lat?: number;
  lng?: number;
  altitude_m?: number;
}

export interface MapLayer {
  id: string;
  label: string;
  enabled: boolean;
  color: string;
}

// ─── Auth Store ───────────────────────────────────────────────────────────────

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
      isAuthenticated: () => !!get().token,
    }),
    { name: "ndos-auth" }
  )
);

// ─── UI / Mapa Store ──────────────────────────────────────────────────────────

interface MapState {
  selectedNodeId: string | null;
  selectedSiteId: string | null;
  isPanelOpen: boolean;
  layers: MapLayer[];
  searchQuery: string;

  selectNode: (id: string | null) => void;
  selectSite: (id: string | null) => void;
  closePanel: () => void;
  toggleLayer: (layerId: string) => void;
  setSearch: (q: string) => void;
}

const DEFAULT_LAYERS: MapLayer[] = [
  { id: "fiber",    label: "Fibra Óptica",      enabled: true,  color: "#f59e0b" },
  { id: "wireless", label: "Enlace Inalámbrico", enabled: true,  color: "#60a5fa" },
  { id: "backbone", label: "Backbone",           enabled: true,  color: "#f87171" },
  { id: "sites",    label: "Sites / Torres",     enabled: true,  color: "#34d399" },
  { id: "clients",  label: "Clientes",           enabled: false, color: "#a78bfa" },
];

export const useMapStore = create<MapState>()((set) => ({
  selectedNodeId: null,
  selectedSiteId: null,
  isPanelOpen: false,
  layers: DEFAULT_LAYERS,
  searchQuery: "",

  selectNode: (id) => set({ selectedNodeId: id, isPanelOpen: !!id }),
  selectSite: (id) => set({ selectedSiteId: id, isPanelOpen: !!id }),
  closePanel: () => set({ isPanelOpen: false, selectedNodeId: null, selectedSiteId: null }),
  toggleLayer: (layerId) =>
    set((s) => ({
      layers: s.layers.map((l) =>
        l.id === layerId ? { ...l, enabled: !l.enabled } : l
      ),
    })),
  setSearch: (q) => set({ searchQuery: q }),
}));
