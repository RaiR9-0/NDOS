"use client";
/**
 * NDOS — Mapa de Red (Placeholder)
 * Vista SVG interactiva de nodos mientras se integra CesiumJS.
 * Muestra nodos como círculos con enlaces entre ellos.
 */
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ndosApi } from "@/lib/api";
import { useMapStore } from "@/store/ndos.store";

const NODE_COLORS: Record<string, string> = {
  site:          "#34d399",
  tower:         "#34d399",
  router:        "#60a5fa",
  switch:        "#818cf8",
  access_point:  "#a78bfa",
  radio:         "#c084fc",
  olt:           "#f59e0b",
  onu:           "#fbbf24",
  server:        "#94a3b8",
  nap_box:       "#fb923c",
  backbone:      "#f87171",
  client_corp:   "#e879f9",
  camera:        "#22d3ee",
  ups:           "#4ade80",
  rack:          "#64748b",
  other:         "#cbd5e1",
};

// Posiciones fijas para demo cuando no hay coords GPS
function pseudoPos(id: string, index: number, total: number) {
  const angle = (index / total) * 2 * Math.PI;
  const r = 160 + (id.charCodeAt(0) % 60);
  return {
    x: 400 + r * Math.cos(angle),
    y: 300 + r * Math.sin(angle),
  };
}

export default function NdosMap() {
  const { selectNode, layers, searchQuery } = useMapStore();

  const { data: nodes = [] } = useQuery({
    queryKey: ["nodes"],
    queryFn: () => ndosApi.getNodes({ limit: 200 }).then((r) => r.data),
    refetchInterval: 60_000,
  });

  const { data: links = [] } = useQuery({
    queryKey: ["links"],
    queryFn: () => ndosApi.getLinks().then((r) => r.data),
  });

  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeLayers = layers.filter((l) => l.enabled).map((l) => l.id);
  const filter = searchQuery.toLowerCase();

  const visibleNodes = nodes.filter((n: any) => {
    if (filter && !n.name.toLowerCase().includes(filter)) return false;
    if ((n.type === "site" || n.type === "tower") && !activeLayers.includes("sites")) return false;
    if (n.type === "client_corp" && !activeLayers.includes("clients")) return false;
    return true;
  });

  // Mapa de posiciones
  const posMap = new Map<string, { x: number; y: number }>();
  visibleNodes.forEach((n: any, i: number) => {
    if (n.lat && n.lng) {
      // Proyección simple lat/lng → pantalla
      posMap.set(n.id, {
        x: 100 + ((n.lng + 180) / 360) * 600,
        y: 100 + ((90 - n.lat) / 180) * 400,
      });
    } else {
      posMap.set(n.id, pseudoPos(n.id, i, visibleNodes.length));
    }
  });

  const LINK_COLORS: Record<string, string> = {
    fiber:    "#f59e0b",
    wireless: "#60a5fa",
    backbone: "#f87171",
    copper:   "#a78bfa",
    secondary:"#94a3b8",
  };

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden">
      {/* Grid de fondo */}
      <svg className="absolute inset-0 w-full h-full opacity-10" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#475569" strokeWidth="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      {/* SVG principal del mapa */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 800 600"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Enlaces */}
        {links
          .filter((l: any) => activeLayers.includes(l.type))
          .map((link: any) => {
            const a = posMap.get(link.node_a_id);
            const b = posMap.get(link.node_b_id);
            if (!a || !b) return null;
            return (
              <line
                key={link.id}
                x1={a.x} y1={a.y}
                x2={b.x} y2={b.y}
                stroke={LINK_COLORS[link.type] || "#94a3b8"}
                strokeWidth={link.type === "backbone" ? 2.5 : 1.5}
                strokeOpacity={0.6}
                strokeDasharray={link.type === "wireless" ? "6 4" : undefined}
              />
            );
          })}

        {/* Nodos */}
        {visibleNodes.map((node: any) => {
          const pos = posMap.get(node.id);
          if (!pos) return null;
          const color = NODE_COLORS[node.type] || "#cbd5e1";
          const isHovered = hoveredId === node.id;
          const r = isHovered ? 10 : 7;

          return (
            <g
              key={node.id}
              style={{ cursor: "pointer" }}
              onClick={() => selectNode(node.id)}
              onMouseEnter={() => setHoveredId(node.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              {/* Halo al hover */}
              {isHovered && (
                <circle cx={pos.x} cy={pos.y} r={16} fill={color} opacity={0.15} />
              )}
              {/* Círculo principal */}
              <circle
                cx={pos.x} cy={pos.y} r={r}
                fill={color}
                stroke="#0f172a"
                strokeWidth={1.5}
                opacity={node.status === "inactive" ? 0.4 : 1}
              />
              {/* Indicador de falla */}
              {node.status === "failure" && (
                <circle cx={pos.x + 6} cy={pos.y - 6} r={3} fill="#ef4444" stroke="#0f172a" strokeWidth={1} />
              )}
              {/* Etiqueta */}
              <text
                x={pos.x}
                y={pos.y + 18}
                textAnchor="middle"
                fill="white"
                fontSize={isHovered ? 11 : 9}
                fontFamily="Arial, sans-serif"
                opacity={isHovered ? 1 : 0.7}
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                {node.name.length > 14 ? node.name.slice(0, 13) + "…" : node.name}
              </text>
            </g>
          );
        })}

        {/* Mensaje cuando no hay nodos */}
        {visibleNodes.length === 0 && (
          <g>
            <text x="400" y="280" textAnchor="middle" fill="#475569" fontSize="16" fontFamily="Arial">
              Sin nodos registrados
            </text>
            <text x="400" y="305" textAnchor="middle" fill="#334155" fontSize="12" fontFamily="Arial">
              Agrega nodos desde el módulo Nodos →
            </text>
          </g>
        )}
      </svg>

      {/* Badge de info */}
      <div className="absolute bottom-4 left-72 bg-slate-900/80 backdrop-blur border border-slate-700/50 rounded-lg px-3 py-1.5 text-xs text-slate-400">
        {visibleNodes.length} nodos · {links.length} enlaces
        <span className="ml-3 text-slate-600">Vista esquemática — Cesium 3D disponible con token</span>
      </div>
    </div>
  );
}
