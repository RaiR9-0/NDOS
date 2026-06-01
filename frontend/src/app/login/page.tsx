"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ndosApi } from "@/lib/api";
import { useAuthStore } from "@/store/ndos.store";
import { Network, Eye, EyeOff } from "lucide-react";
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
    onError: () => toast.error("Credenciales incorrectas"),
  });

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Network size={26} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">NDOS</h1>
          <p className="text-slate-400 text-sm mt-1">Network Documentation System</p>
        </div>
        <div className="bg-slate-900 border border-slate-700/50 rounded-2xl p-6">
          <h2 className="text-white font-medium mb-5">Iniciar Sesión</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Usuario</label>
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && mutation.mutate()}
                placeholder="admin"
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Contraseña</label>
              <div className="relative">
                <input type={showPw ? "text" : "password"} value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && mutation.mutate()}
                  placeholder="••••••••"
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 rounded-xl px-3 py-2.5 pr-9 text-sm focus:outline-none focus:border-blue-500" />
                <button onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                  {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
            <button onClick={() => mutation.mutate()}
              disabled={mutation.isPending || !username || !password}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors">
              {mutation.isPending ? "Autenticando…" : "Ingresar"}
            </button>
          </div>
        </div>
        <p className="text-center text-xs text-slate-600 mt-4">
          Credenciales iniciales: admin / admin123
        </p>
      </div>
    </div>
  );
}
