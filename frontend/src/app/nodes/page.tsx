"use client";
/**
 * NDOS — Página: Gestión de Nodos
 * Tabla completa con filtros, búsqueda y modal de creación.
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ndosApi } from "@/lib/api";
import toast from "react-hot-toast";
import {
  Plus, Search, Filter, Server, Wifi, Router,
  Trash2, Edit2, Eye, RefreshCw,
} from "lucide-react";
import Link from "next/link";

const NODE_TYPES = [
  "site","tower","switch","router","access_point","radio",
  "olt","onu","server","nap_box","odf","splitter",
  "backbone","wireless_link","client_corp","camera","ups","rack","other",
];

const STATUS_BADGE: Record<string, string> = {
  active:      "bg-green-500/15 text-green-400 border border-green-500/30",
  inactive:    "bg-slate-500/15 text-slate-400 border border-slate-500/30",
  maintenance: "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30",
  failure:     "bg-red-500/15 text-red-400 border border-red-500/30",
  planned:     "bg-blue-500/15 text-blue-400 border border-blue-500/30",
};

const TYPE_ICON: Record<string, JSX.Element> = {
  router:       <Router size={14} />,
  switch:       <Server size={14} />,
  access_point: <Wifi size={14} />,
  server:       <Server size={14} />,
};

export default function NodesPage() {
  const qc = useQueryClient();
  const [search, setSearch]         = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatus]   = useState("");
  const [showModal, setShowModal]   = useState(false);

  const { data: nodes = [], isLoading, refetch } = useQuery({
    queryKey: ["nodes", search, typeFilter, statusFilter],
    queryFn: () =>
      ndosApi.getNodes({
        search:  search  || undefined,
        type:    typeFilter || undefined,
        status:  statusFilter || undefined,
        limit: 500,
      }).then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => ndosApi.deleteNode(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["nodes"] });
      toast.success("Nodo eliminado");
    },
    onError: () => toast.error("Error al eliminar"),
  });

  const handleDelete = (id: string, name: string) => {
    if (confirm(`¿Eliminar nodo "${name}"?`)) deleteMutation.mutate(id);
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-white">Nodos de Red</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {nodes.length} dispositivos registrados
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => refetch()}
            className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-700 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors">
            <RefreshCw size={14} />
          </button>
          <button onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors">
            <Plus size={15} /> Nuevo Nodo
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre…"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="">Todos los tipos</option>
          {NODE_TYPES.map((t) => (
            <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="">Todos los estados</option>
          {["active","inactive","maintenance","failure","planned"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Tabla */}
      <div className="bg-slate-900 border border-slate-700/50 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700/50 bg-slate-800/50">
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Nombre</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Tipo</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">IP</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Estado</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Modelo</th>
              <th className="px-4 py-3 text-xs font-medium text-slate-400 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(8)].map((_, i) => (
                <tr key={i} className="border-b border-slate-700/30">
                  {[...Array(6)].map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 bg-slate-800 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : nodes.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-16 text-slate-500 text-sm">
                  No se encontraron nodos
                </td>
              </tr>
            ) : (
              nodes.map((node: any) => (
                <tr key={node.id}
                  className="border-b border-slate-700/30 hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">
                        {TYPE_ICON[node.type] || <Server size={14} />}
                      </span>
                      <span className="text-white font-medium">{node.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-400 capitalize text-xs">
                    {node.type?.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3 text-slate-300 font-mono text-xs">
                    {node.ip_address || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_BADGE[node.status] || ""}`}>
                      {node.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400 text-xs">{node.model || "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/?node=${node.id}`}
                        className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors">
                        <Eye size={14} />
                      </Link>
                      <button
                        className="p-1.5 text-slate-400 hover:text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-colors">
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(node.id, node.name)}
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de creación */}
      {showModal && (
        <CreateNodeModal
          onClose={() => setShowModal(false)}
          onSuccess={() => {
            setShowModal(false);
            qc.invalidateQueries({ queryKey: ["nodes"] });
          }}
        />
      )}
    </div>
  );
}

// ─── Modal de creación ────────────────────────────────────────────────────────

function CreateNodeModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    name: "", type: "router", status: "active",
    description: "", ip_address: "", subnet_mask: "",
    gateway: "", model: "", manufacturer: "",
    serial_number: "", firmware: "",
    lat: "", lng: "", altitude_m: "",
  });

  const mutation = useMutation({
    mutationFn: (data: any) => ndosApi.createNode(data),
    onSuccess: () => { toast.success("Nodo creado"); onSuccess(); },
    onError: () => toast.error("Error al crear nodo"),
  });

  const handleSubmit = () => {
    const payload: any = { ...form };
    if (form.lat && form.lng) {
      payload.location = {
        lat: parseFloat(form.lat),
        lng: parseFloat(form.lng),
        altitude_m: form.altitude_m ? parseFloat(form.altitude_m) : null,
      };
    }
    delete payload.lat; delete payload.lng; delete payload.altitude_m;
    // Limpiar vacíos
    Object.keys(payload).forEach((k) => { if (!payload[k]) delete payload[k]; });
    mutation.mutate(payload);
  };

  const field = (label: string, key: string, props: any = {}) => (
    <div>
      <label className="text-xs text-slate-400 block mb-1">{label}</label>
      <input
        value={(form as any)[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
        {...props}
      />
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <h2 className="text-white font-semibold">Nuevo Nodo</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl leading-none">×</button>
        </div>
        <div className="overflow-y-auto p-5 grid grid-cols-2 gap-4">
          {field("Nombre *", "name", { placeholder: "SW-CORE-01" })}
          <div>
            <label className="text-xs text-slate-400 block mb-1">Tipo *</label>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              {NODE_TYPES.map((t) => (
                <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Estado</label>
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              {["active","inactive","maintenance","failure","planned"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          {field("Dirección IP",  "ip_address",  { placeholder: "192.168.1.1" })}
          {field("Máscara",       "subnet_mask", { placeholder: "255.255.255.0" })}
          {field("Gateway",       "gateway",     { placeholder: "192.168.1.254" })}
          {field("Modelo",        "model",       { placeholder: "Cisco 2960" })}
          {field("Fabricante",    "manufacturer",{ placeholder: "Cisco" })}
          {field("No. Serie",     "serial_number")}
          {field("Firmware",      "firmware")}
          {field("Latitud",       "lat",         { type: "number", placeholder: "19.4326" })}
          {field("Longitud",      "lng",         { type: "number", placeholder: "-99.1332" })}
          {field("Altitud (m)",   "altitude_m",  { type: "number", placeholder: "2240" })}
          <div className="col-span-2">
            <label className="text-xs text-slate-400 block mb-1">Descripción</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-slate-700">
          <button onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors">
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={mutation.isPending || !form.name}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            {mutation.isPending ? "Guardando…" : "Crear Nodo"}
          </button>
        </div>
      </div>
    </div>
  );
}
