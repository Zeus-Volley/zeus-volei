import {
  Activity,
  CalendarDays,
  ClipboardList,
  LogIn,
  LogOut,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./auth/useAuth";
import logoZeus from "./public/logo-zeus.png";

export default function App() {
  const location = useLocation();
  const { admin, loading, logout, session, userLabel } = useAuth();
  const canAccessAdmin = admin?.role === "ADMIN" || admin?.role === "MASTER";
  const isAdminArea = location.pathname.startsWith("/admin");
  const showAdminNav = !loading && session && canAccessAdmin && isAdminArea;
  const adminLinks = [
    { icon: CalendarDays, label: "Eventos", to: "/admin", masterOnly: false },
    {
      icon: Users,
      label: "Participantes",
      to: "/admin/participantes",
      masterOnly: false,
    },
    {
      icon: Shield,
      label: "Administradores",
      to: "/admin/administradores",
      masterOnly: true,
    },
    {
      icon: ClipboardList,
      label: "Auditoria",
      to: "/admin/auditoria",
      masterOnly: true,
    },
  ].filter((item) => !item.masterOnly || admin?.role === "MASTER");

  return (
    <div className="zeus-shell">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#020617]/90 backdrop-blur">
        <nav className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <img
              alt="ZEUS"
              className="h-11 w-11 rounded-full border border-yellow-300/30 object-cover shadow-lg shadow-yellow-500/10"
              src={logoZeus}
            />
            <div className="min-w-0">
              <p className="truncate text-lg font-black tracking-normal text-[#F8FAFC]">
                ZEUS VÔLEI
              </p>
              <p className="hidden text-xs uppercase text-[#D4AF37] sm:block">
                Eventos oficiais
              </p>
            </div>
          </Link>

          {!loading && !session && (
            <Link
              className="zeus-btn-ghost inline-flex items-center gap-2 rounded px-3 py-2 text-sm"
              to="/login"
            >
              <LogIn size={16} />
              Login
            </Link>
          )}

          {!loading && session && canAccessAdmin && (
            <details className="relative">
              <summary className="zeus-btn-ghost flex cursor-pointer list-none items-center gap-2 rounded px-3 py-2 text-sm">
                <Settings size={16} />
                Administração
              </summary>
              <div className="zeus-card absolute right-0 z-10 mt-2 w-64 rounded p-2 shadow">
                <div className="border-b border-white/10 px-2 pb-2 text-sm">
                  <p className="truncate font-medium">{userLabel}</p>
                  <p className="zeus-muted">{admin.role}</p>
                </div>
                {adminLinks.map((item) => (
                  <Link
                    className="mt-1 flex items-center gap-2 rounded px-2 py-2 text-sm text-[#CBD5E1] hover:bg-white/10 hover:text-white"
                    key={item.to}
                    to={item.to}
                  >
                    <item.icon size={16} />
                    {item.label}
                  </Link>
                ))}
                <button
                  className="mt-1 flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm text-[#CBD5E1] hover:bg-white/10 hover:text-white"
                  onClick={() => void logout()}
                  type="button"
                >
                  <LogOut size={16} />
                  Sair
                </button>
              </div>
            </details>
          )}
        </nav>
      </header>

      <div className="mx-auto grid w-full max-w-[1500px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:px-8 lg:py-10">
        {showAdminNav && (
          <aside className="zeus-panel hidden rounded p-4 lg:sticky lg:top-24 lg:block lg:h-[calc(100vh-7rem)]">
            <div className="mb-4 flex items-center gap-3 border-b border-white/10 px-2 pb-4">
              <Activity className="text-[#D4AF37]" size={18} />
              <div>
                <p className="text-sm font-bold">Painel ZEUS</p>
                <p className="zeus-muted text-xs">{admin.role}</p>
              </div>
            </div>
            <nav className="grid gap-2">
              {adminLinks.map((item) => (
                <Link
                  className="flex items-center gap-3 rounded px-3 py-3 text-sm font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white"
                  key={item.to}
                  to={item.to}
                >
                  <item.icon size={16} />
                  {item.label}
                </Link>
              ))}
              <button
                className="flex items-center gap-3 rounded px-3 py-3 text-left text-sm font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white"
                onClick={() => void logout()}
                type="button"
              >
                <LogOut size={16} />
                Sair
              </button>
            </nav>
          </aside>
        )}
        <main className={showAdminNav ? "min-w-0" : "mx-auto w-full max-w-[1500px]"}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
