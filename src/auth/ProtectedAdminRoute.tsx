import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";

const allowedRoles = new Set(["MASTER", "ADMIN"]);

export default function ProtectedAdminRoute() {
  const location = useLocation();
  const { admin, loading, session } = useAuth();

  if (loading) return <p>Verificando acesso...</p>;

  if (!session) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  if (!admin || !allowedRoles.has(admin.role)) {
    return (
      <section className="rounded border border-red-200 bg-red-50 p-4 text-red-700">
        Acesso negado. Seu usuário não esta cadastrado como administrador.
      </section>
    );
  }

  return <Outlet />;
}
