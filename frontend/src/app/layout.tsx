/**
 * NDOS — Root Layout Next.js
 * Providers globales: QueryClient, Toaster.
 */
"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [qc] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  }));

  return (
    <html lang="es" className="dark">
      <head>
        <title>NDOS — Network Documentation</title>
        <meta name="description" content="Network Documentation and Organization System" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="bg-slate-950 text-slate-100 antialiased">
        <QueryClientProvider client={qc}>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: { background: "#1e293b", color: "#f1f5f9", border: "1px solid #334155" },
            }}
          />
        </QueryClientProvider>
      </body>
    </html>
  );
}
