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

  if (loading) return <p className="zeus-muted">Carregando participantes...</p>;

  const capacity = event?.max_participants ?? confirmedCount;
  const duration = event ? formatDuration(event) : null;

  return (
    <section className="space-y-8">
      <div>
        <Link to="/admin" className="zeus-muted text-sm hover:text-white">
          Voltar para administração
        </Link>
        <h1 className="zeus-heading mt-2 text-3xl font-black lg:text-4xl">
          {event?.title ?? "Participantes"}
        </h1>
        {event && (
          <div className="mt-3 flex flex-wrap gap-4 text-base text-[#CBD5E1]">
            <span>Data: {formatDate(event.event_date)}</span>
            <span>Horário: {formatTimeRange(event)}</span>
            {duration && <span>Duração: {duration}</span>}
            <span>
              {confirmedCount}/{capacity} participantes
            </span>
            {waitingCount > 0 && <span>Lista de espera: {waitingCount}</span>}
          </div>
        )}
      </div>

      {message && (
        <p className="rounded border border-teal-300/30 bg-teal-950/40 p-3 text-teal-100">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded border border-red-400/40 bg-red-950/40 p-3 text-red-100">
          {error}
        </p>
      )}

      <form onSubmit={handleAdd} className="zeus-panel grid gap-4 rounded p-5 lg:p-6">
        <h2 className="text-xl font-bold">Adicionar participante</h2>
        <div className="grid gap-4 md:grid-cols-[1fr_220px_auto] md:items-end">
          <label className="grid gap-1">
            <span className="text-sm font-medium text-[#CBD5E1]">Nome</span>
            <input
              className="zeus-input rounded px-3 py-2"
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
            <span className="text-sm font-medium text-[#CBD5E1]">Status</span>
            <select
              className="zeus-input rounded px-3 py-2"
              onChange={(inputEvent) =>
                setNewParticipant({
                  ...newParticipant,
                  status: inputEvent.target.value as ParticipantStatus,
                })
              }
              value={newParticipant.status}
            >
              <option value="participant">Participante</option>
              <option value="waiting">Lista de espera</option>
            </select>
          </label>
          <button
            className="zeus-btn-primary inline-flex w-fit items-center gap-2 rounded px-4 py-2 disabled:opacity-60"
            disabled={saving}
            type="submit"
          >
            <Plus size={16} />
            Adicionar
          </button>
        </div>
      </form>

      {editingParticipant && (
        <form onSubmit={handleSave} className="zeus-panel grid gap-4 rounded p-5 lg:p-6">
          <h2 className="text-xl font-bold">Editar participante</h2>
          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <label className="grid gap-1">
              <span className="text-sm font-medium text-[#CBD5E1]">Nome</span>
              <input
                className="zeus-input rounded px-3 py-2"
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
                value={form.name}
              />
            </label>
            <label className="grid gap-1">
              <span className="text-sm font-medium text-[#CBD5E1]">Status</span>
              <select
                className="zeus-input rounded px-3 py-2"
                onChange={(event) =>
                  setForm({
                    ...form,
                    status: event.target.value as ParticipantStatus,
                  })
                }
                value={form.status}
              >
                <option value="participant">Participante</option>
                <option value="waiting">Lista de espera</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              className="zeus-btn-primary inline-flex items-center gap-2 rounded px-4 py-2 disabled:opacity-60"
              disabled={saving}
              type="submit"
            >
              <Check size={16} />
              Salvar
            </button>
            <button
              className="zeus-btn-ghost inline-flex items-center gap-2 rounded px-4 py-2"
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
        title="Participantes confirmados"
      />
      <ParticipantTable
        onEdit={startEdit}
        onRemove={handleRemove}
        onStatusChange={handleStatusChange}
        participants={waitingList}
        title="Fila de espera"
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
    <div className="zeus-card rounded p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{props.title}</h2>
        <span className="zeus-badge-gold rounded-full px-3 py-1 text-xs font-bold">
          {props.participants.length}
        </span>
      </div>
      {props.participants.length === 0 && (
        <p className="zeus-muted text-sm">Nenhum participante.</p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.04]">
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Data</th>
              <th className="px-4 py-3 text-right font-medium">Ações</th>
            </tr>
          </thead>
          <tbody>
            {props.participants.map((participant) => (
              <tr key={participant.id} className="border-b border-white/10 last:border-0">
                <td className="px-4 py-3 font-medium">{participant.name}</td>
                <td className="px-4 py-3">
                  <span
                    className={
                      participant.status === "participant"
                        ? "zeus-badge-teal rounded-full px-2 py-1 text-xs font-bold"
                        : "zeus-badge-blue rounded-full px-2 py-1 text-xs font-bold"
                    }
                  >
                    {participant.status === "participant"
                      ? "Confirmado"
                      : "Fila de espera"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                  {formatDateTime(participant.created_at)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      className="zeus-btn-secondary rounded px-3 py-2"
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
                      className="zeus-btn-ghost rounded p-2"
                      onClick={() => props.onEdit(participant)}
                      type="button"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      aria-label={`Remover ${participant.name}`}
                      className="zeus-btn-danger rounded p-2"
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

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
