"use client";
/**
 * NDOS — Página: Fibra Óptica
 * Listado de cables y panel visual de hilos por número y color.
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ndosApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Cable, Plus, CheckCircle2, XCircle, Wrench, Clock } from "lucide-react";

const FIBER_COLORS: Record<string, { bg: string; border: string; label: string }> = {
  azul:       { bg: "#2563eb", border: "#1d4ed8", label: "Azul" },
  naranja:    { bg: "#f97316", border: "#ea580c", label: "Naranja" },
  verde:      { bg: "#22c55e", border: "#16a34a", label: "Verde" },
  café:       { bg: "#92400e", border: "#78350f", label: "Café" },
  gris:       { bg: "#6b7280", border: "#4b5563", label: "Gris" },
  blanco:     { bg: "#e5e7eb", border: "#d1d5db", label: "Blanco" },
  rojo:       { bg: "#ef4444", border: "#dc2626", label: "Rojo" },
  negro:      { bg: "#1f2937", border: "#111827", label: "Negro" },
  amarillo:   { bg: "#eab308", border: "#ca8a04", label: "Amarillo" },
  violeta:    { bg: "#8b5cf6", border: "#7c3aed", label: "Violeta" },
  rosa:       { bg: "#ec4899", border: "#db2777", label: "Rosa" },
  aguamarina: { bg: "#06b6d4", border: "#0891b2", label: "Aguamarina" },
};

const STATUS_ICON: Record<string, JSX.Element> = {
  active:      <CheckCircle2 size={12} className="text-green-400" />,
  inactive:    <XCircle      size={12} className="text-slate-400" />,
  maintenance: <Wrench       size={12} className="text-yellow-400" />,
  planned:     <Clock        size={12} className="text-blue-400" />,
  failure:     <XCircle      size={12} className="text-red-400" />,
};

export default function FiberPage() {
  const qc = useQueryClient();
  const [selectedCable, setSelectedCable] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editStrand, setEditStrand] = useState<any>(null);

  const { data: cables = [], isLoading } = useQuery({
    queryKey: ["fiber-cables"],
    queryFn: () => ndosApi.getFiberCables().then((r) => r.data),
  });

  const { data: strands = [] } = useQuery({
    queryKey: ["fiber-strands", selectedCable],
    queryFn: () => ndosApi.getFiberStrands(selectedCable!).then((r) => r.data),
    enabled: !!selectedCable,
  });

  const updateStrand = useMutation({
    mutationFn: ({ id, data }: any) => ndosApi.updateStrand(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fiber-strands"] });
      setEditStrand(null);
      toast.success("Hilo actualizado");
    },
  });

  const selectedCableObj = cables.find((c: any) => c.id === selectedCable);

  // Estadísticas de hilos
  const strandStats = {
    total:       strands.length,
    active:      strands.filter((s: any) => s.status === "active").length,
    inactive:    strands.filter((s: any) => s.status === "inactive").length,
    assigned:    strands.filter((s: any) => s.origin_node || s.dest_node).length,
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 flex gap-6">
      {/* Lista de cables */}
      <div className="w-72 shrink-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-lg font-bold text-white flex items-center gap-2">
            <Cable size={18} className="text-yellow-400" /> Fibra Óptica
          </h1>
          <button onClick={() => setShowModal(true)}
            className="p-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors">
            <Plus size={16} />
          </button>
        </div>

        <div className="space-y-2">
          {isLoading ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-slate-900 rounded-xl animate-pulse" />
            ))
          ) : cables.length === 0 ? (
            <div className="text-center py-12 text-slate-600 text-sm">
              <Cable size={32} className="mx-auto mb-2 opacity-30" />
              Sin cables registrados
            </div>
          ) : (
            cables.map((cable: any) => (
              <button
                key={cable.id}
                onClick={() => setSelectedCable(cable.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                  selectedCable === cable.id
                    ? "bg-yellow-500/10 border-yellow-500/40"
                    : "bg-slate-900 border-slate-700/50 hover:border-slate-600"
                }`}
              >
                <p className="text-sm font-medium text-white truncate">{cable.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-slate-400">
                    {cable.total_strands} hilos
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-xs text-slate-400 capitalize">
                    {cable.fiber_type?.replace(/_/g, " ")}
                  </span>
                  {cable.length_m && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-xs text-slate-400">{cable.length_m}m</span>
                    </>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Panel de hilos */}
      <div className="flex-1">
        {!selectedCable ? (
          <div className="h-full flex items-center justify-center text-slate-600">
            <div className="text-center">
              <Cable size={48} className="mx-auto mb-3 opacity-20" />
              <p>Selecciona un cable para ver sus hilos</p>
            </div>
          </div>
        ) : (
          <>
            {/* Header del cable */}
            <div className="bg-slate-900 border border-slate-700/50 rounded-xl p-4 mb-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-white font-semibold">{selectedCableObj?.name}</h2>
                  <p className="text-sm text-slate-400 mt-0.5 capitalize">
                    {selectedCableObj?.fiber_type?.replace(/_/g, " ")}
                    {selectedCableObj?.length_m && ` · ${selectedCableObj.length_m}m`}
                  </p>
                </div>
                <div className="flex gap-4 text-center text-xs">
                  <div>
                    <p className="text-white font-bold text-lg">{strandStats.total}</p>
                    <p className="text-slate-500">Total</p>
                  </div>
                  <div>
                    <p className="text-green-400 font-bold text-lg">{strandStats.active}</p>
                    <p className="text-slate-500">Activos</p>
                  </div>
                  <div>
                    <p className="text-blue-400 font-bold text-lg">{strandStats.assigned}</p>
                    <p className="text-slate-500">Asignados</p>
                  </div>
                  <div>
                    <p className="text-slate-400 font-bold text-lg">{strandStats.inactive}</p>
                    <p className="text-slate-500">Inactivos</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Grid visual de hilos */}
            <div className="bg-slate-900 border border-slate-700/50 rounded-xl p-4">
              <h3 className="text-sm font-medium text-slate-300 mb-4">
                Distribución de Hilos — {selectedCableObj?.name}
              </h3>
              <div className="grid grid-cols-12 gap-2">
                {strands.map((strand: any) => {
                  const colorInfo = FIBER_COLORS[strand.color] || { bg: "#475569", border: "#334155", label: strand.color };
                  const isAssigned = !!strand.origin_node || !!strand.dest_node;
                  return (
                    <button
                      key={strand.id}
                      onClick={() => setEditStrand(strand)}
                      title={`Hilo ${strand.strand_number} — ${colorInfo.label} — ${strand.status}`}
                      className="relative group"
                    >
                      <div
                        className="w-full aspect-square rounded-lg border-2 transition-transform group-hover:scale-110"
                        style={{
                          backgroundColor: colorInfo.bg,
                          borderColor: isAssigned ? "#22c55e" : colorInfo.border,
                          opacity: strand.status === "inactive" ? 0.4 : 1,
                        }}
                      >
                        <span className="absolute inset-0 flex items-center justify-center text-white text-[9px] font-bold drop-shadow">
                          {strand.strand_number}
                        </span>
                        {/* Indicador de estado */}
                        <span className="absolute top-0.5 right-0.5">
                          {STATUS_ICON[strand.status]}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Leyenda de colores */}
              <div className="mt-5 pt-4 border-t border-slate-700/50">
                <p className="text-xs text-slate-500 mb-2">Leyenda de colores IEC 60794</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(FIBER_COLORS).map(([key, val]) => (
                    <span key={key} className="flex items-center gap-1.5 text-xs text-slate-400">
                      <span className="w-3 h-3 rounded-sm border" style={{ backgroundColor: val.bg, borderColor: val.border }} />
                      {val.label}
                    </span>
                  ))}
                </div>
                <div className="flex gap-4 mt-2">
                  <span className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="w-3 h-3 rounded-sm border-2 border-green-500" />
                    Asignado
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="w-3 h-3 rounded-sm opacity-40 bg-slate-500" />
                    Inactivo
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal editar hilo */}
      {editStrand && (
        <StrandEditModal
          strand={editStrand}
          onClose={() => setEditStrand(null)}
          onSave={(data: any) => updateStrand.mutate({ id: editStrand.id, data })}
        />
      )}

      {/* Modal nuevo cable */}
      {showModal && (
        <CreateCableModal
          onClose={() => setShowModal(false)}
          onSuccess={() => { setShowModal(false); qc.invalidateQueries({ queryKey: ["fiber-cables"] }); }}
        />
      )}
    </div>
  );
}

function StrandEditModal({ strand, onClose, onSave }: any) {
  const [form, setForm] = useState({
    status:      strand.status      || "active",
    color:       strand.color       || "azul",
    description: strand.description || "",
  });
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-80 shadow-2xl">
        <div className="p-5 border-b border-slate-700">
          <h3 className="text-white font-semibold">Hilo #{strand.strand_number}</h3>
          <p className="text-xs text-slate-400 mt-0.5">Editar propiedades</p>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Color</label>
            <select value={form.color} onChange={(e) => setForm(f => ({ ...f, color: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm">
              {Object.entries(FIBER_COLORS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Estado</label>
            <select value={form.status} onChange={(e) => setForm(f => ({ ...f, status: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm">
              {["active","inactive","maintenance","failure"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Descripción / Uso</label>
            <input value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              placeholder="Cliente XYZ, backbone, libre…" />
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-slate-700">
          <button onClick={onClose} className="text-sm text-slate-400 hover:text-white px-4 py-2">Cancelar</button>
          <button onClick={() => onSave(form)}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors">
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

function CreateCableModal({ onClose, onSuccess }: any) {
  const [form, setForm] = useState({ name: "", fiber_type: "monomodo", total_strands: 12, length_m: "" });
  const mutation = useMutation({
    mutationFn: (d: any) => ndosApi.createFiberCable(d),
    onSuccess,
    onError: () => toast.error("Error al crear cable"),
  });
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-96 shadow-2xl">
        <div className="p-5 border-b border-slate-700">
          <h3 className="text-white font-semibold">Nuevo Cable de Fibra</h3>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Nombre *</label>
            <input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="FO-BACKBONE-01"
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Tipo de Fibra</label>
            <select value={form.fiber_type} onChange={(e) => setForm(f => ({ ...f, fiber_type: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm">
              {["monomodo","multimodo_om1","multimodo_om2","multimodo_om3","multimodo_om4"].map((t) => (
                <option key={t} value={t}>{t.replace(/_/g, " ").toUpperCase()}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Cantidad de Hilos</label>
            <input type="number" value={form.total_strands} onChange={(e) => setForm(f => ({ ...f, total_strands: parseInt(e.target.value) }))}
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            <p className="text-xs text-slate-500 mt-1">Los hilos se crearán automáticamente con colores IEC</p>
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Longitud (metros)</label>
            <input type="number" value={form.length_m} onChange={(e) => setForm(f => ({ ...f, length_m: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-slate-700">
          <button onClick={onClose} className="text-sm text-slate-400 hover:text-white px-4 py-2">Cancelar</button>
          <button
            onClick={() => mutation.mutate({ ...form, length_m: form.length_m ? parseFloat(form.length_m as string) : null })}
            disabled={!form.name || mutation.isPending}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors">
            {mutation.isPending ? "Creando…" : "Crear Cable"}
          </button>
        </div>
      </div>
    </div>
  );
}
