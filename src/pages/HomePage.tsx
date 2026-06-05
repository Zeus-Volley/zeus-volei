import { Clock, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listActiveEvents, listParticipants } from "../services/eventService";
import type { Event, Participant } from "../services/supabase";
import {
  formatDate,
  formatDuration,
  formatTimeRange,
  getParticipantStats,
} from "../utils/eventDisplay";

type EventWithParticipants = {
  event: Event;
  participants: Participant[];
};

export default function HomePage() {
  const [items, setItems] = useState<EventWithParticipants[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadEvents();
  }, []);

  async function loadEvents() {
    try {
      setLoading(true);
      const events = await listActiveEvents();
      const eventsWithParticipants = await Promise.all(
        events.map(async (event) => ({
          event,
          participants: await listParticipants(event.id),
        })),
      );
      setItems(eventsWithParticipants);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao listar eventos.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Eventos ativos</h1>
        <p className="text-sm text-slate-600">Escolha um evento para participar.</p>
      </div>

      {loading && <p>Carregando eventos...</p>}
      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}
      {!loading && items.length === 0 && <p>Nenhum evento ativo no momento.</p>}

      <div className="grid gap-4">
        {items.map(({ event, participants }) => {
          const { confirmedCount, waitingCount } = getParticipantStats(participants);
          const capacity = event.max_participants ?? confirmedCount;
          const duration = formatDuration(event);

          return (
            <article key={event.id} className="rounded border bg-white p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-medium">{event.title}</h2>
                  <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
                    <span className="font-bold">Data: </span> <span>{formatDate(event.event_date)}</span>
                    <span className="inline-flex items-center gap-1 font-bold">
                      <Clock size={16} />
                      Horário: </span> <span>{formatTimeRange(event)}
                    </span>
                    {duration && <span className="font-bold">Duração: </span>} <span>{duration}</span>
                    <span className="font-bold">
                      Participantes: </span> <span>{confirmedCount}/{capacity}
                    </span>
                    {waitingCount > 0 && <span className="font-bold">Lista de espera: </span> }<span>{waitingCount}</span>
                  </div>
                </div>
                <Link
                  className="inline-flex items-center justify-center gap-2 rounded bg-slate-900 px-4 py-2 text-white hover:bg-slate-700"
                  to={`/eventos/${event.id}`}
                >
                  <Users size={16} />
                  Participar
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
