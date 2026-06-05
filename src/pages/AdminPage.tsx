import { Check, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import {
  closeEvent,
  createEvent,
  deleteEvent,
  listEvents,
  listParticipants,
  updateEvent,
  type EventInput,
} from "../services/eventService";
import type { Event, Participant } from "../services/supabase";
import {
  formatDate,
  formatDuration,
  formatTimeRange,
  getParticipantStats,
} from "../utils/eventDisplay";

const emptyForm: EventInput = {
  title: "",
  event_date: "",
  start_time: "",
  end_time: null,
  max_participants: null,
};

type EventRow = {
  event: Event;
  participants: Participant[];
};

export default function AdminPage() {
  const { admin } = useAuth();
  const [rows, setRows] = useState<EventRow[]>([]);
  const [form, setForm] = useState<EventInput>(emptyForm);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadEvents();
  }, []);

  async function loadEvents() {
    try {
      setLoading(true);
      const events = await listEvents();
      const eventRows = await Promise.all(
        events.map(async (event) => ({
          event,
          participants: await listParticipants(event.id),
        })),
      );
      setRows(eventRows);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao listar eventos.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(eventForm: FormEvent<HTMLFormElement>) {
    eventForm.preventDefault();

    try {
      setSaving(true);
      if (editingEventId) {
        await updateEvent(editingEventId, form);
      } else {
        await createEvent(form);
      }
      setForm(emptyForm);
      setEditingEventId(null);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar evento.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(event: Event) {
    setEditingEventId(event.id);
    setForm({
      title: event.title,
      event_date: event.event_date,
      start_time: event.start_time.slice(0, 5),
      end_time: event.end_time?.slice(0, 5) ?? null,
      max_participants: event.max_participants,
    });
  }

  async function handleClose(eventId: string) {
    try {
      await closeEvent(eventId);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao encerrar evento.");
    }
  }

  async function handleDelete(event: Event) {
    const confirmed = window.confirm(
      `Excluir o evento "${event.title}" e todos os participantes relacionados?`,
    );

    if (!confirmed) return;

    try {
      await deleteEvent(event);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir evento.");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <h1 className="zeus-heading text-3xl font-black lg:text-4xl">Eventos</h1>
        <p className="zeus-muted mt-2 text-base">
          Crie, edite e encerre eventos oficiais do ZEUS.
        </p>
      </div>

      {error && (
        <p className="rounded border border-red-400/40 bg-red-950/40 p-3 text-red-100">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="zeus-panel grid gap-4 rounded p-5 lg:p-6">
        <h2 className="text-xl font-bold">
          {editingEventId ? "Editar evento" : "Criar evento"}
        </h2>
        <label className="grid gap-1">
          <span className="text-sm font-medium text-[#CBD5E1]">Título</span>
          <input
            className="zeus-input rounded px-3 py-2"
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            required
            value={form.title}
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="grid gap-1">
            <span className="text-sm font-medium text-[#CBD5E1]">Data</span>
            <input
              className="zeus-input rounded px-3 py-2"
              onChange={(event) =>
                setForm({ ...form, event_date: event.target.value })
              }
              required
              type="date"
              value={form.event_date}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm font-medium text-[#CBD5E1]">Início</span>
            <input
              className="zeus-input rounded px-3 py-2"
              onChange={(event) =>
                setForm({ ...form, start_time: event.target.value })
              }
              required
              type="time"
              value={form.start_time}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm font-medium text-[#CBD5E1]">Fim</span>
            <input
              className="zeus-input rounded px-3 py-2"
              onChange={(event) =>
                setForm({ ...form, end_time: event.target.value || null })
              }
              type="time"
              value={form.end_time ?? ""}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm font-medium text-[#CBD5E1]">Vagas</span>
            <input
              className="zeus-input rounded px-3 py-2"
              min={1}
              onChange={(event) =>
                setForm({
                  ...form,
                  max_participants: event.target.value
                    ? Number(event.target.value)
                    : null,
                })
              }
              type="number"
              value={form.max_participants ?? ""}
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            className="zeus-btn-primary inline-flex items-center gap-2 rounded px-4 py-2 disabled:opacity-60"
            disabled={saving}
            type="submit"
          >
            {editingEventId ? <Check size={16} /> : <Plus size={16} />}
            {editingEventId ? "Salvar" : "Criar"}
          </button>
          {editingEventId && (
            <button
              className="zeus-btn-ghost inline-flex items-center gap-2 rounded px-4 py-2"
              onClick={() => {
                setEditingEventId(null);
                setForm(emptyForm);
              }}
              type="button"
            >
              <X size={16} />
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="space-y-4">
        <h2 className="text-xl font-bold">Eventos cadastrados</h2>
        {loading && <p className="zeus-muted">Carregando eventos...</p>}
        {!loading && rows.length === 0 && <p className="zeus-muted">Nenhum evento cadastrado.</p>}
        <div className="grid gap-6 xl:grid-cols-2">
          {rows.map(({ event, participants }) => {
            const { confirmedCount, waitingCount } = getParticipantStats(participants);
            const capacity = event.max_participants ?? confirmedCount;
            const duration = formatDuration(event);

            return (
              <article key={event.id} className="zeus-card rounded p-5">
                <div className="flex h-full flex-col gap-5">
                <div>
                  <h3 className="text-xl font-bold text-[#F8FAFC]">{event.title}</h3>
                  <div className="mt-3 flex flex-wrap gap-3 text-sm text-[#CBD5E1]">
                    <span>Data: {formatDate(event.event_date)}</span>
                    <span>Horário: {formatTimeRange(event)}</span>
                    {duration && <span>Duração: {duration}</span>}
                    <span>
                      {confirmedCount}/{capacity} participantes
                    </span>
                    {waitingCount > 0 && <span>Lista de espera: {waitingCount}</span>}
                    <span className={event.is_active ? "zeus-badge-teal rounded-full px-2 py-0.5 text-xs font-bold" : "zeus-badge-red rounded-full px-2 py-0.5 text-xs font-bold"}>
                      {event.is_active ? "Ativo" : "Encerrado"}
                    </span>
                  </div>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Link
                    className="zeus-btn-secondary inline-flex items-center gap-2 rounded px-3 py-2 text-sm"
                    to={`/admin/eventos/${event.id}/participantes`}
                  >
                    <Users size={16} />
                    Participantes
                  </Link>
                  <button
                    className="zeus-btn-ghost inline-flex items-center gap-2 rounded px-3 py-2 text-sm"
                    onClick={() => startEdit(event)}
                    type="button"
                  >
                    <Pencil size={16} />
                    Editar
                  </button>
                  {event.is_active && (
                    <button
                      className="zeus-btn-ghost inline-flex items-center gap-2 rounded px-3 py-2 text-sm"
                      onClick={() => void handleClose(event.id)}
                      type="button"
                    >
                      <X size={16} />
                      Encerrar
                    </button>
                  )}
                  {admin?.role === "MASTER" && (
                    <button
                      className="zeus-btn-danger inline-flex items-center gap-2 rounded px-3 py-2 text-sm"
                      onClick={() => void handleDelete(event)}
                      type="button"
                    >
                      <Trash2 size={16} />
                      Excluir evento
                    </button>
                  )}
                </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
