import { Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listEvents, listParticipants } from "../services/eventService";
import type { Event, Participant } from "../services/supabase";
import {
  formatDate,
  formatTimeRange,
  getParticipantStats,
} from "../utils/eventDisplay";

type EventRow = {
  event: Event;
  participants: Participant[];
};

export default function ParticipantsIndexPage() {
  const [rows, setRows] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadRows();
  }, []);

  async function loadRows() {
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

  return (
    <section className="space-y-8">
      <div>
        <h1 className="zeus-heading text-3xl font-black lg:text-4xl">Participantes</h1>
        <p className="zeus-muted mt-2 text-base">
          Selecione um evento para gerenciar participantes.
        </p>
      </div>

      {error && (
        <p className="rounded border border-red-400/40 bg-red-950/40 p-3 text-red-100">
          {error}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        {loading && <p className="zeus-muted">Carregando eventos...</p>}
        {!loading && rows.length === 0 && <p className="zeus-muted">Nenhum evento cadastrado.</p>}
        {rows.map(({ event, participants }) => {
          const { confirmedCount, waitingCount } = getParticipantStats(participants);
          const capacity = event.max_participants ?? confirmedCount;

          return (
            <article key={event.id} className="zeus-card rounded p-5">
              <div className="flex h-full flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-xl font-bold">{event.title}</h2>
                  <div className="mt-3 flex flex-wrap gap-3 text-sm text-[#CBD5E1]">
                    <span>{formatDate(event.event_date)}</span>
                    <span>{formatTimeRange(event)}</span>
                    <span>
                      {confirmedCount}/{capacity} participantes
                    </span>
                    {waitingCount > 0 && <span>Espera: {waitingCount}</span>}
                  </div>
                </div>
                <Link
                  className="zeus-btn-secondary inline-flex w-fit items-center gap-2 rounded px-3 py-2 text-sm"
                  to={`/admin/eventos/${event.id}/participantes`}
                >
                  <Users size={16} />
                  Gerenciar
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
