"use client";
import dynamic from "next/dynamic";
import Sidebar from "@/components/layout/Sidebar";
import NodePanel from "@/components/nodes/NodePanel";

const NdosMap = dynamic(() => import("@/components/map/NdosMap"), { ssr: false });

export default function HomePage() {
  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950">
      <div className="absolute inset-0">
        <NdosMap />
      </div>
      <Sidebar />
      <NodePanel />
    </main>
  );
}
