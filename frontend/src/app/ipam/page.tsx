"use client";
/**
 * NDOS — Página: IPAM
 * Visualización de segmentos de red y uso de IPs.
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ndosApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Plus, Shield, Database, ChevronDown, ChevronRight } from "lucide-react";

export default function IpamPage() {
  const qc = useQueryClient();
  const [showSegModal, setShowSegModal] = useState(false);
  const [showIpModal, setShowIpModal]   = useState(false);
  const [expanded, setExpanded]         = useState<string | null>(null);

  const { data: segments = [], isLoading } = useQuery({
    queryKey: ["ipam-segments"],
    queryFn: () => ndosApi.getSegments().then((r) => r.data),
  });

  const { data: addresses = [] } = useQuery({
    queryKey: ["ipam-addresses", expanded],
    queryFn: () =>
      ndosApi.getAddresses({ segment_id: expanded }).then((r) => r.data),
    enabled: !!expanded,
  });

  const { data: usage } = useQuery({
    queryKey: ["segment-usage", expanded],
    queryFn: () => ndosApi.getSegmentUsage(expanded!).then((r) => r.data),
    enabled: !!expanded,
  });

  return (
    <div className="min-h-screen bg-slate-950 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Shield size={20} className="text-blue-400" /> IPAM
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Administración de Direcciones IP y Segmentos
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowIpModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors">
            <Plus size={14} /> Registrar IP
          </button>
          <button onClick={() => setShowSegModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors">
            <Plus size={14} /> Nuevo Segmento
          </button>
        </div>
      </div>

      {/* Segmentos */}
      <div className="space-y-3">
        {isLoading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="h-16 bg-slate-900 rounded-xl border border-slate-700/50 animate-pulse" />
          ))
        ) : segments.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <Database size={40} className="mx-auto mb-3 opacity-30" />
            <p>No hay segmentos registrados</p>
          </div>
        ) : (
          segments.map((seg: any) => (
            <div key={seg.id} className="bg-slate-900 border border-slate-700/50 rounded-xl overflow-hidden">
              {/* Cabecera del segmento */}
              <button
                onClick={() => setExpanded(expanded === seg.id ? null : seg.id)}
                className="w-full flex items-center gap-4 p-4 hover:bg-slate-800/50 transition-colors text-left"
              >
                {expanded === seg.id
                  ? <ChevronDown size={16} className="text-blue-400 shrink-0" />
                  : <ChevronRight size={16} className="text-slate-400 shrink-0" />
                }
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-blue-300 font-semibold">{seg.network}</span>
                    {seg.name && <span className="text-slate-400 text-sm">{seg.name}</span>}
                  </div>
                  {seg.gateway && (
                    <p className="text-xs text-slate-500 mt-0.5">Gateway: {seg.gateway}</p>
                  )}
                </div>
                {expanded === seg.id && usage && (
                  <div className="flex gap-4 text-xs">
                    <Stat label="Registradas" value={usage.total_registered} color="text-white" />
                    <Stat label="Asignadas"   value={usage.assigned}         color="text-green-400" />
                    <Stat label="DHCP"        value={usage.dhcp}             color="text-yellow-400" />
                    <Stat label="Reservadas"  value={usage.reserved}         color="text-blue-400" />
                  </div>
                )}
              </button>

              {/* IPs del segmento */}
              {expanded === seg.id && (
                <div className="border-t border-slate-700/50 overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-800/50">
                        <th className="text-left px-4 py-2.5 text-slate-400 font-medium">Dirección</th>
                        <th className="text-left px-4 py-2.5 text-slate-400 font-medium">Descripción</th>
                        <th className="text-left px-4 py-2.5 text-slate-400 font-medium">DHCP</th>
                        <th className="text-left px-4 py-2.5 text-slate-400 font-medium">Reservada</th>
                        <th className="text-left px-4 py-2.5 text-slate-400 font-medium">Nodo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {addresses.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-6 text-slate-600">
                            Sin direcciones en este segmento
                          </td>
                        </tr>
                      ) : (
                        addresses.map((ip: any) => (
                          <tr key={ip.id} className="border-t border-slate-700/30 hover:bg-slate-800/30">
                            <td className="px-4 py-2.5 font-mono text-green-300">{ip.address}</td>
                            <td className="px-4 py-2.5 text-slate-400">{ip.description || "—"}</td>
                            <td className="px-4 py-2.5">
                              {ip.is_dhcp
                                ? <span className="text-yellow-400">DHCP</span>
                                : <span className="text-slate-600">—</span>}
                            </td>
                            <td className="px-4 py-2.5">
                              {ip.is_reserved
                                ? <span className="text-blue-400">Reservada</span>
                                : <span className="text-slate-600">—</span>}
                            </td>
                            <td className="px-4 py-2.5 text-slate-400">
                              {ip.node_id ? ip.node_id.slice(0, 8) + "…" : "—"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Modales */}
      {showSegModal && (
        <SegmentModal
          onClose={() => setShowSegModal(false)}
          onSuccess={() => { setShowSegModal(false); qc.invalidateQueries({ queryKey: ["ipam-segments"] }); }}
        />
      )}
      {showIpModal && (
        <IpModal
          segments={segments}
          onClose={() => setShowIpModal(false)}
          onSuccess={() => { setShowIpModal(false); qc.invalidateQueries({ queryKey: ["ipam-addresses"] }); }}
        />
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <p className={`font-bold text-base ${color}`}>{value}</p>
      <p className="text-slate-500">{label}</p>
    </div>
  );
}

function SegmentModal({ onClose, onSuccess }: any) {
  const [form, setForm] = useState({ network: "", name: "", gateway: "", version: "ipv4", description: "" });
  const mutation = useMutation({
    mutationFn: (d: any) => ndosApi.createSegment(d),
    onSuccess,
    onError: () => toast.error("Error al crear segmento"),
  });
  return (
    <Modal title="Nuevo Segmento de Red" onClose={onClose}>
      <div className="space-y-3 p-5">
        <Field label="Red (CIDR) *" value={form.network} onChange={(v) => setForm(f=>({...f,network:v}))} placeholder="192.168.10.0/24" />
        <Field label="Nombre"       value={form.name}    onChange={(v) => setForm(f=>({...f,name:v}))}    placeholder="LAN-Oficina" />
        <Field label="Gateway"      value={form.gateway} onChange={(v) => setForm(f=>({...f,gateway:v}))} placeholder="192.168.10.1" />
        <div>
          <label className="text-xs text-slate-400 block mb-1">Versión</label>
          <select value={form.version} onChange={(e)=>setForm(f=>({...f,version:e.target.value}))}
            className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm">
            <option value="ipv4">IPv4</option>
            <option value="ipv6">IPv6</option>
          </select>
        </div>
      </div>
      <ModalFooter onClose={onClose} onSave={() => mutation.mutate(form)} disabled={!form.network || mutation.isPending} />
    </Modal>
  );
}

function IpModal({ segments, onClose, onSuccess }: any) {
  const [form, setForm] = useState({ address: "", segment_id: "", description: "", is_dhcp: false, is_reserved: false });
  const mutation = useMutation({
    mutationFn: (d: any) => ndosApi.registerIp(d),
    onSuccess,
    onError: () => toast.error("Error al registrar IP"),
  });
  return (
    <Modal title="Registrar Dirección IP" onClose={onClose}>
      <div className="space-y-3 p-5">
        <Field label="Dirección IP *" value={form.address} onChange={(v)=>setForm(f=>({...f,address:v}))} placeholder="192.168.10.50" />
        <div>
          <label className="text-xs text-slate-400 block mb-1">Segmento</label>
          <select value={form.segment_id} onChange={(e)=>setForm(f=>({...f,segment_id:e.target.value}))}
            className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm">
            <option value="">— Sin segmento —</option>
            {segments.map((s: any) => <option key={s.id} value={s.id}>{s.network} {s.name && `(${s.name})`}</option>)}
          </select>
        </div>
        <Field label="Descripción" value={form.description} onChange={(v)=>setForm(f=>({...f,description:v}))} />
        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input type="checkbox" checked={form.is_dhcp} onChange={(e)=>setForm(f=>({...f,is_dhcp:e.target.checked}))} className="accent-blue-500" />
            DHCP
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input type="checkbox" checked={form.is_reserved} onChange={(e)=>setForm(f=>({...f,is_reserved:e.target.checked}))} className="accent-blue-500" />
            Reservada
          </label>
        </div>
      </div>
      <ModalFooter onClose={onClose} onSave={() => mutation.mutate(form)} disabled={!form.address || mutation.isPending} />
    </Modal>
  );
}

// ─── UI Helpers ───────────────────────────────────────────────────────────────

function Modal({ title, children, onClose }: any) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <h2 className="text-white font-semibold">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalFooter({ onClose, onSave, disabled }: any) {
  return (
    <div className="flex justify-end gap-3 p-5 border-t border-slate-700">
      <button onClick={onClose} className="px-4 py-2 text-sm text-slate-400 hover:text-white">Cancelar</button>
      <button onClick={onSave} disabled={disabled}
        className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors">
        Guardar
      </button>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: any) {
  return (
    <div>
      <label className="text-xs text-slate-400 block mb-1">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
    </div>
  );
}
