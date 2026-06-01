"use client";
/**
 * NDOS — Sidebar de Control del Mapa
 * Capas, búsqueda rápida y acceso a módulos.
 */
import { useState } from "react";
import Link from "next/link";
import { useMapStore } from "@/store/ndos.store";
import {
  Search, Layers, Network, Cable, Globe,
  Server, Shield, FileText, BarChart2, Settings,
} from "lucide-react";

const NAV_LINKS = [
  { href: "/",         label: "Mapa",         icon: <Globe size={16} /> },
  { href: "/nodes",    label: "Nodos",        icon: <Server size={16} /> },
  { href: "/sites",    label: "Sites",        icon: <Network size={16} /> },
  { href: "/fiber",    label: "Fibra",        icon: <Cable size={16} /> },
  { href: "/ipam",     label: "IPAM",         icon: <Shield size={16} /> },
  { href: "/docs",     label: "Documentos",   icon: <FileText size={16} /> },
  { href: "/audit",    label: "Auditoría",    icon: <BarChart2 size={16} /> },
  { href: "/settings", label: "Configuración",icon: <Settings size={16} /> },
];

export default function Sidebar() {
  const { layers, toggleLayer, setSearch, searchQuery } = useMapStore();
  const [showLayers, setShowLayers] = useState(true);

  return (
    <aside className="absolute top-0 left-0 h-full w-64 bg-slate-900/95 backdrop-blur-sm border-r border-slate-700/50 z-20 flex flex-col">
      {/* Logo */}
      <div className="p-4 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Network size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-sm">NDOS</h1>
            <p className="text-slate-500 text-xs">Network Documentation</p>
          </div>
        </div>
      </div>

      {/* Búsqueda */}
      <div className="p-3 border-b border-slate-700/50">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nodo…"
            className="w-full bg-slate-800 border border-slate-600 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>
      </div>

      {/* Capas */}
      <div className="p-3 border-b border-slate-700/50">
        <button
          onClick={() => setShowLayers(!showLayers)}
          className="flex items-center gap-2 text-xs text-slate-400 hover:text-white w-full mb-2 transition-colors"
        >
          <Layers size={14} />
          <span className="font-medium">Capas</span>
        </button>
        {showLayers && (
          <div className="space-y-1.5">
            {layers.map((layer) => (
              <label key={layer.id} className="flex items-center gap-2.5 cursor-pointer group">
                <div
                  onClick={() => toggleLayer(layer.id)}
                  className={`w-9 h-5 rounded-full transition-colors relative ${
                    layer.enabled ? "bg-blue-600" : "bg-slate-700"
                  }`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    layer.enabled ? "translate-x-4" : "translate-x-0.5"
                  }`} />
                </div>
                <span className="flex items-center gap-1.5 text-xs text-slate-300 group-hover:text-white">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: layer.color }}
                  />
                  {layer.label}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Navegación */}
      <nav className="flex-1 p-3 overflow-y-auto">
        <p className="text-xs text-slate-500 font-medium mb-2 px-1">Módulos</p>
        <div className="space-y-0.5">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
            >
              {link.icon}
              {link.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-slate-700/50">
        <p className="text-xs text-slate-600 text-center">NDOS v1.0 — On-Premise</p>
      </div>
    </aside>
  );
}
