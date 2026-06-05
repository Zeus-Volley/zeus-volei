import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";

const allowedRoles = new Set(["MASTER", "ADMIN"]);

export default function ProtectedAdminRoute() {
  const location = useLocation();
  const { admin, loading, session } = useAuth();

  if (loading) return <p className="zeus-muted">Verificando acesso...</p>;

  if (!session) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  if (!admin || !allowedRoles.has(admin.role)) {
    return (
      <section className="rounded border border-red-400/40 bg-red-950/40 p-4 text-red-100">
        Acesso negado. Seu usuário não esta cadastrado como administrador.
      </section>
    );
  }

  return <Outlet />;
}
