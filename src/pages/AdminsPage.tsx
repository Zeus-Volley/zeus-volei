import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import {
  createAdmin,
  deleteAdmin,
  listAdmins,
  updateAdminRole,
} from "../services/authService";
import type { Admin, AdminRole } from "../services/supabase";

export default function AdminsPage() {
  const { admin } = useAuth();
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<AdminRole>("ADMIN");
  const [editingAdminId, setEditingAdminId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadAdmins();
  }, []);

  if (admin?.role !== "MASTER") return <Navigate replace to="/admin" />;

  async function loadAdmins() {
    try {
      setLoading(true);
      setAdmins(await listAdmins());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao listar admins.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      if (editingAdminId) {
        const updatedAdmin = await updateAdminRole(editingAdminId, role);
        setAdmins((current) =>
          current.map((item) => (item.id === updatedAdmin.id ? updatedAdmin : item)),
        );
      } else {
        const newAdmin = await createAdmin({ userId, role });
        setAdmins((current) => [...current, newAdmin]);
      }
      setUserId("");
      setRole("ADMIN");
      setEditingAdminId(null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar admin.");
    }
  }

  async function handleDelete(adminId: string) {
    try {
      await deleteAdmin(adminId);
      setAdmins((current) => current.filter((item) => item.id !== adminId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover admin.");
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <Link to="/admin" className="text-sm text-slate-600 hover:text-slate-950">
          Voltar para admin
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Administradores</h1>
      </div>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="grid gap-3 rounded border bg-white p-4">
        <h2 className="font-medium">
          {editingAdminId ? "Editar administrador" : "Adicionar administrador"}
        </h2>
        {!editingAdminId && (
          <label className="grid gap-1">
            <span className="text-sm">User ID do Supabase Auth</span>
            <input
              className="rounded border px-3 py-2"
              onChange={(event) => setUserId(event.target.value)}
              required
              value={userId}
            />
          </label>
        )}
        <label className="grid gap-1">
          <span className="text-sm">Role</span>
          <select
            className="rounded border px-3 py-2"
            onChange={(event) => setRole(event.target.value as AdminRole)}
            value={role}
          >
            <option value="ADMIN">ADMIN</option>
            <option value="MASTER">MASTER</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button
            className="inline-flex items-center gap-2 rounded bg-slate-900 px-4 py-2 text-white"
            type="submit"
          >
            {editingAdminId ? <Check size={16} /> : <Plus size={16} />}
            {editingAdminId ? "Salvar" : "Adicionar"}
          </button>
          {editingAdminId && (
            <button
              className="inline-flex items-center gap-2 rounded border px-4 py-2 hover:bg-slate-100"
              onClick={() => {
                setEditingAdminId(null);
                setRole("ADMIN");
              }}
              type="button"
            >
              <X size={16} />
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="rounded border bg-white p-4">
        <h2 className="mb-3 font-medium">Usuarios autorizados</h2>
        {loading && <p>Carregando...</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="py-2 pr-3 font-medium">User ID</th>
                <th className="py-2 pr-3 font-medium">Role</th>
                <th className="py-2 text-right font-medium">Acoes</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="py-2 pr-3">{item.user_id}</td>
                  <td className="py-2 pr-3">{item.role}</td>
                  <td className="py-2">
                    <div className="flex justify-end gap-2">
                      <button
                        className="rounded border p-2 hover:bg-slate-100"
                        onClick={() => {
                          setEditingAdminId(item.id);
                          setRole(item.role);
                        }}
                        type="button"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="rounded border p-2 hover:bg-slate-100"
                        onClick={() => void handleDelete(item.id)}
                        type="button"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
