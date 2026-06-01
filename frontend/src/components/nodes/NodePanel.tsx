"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import { useMapStore } from "@/store/ndos.store";
import { ndosApi } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { X, Upload, Download, MapPin, Server, FileText, GitBranch } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  active:      "bg-green-500/20 text-green-400",
  inactive:    "bg-slate-500/20 text-slate-400",
  maintenance: "bg-yellow-500/20 text-yellow-400",
  failure:     "bg-red-500/20 text-red-400",
  planned:     "bg-blue-500/20 text-blue-400",
};

export default function NodePanel() {
  const { selectedNodeId, isPanelOpen, closePanel } = useMapStore();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"info"|"tech"|"docs">("info");

  const { data: node, isLoading } = useQuery({
    queryKey: ["node", selectedNodeId],
    queryFn: () => ndosApi.getNode(selectedNodeId!).then((r) => r.data),
    enabled: !!selectedNodeId,
  });

  const { data: docs = [] } = useQuery({
    queryKey: ["docs", selectedNodeId],
    queryFn: () => ndosApi.getDocuments({ node_id: selectedNodeId }).then((r) => r.data),
    enabled: !!selectedNodeId && tab === "docs",
  });

  const uploadMutation = useMutation({
    mutationFn: (fd: FormData) => ndosApi.uploadDocument(fd),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["docs"] }); toast.success("Subido"); },
    onError: () => toast.error("Error al subir"),
  });

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => {
      files.forEach((file) => {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("title", file.name);
        fd.append("category", "other");
        fd.append("node_id", selectedNodeId!);
        uploadMutation.mutate(fd);
      });
    },
  });

  if (!isPanelOpen) return null;

  const TABS = [
    { id: "info",  label: "General",    icon: <MapPin size={12} /> },
    { id: "tech",  label: "Técnico",    icon: <Server size={12} /> },
    { id: "docs",  label: "Documentos", icon: <FileText size={12} /> },
  ] as const;

  return (
    <aside className="absolute top-0 right-0 h-full w-80 bg-slate-900/95 backdrop-blur border-l border-slate-700/50 z-20 flex flex-col shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
        <div className="flex-1 min-w-0">
          {isLoading
            ? <div className="h-4 bg-slate-700 rounded animate-pulse w-24" />
            : <>
                <p className="text-white font-medium text-sm truncate">{node?.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-400 capitalize">{node?.type?.replace(/_/g, " ")}</span>
                  {node?.status && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${STATUS_COLORS[node.status] || ""}`}>
                      {node.status}
                    </span>
                  )}
                </div>
              </>
          }
        </div>
        <button onClick={closePanel} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg">
          <X size={15} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700/50">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex-1 flex items-center justify-center gap-1 py-2 text-xs transition-colors ${
              tab === t.id ? "text-blue-400 border-b-2 border-blue-400" : "text-slate-400 hover:text-slate-200"
            }`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Contenido */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {isLoading
          ? [...Array(5)].map((_, i) => <div key={i} className="h-4 bg-slate-800 rounded animate-pulse" />)
          : <>
              {tab === "info" && node && (
                <>
                  <Row label="Nombre"      v={node.name} />
                  <Row label="Tipo"        v={node.type?.replace(/_/g, " ")} />
                  <Row label="Estado"      v={node.status} />
                  <Row label="Descripción" v={node.description} />
                  <Row label="Dirección"   v={node.address} />
                  {node.location && <>
                    <Row label="Latitud"  v={node.location.lat?.toFixed(6)} />
                    <Row label="Longitud" v={node.location.lng?.toFixed(6)} />
                  </>}
                </>
              )}
              {tab === "tech" && node && (
                <>
                  <Row label="IP"         v={node.ip_address} />
                  <Row label="Máscara"    v={node.subnet_mask} />
                  <Row label="Gateway"    v={node.gateway} />
                  <Row label="MAC"        v={node.mac_address} />
                  <Row label="Modelo"     v={node.model} />
                  <Row label="Fabricante" v={node.manufacturer} />
                  <Row label="Firmware"   v={node.firmware} />
                  <Row label="No. Serie"  v={node.serial_number} />
                  {node.power_watts && <Row label="Consumo" v={`${node.power_watts} W`} />}
                </>
              )}
              {tab === "docs" && (
                <>
                  <div {...getRootProps()}
                    className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${isDragActive ? "border-blue-400 bg-blue-500/10" : "border-slate-600 hover:border-slate-500"}`}>
                    <input {...getInputProps()} />
                    <Upload size={18} className="mx-auto mb-1 text-slate-400" />
                    <p className="text-xs text-slate-400">Arrastra archivos o haz clic</p>
                  </div>
                  <div className="space-y-2 mt-2">
                    {docs.map((doc: any) => (
                      <div key={doc.id} className="flex items-center gap-2 p-2.5 bg-slate-800/50 rounded-lg border border-slate-700/50">
                        <FileText size={14} className="text-slate-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-white truncate">{doc.title}</p>
                          <p className="text-xs text-slate-500">v{doc.version} · {doc.category}</p>
                        </div>
                        <button onClick={async () => {
                          const res = await ndosApi.downloadDocument(doc.id);
                          const url = URL.createObjectURL(res.data);
                          const a = document.createElement("a");
                          a.href = url; a.download = doc.file_name; a.click();
                        }} className="text-slate-400 hover:text-blue-400">
                          <Download size={13} />
                        </button>
                      </div>
                    ))}
                    {docs.length === 0 && <p className="text-xs text-slate-500 text-center py-4">Sin documentos</p>}
                  </div>
                </>
              )}
            </>
        }
      </div>
    </aside>
  );
}

function Row({ label, v }: { label: string; v?: string | null }) {
  if (!v) return null;
  return (
    <div className="flex gap-2">
      <span className="text-xs text-slate-500 w-20 shrink-0">{label}</span>
      <span className="text-xs text-slate-200 break-all">{v}</span>
    </div>
  );
}
