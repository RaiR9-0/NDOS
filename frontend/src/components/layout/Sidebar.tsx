"use client";
import Link from "next/link";
import { useMapStore } from "@/store/ndos.store";
import { Search, Layers, Network, Server, Shield, FileText, BarChart2, Cable } from "lucide-react";

const NAV = [
  { href: "/",       label: "Mapa",       icon: Network },
  { href: "/nodes",  label: "Nodos",      icon: Server },
  { href: "/fiber",  label: "Fibra",      icon: Cable },
  { href: "/ipam",   label: "IPAM",       icon: Shield },
  { href: "/audit",  label: "Auditoría",  icon: BarChart2 },
];

export default function Sidebar() {
  const { layers, toggleLayer, setSearch, searchQuery } = useMapStore();
  return (
    <aside className="absolute top-0 left-0 h-full w-60 bg-slate-900/95 backdrop-blur border-r border-slate-700/50 z-20 flex flex-col">
      {/* Logo */}
      <div className="p-4 border-b border-slate-700/50 flex items-center gap-2">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <Network size={16} className="text-white" />
        </div>
        <div>
          <p className="text-white font-bold text-sm">NDOS</p>
          <p className="text-slate-500 text-xs">Network Docs</p>
        </div>
      </div>

      {/* Búsqueda */}
      <div className="p-3 border-b border-slate-700/50">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nodo…"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Capas */}
      <div className="p-3 border-b border-slate-700/50">
        <p className="text-xs text-slate-500 font-medium mb-2 flex items-center gap-1.5">
          <Layers size={12} /> Capas
        </p>
        <div className="space-y-2">
          {layers.map((layer) => (
            <label key={layer.id} className="flex items-center gap-2 cursor-pointer">
              <div
                onClick={() => toggleLayer(layer.id)}
                className={`w-8 h-4 rounded-full relative transition-colors ${layer.enabled ? "bg-blue-600" : "bg-slate-700"}`}
              >
                <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform ${layer.enabled ? "translate-x-4" : "translate-x-0.5"}`} />
              </div>
              <span className="flex items-center gap-1.5 text-xs text-slate-300">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: layer.color }} />
                {layer.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Navegación */}
      <nav className="flex-1 p-3">
        <p className="text-xs text-slate-500 font-medium mb-2">Módulos</p>
        <div className="space-y-0.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
            >
              <Icon size={14} /> {label}
            </Link>
          ))}
        </div>
      </nav>

      <div className="p-3 border-t border-slate-700/50">
        <p className="text-xs text-slate-600 text-center">NDOS v1.0 · On-Premise</p>
      </div>
    </aside>
  );
}
