import { Check, Pencil, Plus, Users, X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  closeEvent,
  createEvent,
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

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Administracao</h1>
        <p className="text-sm text-slate-600">Crie, edite e encerre eventos.</p>
      </div>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="grid gap-3 rounded border bg-white p-4">
        <h2 className="font-medium">
          {editingEventId ? "Editar evento" : "Criar evento"}
        </h2>
        <label className="grid gap-1">
          <span className="text-sm">Titulo</span>
          <input
            className="rounded border px-3 py-2"
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            required
            value={form.title}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="grid gap-1">
            <span className="text-sm">Data</span>
            <input
              className="rounded border px-3 py-2"
              onChange={(event) =>
                setForm({ ...form, event_date: event.target.value })
              }
              required
              type="date"
              value={form.event_date}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm">Inicio</span>
            <input
              className="rounded border px-3 py-2"
              onChange={(event) =>
                setForm({ ...form, start_time: event.target.value })
              }
              required
              type="time"
              value={form.start_time}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm">Fim</span>
            <input
              className="rounded border px-3 py-2"
              onChange={(event) =>
                setForm({ ...form, end_time: event.target.value || null })
              }
              type="time"
              value={form.end_time ?? ""}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm">Vagas</span>
            <input
              className="rounded border px-3 py-2"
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
        <div className="flex gap-2">
          <button
            className="inline-flex items-center gap-2 rounded bg-slate-900 px-4 py-2 text-white disabled:bg-slate-400"
            disabled={saving}
            type="submit"
          >
            {editingEventId ? <Check size={16} /> : <Plus size={16} />}
            {editingEventId ? "Salvar" : "Criar"}
          </button>
          {editingEventId && (
            <button
              className="inline-flex items-center gap-2 rounded border px-4 py-2 hover:bg-slate-100"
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

      <div className="space-y-3">
        <h2 className="font-medium">Eventos</h2>
        {loading && <p>Carregando eventos...</p>}
        {!loading && rows.length === 0 && <p>Nenhum evento cadastrado.</p>}
        {rows.map(({ event, participants }) => {
          const { confirmedCount, waitingCount } = getParticipantStats(participants);
          const capacity = event.max_participants ?? confirmedCount;
          const duration = formatDuration(event);

          return (
            <article key={event.id} className="rounded border bg-white p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-medium">{event.title}</h3>
                  <div className="mt-1 flex flex-wrap gap-3 text-sm text-slate-600">
                    <span>Data: {formatDate(event.event_date)}</span>
                    <span>Horario: {formatTimeRange(event)}</span>
                    {duration && <span>Duracao: {duration}</span>}
                    <span>
                      {confirmedCount}/{capacity} participantes
                    </span>
                    {waitingCount > 0 && <span>Lista de espera: {waitingCount}</span>}
                    <span>{event.is_active ? "Ativo" : "Encerrado"}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    className="inline-flex items-center gap-2 rounded border px-3 py-2 text-sm hover:bg-slate-100"
                    to={`/admin/eventos/${event.id}/participantes`}
                  >
                    <Users size={16} />
                    Participantes
                  </Link>
                  <button
                    className="inline-flex items-center gap-2 rounded border px-3 py-2 text-sm hover:bg-slate-100"
                    onClick={() => startEdit(event)}
                    type="button"
                  >
                    <Pencil size={16} />
                    Editar
                  </button>
                  {event.is_active && (
                    <button
                      className="inline-flex items-center gap-2 rounded border px-3 py-2 text-sm hover:bg-slate-100"
                      onClick={() => void handleClose(event.id)}
                      type="button"
                    >
                      <X size={16} />
                      Encerrar
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
