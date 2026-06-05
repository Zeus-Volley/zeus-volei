import { CalendarDays, LogIn, LogOut, Settings, Shield } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import { useAuth } from "./auth/useAuth";

export default function App() {
  const { admin, loading, logout, session, userLabel } = useAuth();
  const canAccessAdmin = admin?.role === "ADMIN" || admin?.role === "MASTER";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b bg-white">
        <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <CalendarDays size={20} />
            Eventos
          </Link>

          {!loading && !session && (
            <Link
              className="inline-flex items-center gap-2 rounded border px-3 py-2 text-sm hover:bg-slate-100"
              to="/login"
            >
              <LogIn size={16} />
              Login
            </Link>
          )}

          {!loading && session && canAccessAdmin && (
            <details className="relative">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded border px-3 py-2 text-sm hover:bg-slate-100">
                <Settings size={16} />
                Administracao
              </summary>
              <div className="absolute right-0 z-10 mt-2 w-64 rounded border bg-white p-2 shadow">
                <div className="border-b px-2 pb-2 text-sm">
                  <p className="truncate font-medium">{userLabel}</p>
                  <p className="text-slate-600">{admin.role}</p>
                </div>
                <Link
                  className="mt-2 flex items-center gap-2 rounded px-2 py-2 text-sm hover:bg-slate-100"
                  to="/admin"
                >
                  <Shield size={16} />
                  Painel
                </Link>
                {admin.role === "MASTER" && (
                  <Link
                    className="flex items-center gap-2 rounded px-2 py-2 text-sm hover:bg-slate-100"
                    to="/admin/administradores"
                  >
                    <Shield size={16} />
                    Administradores
                  </Link>
                )}
                <button
                  className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm hover:bg-slate-100"
                  onClick={() => void logout()}
                  type="button"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            </details>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
