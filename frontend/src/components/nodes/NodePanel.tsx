"use client";
/**
 * NDOS — Panel Lateral de Nodo
 * Muestra toda la información del nodo seleccionado:
 * datos técnicos, relaciones, documentos adjuntos.
 */
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import { useMapStore } from "@/store/ndos.store";
import { ndosApi } from "@/lib/api";
import toast from "react-hot-toast";
import {
  X, Server, MapPin, Wifi, FileText, Upload,
  Download, Trash2, Network, GitBranch, ChevronRight,
} from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  active:      "bg-green-500/20 text-green-400 border-green-500/30",
  inactive:    "bg-slate-500/20 text-slate-400 border-slate-500/30",
  maintenance: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  failure:     "bg-red-500/20 text-red-400 border-red-500/30",
  planned:     "bg-blue-500/20 text-blue-400 border-blue-500/30",
};

const DOC_ICONS: Record<string, string> = {
  pdf: "📄", config: "⚙️", evidence: "📸", photo: "🖼️",
  plan: "📐", manual: "📚", report: "📊", other: "📎",
};

export default function NodePanel() {
  const { selectedNodeId, isPanelOpen, closePanel } = useMapStore();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<"info" | "tech" | "docs" | "relations">("info");
  const [uploadCategory, setUploadCategory] = useState("other");

  const { data: node, isLoading } = useQuery({
    queryKey: ["node", selectedNodeId],
    queryFn: () => ndosApi.getNode(selectedNodeId!).then((r) => r.data),
    enabled: !!selectedNodeId,
  });

  const { data: documents } = useQuery({
    queryKey: ["docs", selectedNodeId],
    queryFn: () =>
      ndosApi.getDocuments({ node_id: selectedNodeId }).then((r) => r.data),
    enabled: !!selectedNodeId && activeTab === "docs",
  });

  const { data: children } = useQuery({
    queryKey: ["children", selectedNodeId],
    queryFn: () =>
      ndosApi.getNodes({ parent_id: selectedNodeId }).then((r) => r.data),
    enabled: !!selectedNodeId && activeTab === "relations",
  });

  // Upload de documentos
  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => ndosApi.uploadDocument(formData),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["docs", selectedNodeId] });
      toast.success("Documento subido correctamente");
    },
    onError: () => toast.error("Error al subir documento"),
  });

  const onDrop = async (acceptedFiles: File[]) => {
    for (const file of acceptedFiles) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", file.name);
      fd.append("category", uploadCategory);
      fd.append("node_id", selectedNodeId!);
      await uploadMutation.mutateAsync(fd);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  const downloadDoc = async (docId: string, name: string) => {
    const res = await ndosApi.downloadDocument(docId);
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  };

  if (!isPanelOpen) return null;

  const tabs = [
    { id: "info",      label: "General",   icon: <MapPin size={14} /> },
    { id: "tech",      label: "Técnico",   icon: <Server size={14} /> },
    { id: "docs",      label: "Documentos",icon: <FileText size={14} /> },
    { id: "relations", label: "Relaciones",icon: <GitBranch size={14} /> },
  ] as const;

  return (
    <aside className="absolute top-0 right-0 h-full w-96 bg-slate-900/95 backdrop-blur-sm border-l border-slate-700/50 z-20 flex flex-col shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
        <div className="flex-1 min-w-0">
          {isLoading ? (
            <div className="h-5 bg-slate-700 rounded animate-pulse w-32" />
          ) : (
            <>
              <h2 className="text-white font-semibold text-sm truncate">{node?.name}</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-slate-400 capitalize">{node?.type?.replace(/_/g, " ")}</span>
                {node?.status && (
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_COLORS[node.status]}`}>
                    {node.status}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
        <button onClick={closePanel} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors ml-2">
          <X size={16} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700/50">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors ${
              activeTab === t.id
                ? "text-blue-400 border-b-2 border-blue-400 bg-blue-500/5"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Contenido con scroll */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-4 bg-slate-700 rounded animate-pulse" style={{ width: `${70 + i * 5}%` }} />
            ))}
          </div>
        ) : (
          <>
            {/* Tab: General */}
            {activeTab === "info" && node && (
              <div className="space-y-3">
                <InfoRow label="Nombre"      value={node.name} />
                <InfoRow label="Tipo"        value={node.type?.replace(/_/g, " ")} />
                <InfoRow label="Estado"      value={node.status} />
                <InfoRow label="Descripción" value={node.description} />
                <InfoRow label="Dirección"   value={node.address} />
                {node.location && (
                  <>
                    <InfoRow label="Latitud"  value={node.location.lat?.toFixed(6)} />
                    <InfoRow label="Longitud" value={node.location.lng?.toFixed(6)} />
                    {node.location.altitude_m && (
                      <InfoRow label="Altitud" value={`${node.location.altitude_m} m`} />
                    )}
                  </>
                )}
              </div>
            )}

            {/* Tab: Técnico */}
            {activeTab === "tech" && node && (
              <div className="space-y-3">
                <InfoRow label="IP"           value={node.ip_address} />
                <InfoRow label="Máscara"      value={node.subnet_mask} />
                <InfoRow label="Gateway"      value={node.gateway} />
                <InfoRow label="MAC"          value={node.mac_address} />
                <InfoRow label="Modelo"       value={node.model} />
                <InfoRow label="Fabricante"   value={node.manufacturer} />
                <InfoRow label="Firmware"     value={node.firmware} />
                <InfoRow label="No. Serie"    value={node.serial_number} />
                {node.power_watts && (
                  <InfoRow label="Consumo" value={`${node.power_watts} W`} />
                )}
              </div>
            )}

            {/* Tab: Documentos */}
            {activeTab === "docs" && (
              <div className="space-y-4">
                {/* Dropzone */}
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Categoría</label>
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-600 text-slate-200 text-xs rounded-lg px-3 py-2 mb-3"
                  >
                    {["diagram","config","evidence","photo","plan","manual","report","other"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <div
                    {...getRootProps()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                      isDragActive
                        ? "border-blue-400 bg-blue-500/10"
                        : "border-slate-600 hover:border-slate-500"
                    }`}
                  >
                    <input {...getInputProps()} />
                    <Upload size={20} className="mx-auto mb-2 text-slate-400" />
                    <p className="text-xs text-slate-400">
                      {isDragActive ? "Suelta aquí…" : "Arrastra archivos o haz clic"}
                    </p>
                  </div>
                </div>

                {/* Lista de docs */}
                <div className="space-y-2">
                  {documents?.map((doc: any) => (
                    <div key={doc.id} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700/50">
                      <span className="text-lg">{DOC_ICONS[doc.category] || "📎"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-white truncate">{doc.title}</p>
                        <p className="text-xs text-slate-500">
                          v{doc.version} · {doc.category}
                          {doc.file_size && ` · ${(doc.file_size / 1024).toFixed(1)} KB`}
                        </p>
                      </div>
                      <button onClick={() => downloadDoc(doc.id, doc.file_name)} className="text-slate-400 hover:text-blue-400 transition-colors">
                        <Download size={14} />
                      </button>
                    </div>
                  ))}
                  {documents?.length === 0 && (
                    <p className="text-xs text-slate-500 text-center py-4">Sin documentos adjuntos</p>
                  )}
                </div>
              </div>
            )}

            {/* Tab: Relaciones */}
            {activeTab === "relations" && (
              <div className="space-y-2">
                {node?.parent_id && (
                  <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/50">
                    <p className="text-xs text-slate-400 mb-1">Nodo padre</p>
                    <p className="text-xs text-blue-400">{node.parent_id}</p>
                  </div>
                )}
                {children?.map((child: any) => (
                  <div key={child.id} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700/50 cursor-pointer hover:border-blue-500/50 transition-colors"
                    onClick={() => useMapStore.getState().selectNode(child.id)}
                  >
                    <ChevronRight size={14} className="text-slate-400" />
                    <div>
                      <p className="text-xs text-white">{child.name}</p>
                      <p className="text-xs text-slate-500 capitalize">{child.type?.replace(/_/g, " ")}</p>
                    </div>
                  </div>
                ))}
                {children?.length === 0 && !node?.parent_id && (
                  <p className="text-xs text-slate-500 text-center py-4">Sin relaciones registradas</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex gap-3">
      <span className="text-xs text-slate-500 w-24 shrink-0">{label}</span>
      <span className="text-xs text-slate-200 break-all">{value}</span>
    </div>
  );
}
