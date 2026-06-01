"use client";
/**
 * NDOS — Página Principal: Mapa 3D Fullscreen
 */
import dynamic from "next/dynamic";
import Sidebar from "@/components/layout/Sidebar";
import NodePanel from "@/components/nodes/NodePanel";

// Cesium no funciona en SSR
const NdosMap = dynamic(() => import("@/components/map/NdosMap"), { ssr: false });

export default function HomePage() {
  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950">
      {/* Mapa ocupa todo el espacio */}
      <div className="absolute inset-0">
        <NdosMap />
      </div>

      {/* Sidebar izquierdo */}
      <Sidebar />

      {/* Panel derecho de detalle */}
      <NodePanel />
    </main>
  );
}
