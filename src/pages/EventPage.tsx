import { Calendar, Clock, Trash2, UserPlus } from "lucide-react";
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
          ? "Participante adicionado à lista de espera."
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

  if (loading) return <p className="zeus-muted">Carregando evento...</p>;
  if (!event) return <p className="zeus-muted">Evento não encontrado.</p>;

  const capacity = event.max_participants ?? confirmedCount;
  const duration = formatDuration(event);
  const hasLimit = event.max_participants !== null;
  const isFull = hasLimit && confirmedCount >= capacity;
  const available = Math.max(capacity - confirmedCount, 0);

  return (
    <section className="space-y-8">
      <Link to="/" className="zeus-muted text-sm hover:text-white">
        Voltar para eventos
      </Link>

      <div className="zeus-card rounded p-5 lg:p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="zeus-heading text-4xl font-black lg:text-5xl">{event.title}</h1>
            <div className="mt-4 flex flex-wrap gap-4 text-base text-[#CBD5E1]">
              <span className="inline-flex items-center gap-2">
                <Calendar size={16} className="text-[#D4AF37]" />
                {formatDate(event.event_date)}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock size={16} className="text-[#D4AF37]" />
                Início: {event.start_time.slice(0, 5)}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock size={16} className="text-[#2563EB]" />
                Término: {event.end_time?.slice(0, 5) ?? "-"}
              </span>
              {duration && <span>Duração: {duration}</span>}
              <span>
                {confirmedCount}/{capacity} vagas preenchidas
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {!isFull && (
              <span className="zeus-badge-teal rounded-full px-3 py-1 text-xs font-bold">
                {available} vagas disponíveis
              </span>
            )}
            {isFull && (
              <span className="zeus-badge-red rounded-full px-3 py-1 text-xs font-bold">
                Lista principal cheia
              </span>
            )}
            {waitingCount > 0 && (
              <span className="zeus-badge-blue rounded-full px-3 py-1 text-xs font-bold">
                Fila de espera: {waitingCount}
              </span>
            )}
          </div>
        </div>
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

      {event.is_active && (
        <form
          onSubmit={handleJoin}
          className="zeus-panel flex flex-col gap-4 rounded p-5 sm:flex-row sm:items-end lg:p-6"
        >
          <label className="grid flex-1 gap-1">
            <span className="text-sm font-medium text-[#CBD5E1]">Nome</span>
            <input
              autoFocus
              className="zeus-input rounded px-3 py-2"
              maxLength={120}
              onChange={(inputEvent) => setName(inputEvent.target.value)}
              required
              value={name}
            />
          </label>
          <button
            className="zeus-btn-primary inline-flex w-fit items-center gap-2 rounded px-4 py-2 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            <UserPlus size={16} />
            Participar
          </button>
        </form>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <ParticipantList
          badgeClass="zeus-badge-teal"
          deviceId={deviceId}
          onRemove={handleRemove}
          participants={confirmedParticipants}
          title="Participantes confirmados"
        />
        <ParticipantList
          badgeClass="zeus-badge-blue"
          deviceId={deviceId}
          onRemove={handleRemove}
          participants={waitingList}
          title="Fila de espera"
        />
      </div>
    </section>
  );
}

function ParticipantList(props: {
  badgeClass: string;
  deviceId: string;
  onRemove: (participant: Participant) => void;
  participants: Participant[];
  title: string;
}) {
  return (
    <div className="zeus-card rounded p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-bold">{props.title}</h2>
        <span className={`${props.badgeClass} rounded-full px-3 py-1 text-xs font-bold`}>
          {props.participants.length}
        </span>
      </div>
      {props.participants.length === 0 && (
        <p className="zeus-muted text-sm">Nenhum participante.</p>
      )}
      <ul className="space-y-2">
        {props.participants.map((participant) => (
          <li
            key={participant.id}
            className="flex items-center justify-between gap-3 rounded border border-white/10 bg-white/[0.03] px-3 py-2"
          >
            <p className="font-medium">{participant.name}</p>
            {participant.device_id === props.deviceId && (
              <button
                aria-label={`Remover ${participant.name}`}
                className="zeus-btn-danger rounded p-2"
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
