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
      setError(err instanceof Error ? err.message : "Erro ao listar administradores.");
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
      setError(err instanceof Error ? err.message : "Erro ao salvar administrador.");
    }
  }

  async function handleDelete(adminId: string) {
    try {
      await deleteAdmin(adminId);
      setAdmins((current) => current.filter((item) => item.id !== adminId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover administrador.");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <Link to="/admin" className="zeus-muted text-sm hover:text-white">
          Voltar para administração
        </Link>
        <h1 className="zeus-heading mt-2 text-3xl font-black lg:text-4xl">Administradores</h1>
      </div>

      {error && (
        <p className="rounded border border-red-400/40 bg-red-950/40 p-3 text-red-100">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="zeus-panel grid gap-4 rounded p-5 lg:p-6">
        <h2 className="text-xl font-bold">
          {editingAdminId ? "Editar administrador" : "Adicionar administrador"}
        </h2>
        {!editingAdminId && (
          <label className="grid gap-1">
            <span className="text-sm font-medium text-[#CBD5E1]">ID do usuário no Supabase Auth</span>
            <input
              className="zeus-input rounded px-3 py-2"
              onChange={(event) => setUserId(event.target.value)}
              required
              value={userId}
            />
          </label>
        )}
        <label className="grid gap-1">
          <span className="text-sm font-medium text-[#CBD5E1]">Perfil</span>
          <select
            className="zeus-input rounded px-3 py-2"
            onChange={(event) => setRole(event.target.value as AdminRole)}
            value={role}
          >
            <option value="ADMIN">ADMIN</option>
            <option value="MASTER">MASTER</option>
          </select>
        </label>
        <div className="flex flex-wrap gap-3">
          <button
            className="zeus-btn-primary inline-flex items-center gap-2 rounded px-4 py-2"
            type="submit"
          >
            {editingAdminId ? <Check size={16} /> : <Plus size={16} />}
            {editingAdminId ? "Salvar" : "Adicionar"}
          </button>
          {editingAdminId && (
            <button
              className="zeus-btn-ghost inline-flex items-center gap-2 rounded px-4 py-2"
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

      <div className="zeus-card rounded p-5">
        <h2 className="mb-4 text-xl font-bold">Usuários autorizados</h2>
        {loading && <p className="zeus-muted">Carregando...</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04]">
                <th className="px-4 py-3 font-medium">Usuário</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 text-right font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((item) => (
                <tr key={item.id} className="border-b border-white/10 last:border-0">
                  <td className="px-4 py-3 font-medium">{item.user_id}</td>
                  <td className="px-4 py-3">
                    <span className="zeus-badge-gold rounded px-2 py-1 text-xs font-bold">
                      {item.role}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                    {formatDateTime(item.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        className="zeus-btn-ghost rounded p-2"
                        onClick={() => {
                          setEditingAdminId(item.id);
                          setRole(item.role);
                        }}
                        type="button"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="zeus-btn-danger rounded p-2"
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

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
