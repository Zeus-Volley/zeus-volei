import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  createParticipantAsAdmin,
  getEvent,
  listParticipants,
  removeParticipantAsAdmin,
  updateParticipant,
  type ParticipantInput,
} from "../services/eventService";
import type { Event, Participant, ParticipantStatus } from "../services/supabase";
import {
  formatDate,
  formatDuration,
  formatTimeRange,
  getParticipantStats,
} from "../utils/eventDisplay";

export default function ParticipantsPage() {
  const { eventId } = useParams();
  const [event, setEvent] = useState<Event | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [editingParticipant, setEditingParticipant] =
    useState<Participant | null>(null);
  const [form, setForm] = useState<ParticipantInput>({
    name: "",
    status: "participant",
  });
  const [newParticipant, setNewParticipant] = useState<ParticipantInput>({
    name: "",
    status: "participant",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    void loadData(eventId);
  }, [eventId]);

  async function loadData(id: string) {
    try {
      setLoading(true);
      const [eventData, participantData] = await Promise.all([
        getEvent(id),
        listParticipants(id),
      ]);
      setEvent(eventData);
      setParticipants(participantData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar dados.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd(eventForm: FormEvent<HTMLFormElement>) {
    eventForm.preventDefault();

    if (!event || !newParticipant.name.trim()) return;

    try {
      setSaving(true);
      const participant = await createParticipantAsAdmin({
        event,
        name: newParticipant.name,
        status: newParticipant.status,
      });
      setParticipants((current) => [...current, participant]);
      setNewParticipant({ name: "", status: "participant" });
      setMessage("Participante adicionado.");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao adicionar.");
      setMessage(null);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(participant: Participant) {
    setEditingParticipant(participant);
    setForm({
      name: participant.name,
      status: participant.status,
    });
  }

  async function handleSave(eventForm: FormEvent<HTMLFormElement>) {
    eventForm.preventDefault();

    if (!editingParticipant) return;

    try {
      setSaving(true);
      const updatedParticipant = await updateParticipant(
        editingParticipant.id,
        form,
      );
      updateParticipantInState(updatedParticipant);
      setEditingParticipant(null);
      setMessage("Participante atualizado.");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar.");
      setMessage(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(
    participant: Participant,
    status: ParticipantStatus,
  ) {
    try {
      const updatedParticipant = await updateParticipant(participant.id, {
        name: participant.name,
        status,
      });
      updateParticipantInState(updatedParticipant);
      setMessage("Status atualizado.");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao alterar status.");
      setMessage(null);
    }
  }

  async function handleRemove(participant: Participant) {
    try {
      const result = await removeParticipantAsAdmin(participant);
      setParticipants((current) => {
        const withoutRemoved = current.filter(
          (item) => item.id !== result.removedParticipantId,
        );

        if (!result.promotedParticipant) return withoutRemoved;
        const promotedParticipant = result.promotedParticipant;

        return withoutRemoved.map((item) =>
          item.id === promotedParticipant.id ? promotedParticipant : item,
        );
      });
      setMessage(
        result.promotedParticipant
          ? "Participante removido e lista de espera promovida."
          : "Participante removido.",
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover.");
      setMessage(null);
    }
  }

  function updateParticipantInState(updatedParticipant: Participant) {
    setParticipants((current) =>
      current.map((participant) =>
        participant.id === updatedParticipant.id ? updatedParticipant : participant,
      ),
    );
  }

  const confirmedParticipants = participants.filter(
    (participant) => participant.status === "participant",
  );
  const waitingList = participants.filter(
    (participant) => participant.status === "waiting",
  );
  const { confirmedCount, waitingCount } = getParticipantStats(participants);

  if (loading) return <p>Carregando participantes...</p>;

  const capacity = event?.max_participants ?? confirmedCount;
  const duration = event ? formatDuration(event) : null;

  return (
    <section className="space-y-6">
      <div>
        <Link to="/admin" className="text-sm text-slate-600 hover:text-slate-950">
          Voltar para admin
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">
          {event?.title ?? "Participantes"}
        </h1>
        {event && (
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
            <span>Data: {formatDate(event.event_date)}</span>
            <span>Horario: {formatTimeRange(event)}</span>
            {duration && <span>Duracao: {duration}</span>}
            <span>
              {confirmedCount}/{capacity} participantes
            </span>
            {waitingCount > 0 && <span>Lista de espera: {waitingCount}</span>}
          </div>
        )}
      </div>

      {message && (
        <p className="rounded border border-green-200 bg-green-50 p-3 text-green-700">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleAdd} className="grid gap-3 rounded border bg-white p-4">
        <h2 className="font-medium">Adicionar participante</h2>
        <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
          <label className="grid gap-1">
            <span className="text-sm">Nome</span>
            <input
              className="rounded border px-3 py-2"
              onChange={(inputEvent) =>
                setNewParticipant({
                  ...newParticipant,
                  name: inputEvent.target.value,
                })
              }
              required
              value={newParticipant.name}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm">Status</span>
            <select
              className="rounded border px-3 py-2"
              onChange={(inputEvent) =>
                setNewParticipant({
                  ...newParticipant,
                  status: inputEvent.target.value as ParticipantStatus,
                })
              }
              value={newParticipant.status}
            >
              <option value="participant">participante</option>
              <option value="waiting">lista de espera</option>
            </select>
          </label>
          <button
            className="inline-flex w-fit items-center gap-2 rounded bg-slate-900 px-4 py-2 text-white disabled:bg-slate-400"
            disabled={saving}
            type="submit"
          >
            <Plus size={16} />
            Adicionar
          </button>
        </div>
      </form>

      {editingParticipant && (
        <form onSubmit={handleSave} className="grid gap-3 rounded border bg-white p-4">
          <h2 className="font-medium">Editar participante</h2>
          <label className="grid gap-1">
            <span className="text-sm">Nome</span>
            <input
              className="rounded border px-3 py-2"
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
              value={form.name}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm">Status</span>
            <select
              className="rounded border px-3 py-2"
              onChange={(event) =>
                setForm({
                  ...form,
                  status: event.target.value as ParticipantStatus,
                })
              }
              value={form.status}
            >
              <option value="participant">participante</option>
              <option value="waiting">lista de espera</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button
              className="inline-flex items-center gap-2 rounded bg-slate-900 px-4 py-2 text-white disabled:bg-slate-400"
              disabled={saving}
              type="submit"
            >
              <Check size={16} />
              Salvar
            </button>
            <button
              className="inline-flex items-center gap-2 rounded border px-4 py-2 hover:bg-slate-100"
              onClick={() => setEditingParticipant(null)}
              type="button"
            >
              <X size={16} />
              Cancelar
            </button>
          </div>
        </form>
      )}

      <ParticipantTable
        onEdit={startEdit}
        onRemove={handleRemove}
        onStatusChange={handleStatusChange}
        participants={confirmedParticipants}
        title="Participantes"
      />
      <ParticipantTable
        onEdit={startEdit}
        onRemove={handleRemove}
        onStatusChange={handleStatusChange}
        participants={waitingList}
        title="Lista de espera"
      />
    </section>
  );
}

function ParticipantTable(props: {
  onEdit: (participant: Participant) => void;
  onRemove: (participant: Participant) => void;
  onStatusChange: (participant: Participant, status: ParticipantStatus) => void;
  participants: Participant[];
  title: string;
}) {
  return (
    <div className="rounded border bg-white p-4">
      <h2 className="mb-3 font-medium">{props.title}</h2>
      {props.participants.length === 0 && (
        <p className="text-sm text-slate-600">Nenhum participante.</p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-2 pr-3 font-medium">Nome</th>
              <th className="py-2 pr-3 font-medium">Status</th>
              <th className="py-2 text-right font-medium">Acoes</th>
            </tr>
          </thead>
          <tbody>
            {props.participants.map((participant) => (
              <tr key={participant.id} className="border-b last:border-0">
                <td className="py-2 pr-3">{participant.name}</td>
                <td className="py-2 pr-3">
                  {participant.status === "participant"
                    ? "participante"
                    : "lista de espera"}
                </td>
                <td className="py-2">
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      className="rounded border px-3 py-2 hover:bg-slate-100"
                      onClick={() =>
                        props.onStatusChange(
                          participant,
                          participant.status === "participant"
                            ? "waiting"
                            : "participant",
                        )
                      }
                      type="button"
                    >
                      {participant.status === "participant"
                        ? "Mover para espera"
                        : "Promover"}
                    </button>
                    <button
                      aria-label={`Editar ${participant.name}`}
                      className="rounded border p-2 hover:bg-slate-100"
                      onClick={() => props.onEdit(participant)}
                      type="button"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      aria-label={`Remover ${participant.name}`}
                      className="rounded border p-2 hover:bg-slate-100"
                      onClick={() => props.onRemove(participant)}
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
  );
}
