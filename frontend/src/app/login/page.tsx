"use client";
/**
 * NDOS — Página: Login
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ndosApi } from "@/lib/api";
import { useAuthStore } from "@/store/ndos.store";
import { Network, Eye, EyeOff, Lock, User } from "lucide-react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router  = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw,   setShowPw]   = useState(false);

  const mutation = useMutation({
    mutationFn: () => ndosApi.login(username, password),
    onSuccess: (res) => {
      setAuth(res.data.access_token, res.data.user);
      toast.success(`Bienvenido, ${res.data.user.full_name || res.data.user.username}`);
      router.push("/");
    },
    onError: () => toast.error("Usuario o contraseña incorrectos"),
  });

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      {/* Fondo decorativo */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-600/5 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/20">
            <Network size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">NDOS</h1>
          <p className="text-slate-400 text-sm mt-1">Network Documentation System</p>
        </div>

        {/* Card de login */}
        <div className="bg-slate-900/80 backdrop-blur border border-slate-700/50 rounded-2xl p-6 shadow-2xl">
          <h2 className="text-white font-semibold mb-5">Iniciar Sesión</h2>

          <div className="space-y-4">
            {/* Usuario */}
            <div>
              <label className="text-xs text-slate-400 block mb-1.5">Usuario</label>
              <div className="relative">
                <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && mutation.mutate()}
                  placeholder="admin"
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all"
                />
              </div>
            </div>

            {/* Contraseña */}
            <div>
              <label className="text-xs text-slate-400 block mb-1.5">Contraseña</label>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && mutation.mutate()}
                  placeholder="••••••••"
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-xl pl-9 pr-9 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all"
                />
                <button
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Botón */}
            <button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || !username || !password}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-medium transition-all shadow-lg shadow-blue-500/20 mt-2"
            >
              {mutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Autenticando…
                </span>
              ) : (
                "Ingresar"
              )}
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600 mt-4">
          Sistema local — Acceso restringido
        </p>
      </div>
    </div>
  );
}
