import { Trash2, UserPlus } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getDeviceId,
  getEvent,
  joinEvent,
  listParticipants,
  removeParticipant,
} from "../services/eventService";
import type { Event, Participant } from "../services/supabase";
import {
  formatDate,
  formatDuration,
  formatTimeRange,
  getParticipantStats,
} from "../utils/eventDisplay";

export default function EventPage() {
  const { eventId } = useParams();
  const [event, setEvent] = useState<Event | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const deviceId = useMemo(() => getDeviceId(), []);
  const confirmedParticipants = participants.filter(
    (participant) => participant.status === "participant",
  );
  const waitingList = participants.filter(
    (participant) => participant.status === "waiting",
  );
  const { confirmedCount, waitingCount } = getParticipantStats(participants);

  useEffect(() => {
    if (!eventId) return;
    void loadEvent(eventId);
  }, [eventId]);

  async function loadEvent(id: string) {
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
      setError(err instanceof Error ? err.message : "Erro ao carregar evento.");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(eventForm: FormEvent<HTMLFormElement>) {
    eventForm.preventDefault();

    if (!event) return;
    if (!name.trim()) {
      setError("Informe o nome do participante.");
      return;
    }

    try {
      setSubmitting(true);
      const participant = await joinEvent({ event, name });
      setParticipants((current) => [...current, participant]);
      setName("");
      setMessage(
        participant.status === "waiting"
          ? "Participante adicionado a lista de espera."
          : "Participante confirmado.",
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao participar.");
      setMessage(null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(participant: Participant) {
    try {
      const result = await removeParticipant(participant);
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
      setMessage("Participante removido.");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover.");
      setMessage(null);
    }
  }

  if (loading) return <p>Carregando evento...</p>;
  if (!event) return <p>Evento não encontrado.</p>;

  const capacity = event.max_participants ?? confirmedCount;
  const duration = formatDuration(event);

  return (
    <section className="space-y-6">
      <Link to="/" className="text-sm text-slate-600 hover:text-slate-950">
        Voltar para eventos
      </Link>

      <div>
        <h1 className="text-2xl font-semibold">{event.title}</h1>
        <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
          <span>Data: {formatDate(event.event_date)}</span>
          <span>Horário: {formatTimeRange(event)}</span>
          {duration && <span>Duração: {duration}</span>}
          <span>
            {confirmedCount}/{capacity} participantes
          </span>
          {waitingCount > 0 && <span>Lista de espera: {waitingCount}</span>}
        </div>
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

      {event.is_active && (
        <form
          onSubmit={handleJoin}
          className="flex flex-col gap-3 rounded border bg-white p-4 sm:flex-row sm:items-end"
        >
          <label className="grid flex-1 gap-1">
            <span className="text-sm">Nome</span>
            <input
              autoFocus
              className="rounded border px-3 py-2"
              maxLength={120}
              onChange={(inputEvent) => setName(inputEvent.target.value)}
              required
              value={name}
            />
          </label>
          <button
            className="inline-flex w-fit items-center gap-2 rounded bg-slate-900 px-4 py-2 text-white disabled:cursor-not-allowed disabled:bg-slate-400"
            disabled={submitting}
            type="submit"
          >
            <UserPlus size={16} />
            Participar
          </button>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <ParticipantList
          deviceId={deviceId}
          onRemove={handleRemove}
          participants={confirmedParticipants}
          title="Participantes"
        />
        <ParticipantList
          deviceId={deviceId}
          onRemove={handleRemove}
          participants={waitingList}
          title="Lista de espera"
        />
      </div>
    </section>
  );
}

function ParticipantList(props: {
  deviceId: string;
  onRemove: (participant: Participant) => void;
  participants: Participant[];
  title: string;
}) {
  return (
    <div className="rounded border bg-white p-4">
      <h2 className="mb-3 font-medium">{props.title}</h2>
      {props.participants.length === 0 && (
        <p className="text-sm text-slate-600">Nenhum participante.</p>
      )}
      <ul className="space-y-2">
        {props.participants.map((participant) => (
          <li
            key={participant.id}
            className="flex items-center justify-between gap-3 rounded border px-3 py-2"
          >
            <p>{participant.name}</p>
            {participant.device_id === props.deviceId && (
              <button
                aria-label={`Remover ${participant.name}`}
                className="rounded border p-2 hover:bg-slate-100"
                onClick={() => props.onRemove(participant)}
                type="button"
              >
                <Trash2 size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
