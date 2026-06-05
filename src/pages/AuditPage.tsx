import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import {
  AUDIT_ACTIONS,
  listAuditLogs,
  type AuditLogFilters,
} from "../services/auditService";
import type { AuditLog } from "../services/supabase";

const PAGE_SIZE = 20;

export default function AuditPage() {
  const { admin } = useAuth();
  const [draftFilters, setDraftFilters] = useState<AuditLogFilters>({});
  const [filters, setFilters] = useState<AuditLogFilters>({});
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const result = await listAuditLogs({ filters, page, pageSize: PAGE_SIZE });
      setLogs(result.logs);
      setTotal(result.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao listar auditoria.");
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  if (admin?.role !== "MASTER") return <Navigate replace to="/admin" />;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setFilters(draftFilters);
  }

  function clearFilters() {
    setDraftFilters({});
    setFilters({});
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="space-y-8">
      <div>
        <Link to="/admin" className="zeus-muted text-sm hover:text-white">
          Voltar para eventos
        </Link>
        <h1 className="zeus-heading mt-2 text-3xl font-black lg:text-4xl">Auditoria</h1>
        <p className="zeus-muted mt-2 text-base">
          Registros administrativos em ordem do mais recente para o mais antigo.
        </p>
      </div>

      <form
        className="zeus-panel grid gap-4 rounded p-5 lg:grid-cols-[1fr_1fr_1fr_180px_auto] lg:items-end lg:p-6"
        onSubmit={handleSubmit}
      >
        <label className="grid gap-1">
          <span className="text-sm font-medium text-[#CBD5E1]">Início</span>
          <input
            className="zeus-input rounded px-3 py-2"
            onChange={(event) =>
              setDraftFilters({
                ...draftFilters,
                startDate: event.target.value || undefined,
              })
            }
            type="date"
            value={draftFilters.startDate ?? ""}
          />
        </label>
        <label className="grid gap-1">
          <span className="text-sm font-medium text-[#CBD5E1]">Fim</span>
          <input
            className="zeus-input rounded px-3 py-2"
            onChange={(event) =>
              setDraftFilters({
                ...draftFilters,
                endDate: event.target.value || undefined,
              })
            }
            type="date"
            value={draftFilters.endDate ?? ""}
          />
        </label>
        <label className="grid gap-1">
          <span className="text-sm font-medium text-[#CBD5E1]">Usuário</span>
          <input
            className="zeus-input rounded px-3 py-2"
            onChange={(event) =>
              setDraftFilters({
                ...draftFilters,
                user: event.target.value || undefined,
              })
            }
            placeholder="email"
            value={draftFilters.user ?? ""}
          />
        </label>
        <label className="grid gap-1">
          <span className="text-sm font-medium text-[#CBD5E1]">Ação</span>
          <select
            className="zeus-input rounded px-3 py-2"
            onChange={(event) =>
              setDraftFilters({
                ...draftFilters,
                action: event.target.value as AuditLogFilters["action"],
              })
            }
            value={draftFilters.action ?? ""}
          >
            <option value="">Todas</option>
            {AUDIT_ACTIONS.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            className="zeus-btn-primary inline-flex items-center gap-2 rounded px-4 py-2"
            type="submit"
          >
            <Search size={16} />
            Filtrar
          </button>
          <button
            className="zeus-btn-ghost rounded px-4 py-2"
            onClick={clearFilters}
            type="button"
          >
            Limpar
          </button>
        </div>
      </form>

      {error && (
        <p className="rounded border border-red-400/40 bg-red-950/40 p-3 text-red-100">
          {error}
        </p>
      )}

      <div className="zeus-card rounded">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 p-4">
          <h2 className="font-bold">Registros</h2>
          <span className="zeus-muted text-sm">{total} registros</span>
        </div>

        {loading && <p className="zeus-muted p-4">Carregando auditoria...</p>}
        {!loading && logs.length === 0 && (
          <p className="zeus-muted p-4 text-sm">Nenhum registro encontrado.</p>
        )}

        {!loading && logs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.04]">
                  <th className="px-4 py-3 font-medium">Data/Hora</th>
                  <th className="px-4 py-3 font-medium">Usuário</th>
                  <th className="px-4 py-3 font-medium">Ação</th>
                  <th className="px-4 py-3 font-medium">Tipo</th>
                  <th className="px-4 py-3 font-medium">Descrição</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-white/10 last:border-0">
                    <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3">{log.admin_email ?? "-"}</td>
                    <td className="px-4 py-3">
                      <span className="zeus-badge-gold rounded px-2 py-1 text-xs font-bold">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">{log.entity_type}</td>
                    <td className="px-4 py-3">{log.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="zeus-muted text-sm">
          Página {page} de {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            className="zeus-btn-ghost inline-flex items-center gap-2 rounded px-3 py-2 text-sm disabled:opacity-50"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            type="button"
          >
            <ChevronLeft size={16} />
            Anterior
          </button>
          <button
            className="zeus-btn-ghost inline-flex items-center gap-2 rounded px-3 py-2 text-sm disabled:opacity-50"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            type="button"
          >
            Próxima
            <ChevronRight size={16} />
          </button>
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
