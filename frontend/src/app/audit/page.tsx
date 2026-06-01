"use client";
/**
 * NDOS — Página: Auditoría
 * Historial de acciones del sistema con filtros.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ndosApi } from "@/lib/api";
import { BarChart2, User, Calendar, Activity } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

const ACTION_STYLES: Record<string, string> = {
  create:   "bg-green-500/10 text-green-400 border border-green-500/20",
  update:   "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
  delete:   "bg-red-500/10 text-red-400 border border-red-500/20",
  upload:   "bg-blue-500/10 text-blue-400 border border-blue-500/20",
  download: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
  login:    "bg-slate-500/10 text-slate-400 border border-slate-500/20",
  logout:   "bg-slate-500/10 text-slate-400 border border-slate-500/20",
};

export default function AuditPage() {
  const [entityFilter, setEntityFilter] = useState("");

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["audit", entityFilter],
    queryFn: () =>
      ndosApi.getAudit({
        entity_type: entityFilter || undefined,
        limit: 200,
      }).then((r) => r.data),
  });

  // Estadísticas rápidas
  const stats = {
    total:   logs.length,
    creates: logs.filter((l: any) => l.action === "create").length,
    updates: logs.filter((l: any) => l.action === "update").length,
    deletes: logs.filter((l: any) => l.action === "delete").length,
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart2 size={20} className="text-blue-400" /> Auditoría
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">Trazabilidad completa de acciones</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total",     value: stats.total,   color: "text-white",       icon: <Activity size={16} /> },
          { label: "Creaciones",value: stats.creates, color: "text-green-400",   icon: <Activity size={16} /> },
          { label: "Ediciones", value: stats.updates, color: "text-yellow-400",  icon: <Activity size={16} /> },
          { label: "Eliminaciones",value:stats.deletes,color:"text-red-400",     icon: <Activity size={16} /> },
        ].map((s) => (
          <div key={s.label} className="bg-slate-900 border border-slate-700/50 rounded-xl p-4">
            <p className="text-xs text-slate-400 mb-1">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex gap-3 mb-5">
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="">Todas las entidades</option>
          {["node","site","link","document","fiber","ip"].map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
      </div>

      {/* Log */}
      <div className="bg-slate-900 border border-slate-700/50 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700/50 bg-slate-800/50">
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Fecha</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Usuario</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Acción</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Entidad</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Detalle</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(10)].map((_, i) => (
                <tr key={i} className="border-b border-slate-700/30">
                  {[...Array(5)].map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 bg-slate-800 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-16 text-slate-500">
                  Sin registros de auditoría
                </td>
              </tr>
            ) : (
              logs.map((log: any) => (
                <tr key={log.id} className="border-b border-slate-700/30 hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">
                    {log.created_at
                      ? format(new Date(log.created_at), "dd MMM yyyy HH:mm", { locale: es })
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 text-xs text-slate-300">
                      <User size={12} className="text-slate-500" />
                      {log.user_id ? log.user_id.slice(0, 8) + "…" : "Sistema"}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${ACTION_STYLES[log.action] || ""}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400 text-xs capitalize">
                    {log.entity_type || "—"}
                    {log.entity_id && (
                      <span className="text-slate-600 ml-1">
                        #{log.entity_id.slice(0, 6)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">
                    {log.detail ? JSON.stringify(log.detail) : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
