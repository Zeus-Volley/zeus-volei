import { Calendar, Clock, Trophy, Users, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listActiveEvents, listParticipants } from "../services/eventService";
import type { Event, Participant } from "../services/supabase";
import {
  formatDate,
  getParticipantStats,
} from "../utils/eventDisplay";
import logoZeus from "../public/logo-zeus.png";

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

  const totalConfirmed = items.reduce(
    (total, item) => total + getParticipantStats(item.participants).confirmedCount,
    0,
  );
  const totalWaiting = items.reduce(
    (total, item) => total + getParticipantStats(item.participants).waitingCount,
    0,
  );
  const nextEvent = [...items].sort((a, b) =>
    a.event.event_date.localeCompare(b.event.event_date),
  )[0]?.event;

  return (
    <section className="w-full space-y-10 lg:space-y-12">
      <div className="relative w-full overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-[#0F766E]/35 via-[#0F172A] to-[#2563EB]/24 p-6 shadow-2xl sm:p-10 lg:grid lg:min-h-[440px] lg:grid-cols-[minmax(0,1.15fr)_minmax(420px,0.85fr)] lg:items-center lg:gap-10 lg:p-12 xl:grid-cols-[minmax(0,1.2fr)_minmax(460px,0.8fr)] xl:p-14">
        <div className="relative">
          <span className="zeus-badge-gold inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase">
            <Trophy size={14} />
            Comunidade oficial
          </span>
          <div className="mt-6 flex items-center gap-4">
            <img
              alt="Logo ZEUS Vôlei"
              className="h-20 w-20 rounded-full border border-yellow-300/30 object-cover shadow-xl shadow-yellow-500/10 sm:h-24 sm:w-24"
              src={logoZeus}
            />
            <div>
              <p className="text-sm font-bold uppercase text-[#D4AF37]">
                Eventos e inscrições
              </p>
              <h1 className="zeus-heading text-5xl font-black sm:text-6xl">
                ZEUS VÔLEI
              </h1>
            </div>
          </div>
          <p className="mt-6 max-w-none text-xl font-semibold text-[#F8FAFC] lg:text-2xl">
            Sistema oficial de eventos, inscrições e acompanhamento da comunidade ZEUS.
          </p>
          <p className="zeus-muted mt-3 max-w-none text-base lg:text-lg">
            Garanta sua vaga, acompanhe os próximos eventos e participe de uma
            experiência organizada para atletas e convidados.
          </p>
          <a
            className="zeus-btn-primary mt-8 inline-flex items-center gap-2 rounded px-6 py-3 text-base"
            href="#eventos"
          >
            <Calendar size={18} />
            Ver eventos
          </a>
        </div>

        <div className="relative mt-8 grid w-full gap-4 lg:mt-0">
          <div className="zeus-panel rounded p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase text-[#D4AF37]">
                  Visão geral
                </p>
                <h2 className="mt-1 text-2xl font-black text-white">
                  Próximos eventos
                </h2>
              </div>
              <Zap className="text-[#D4AF37]" size={34} />
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <StatCard label="Ativos" value={items.length} />
              <StatCard label="Inscritos" value={totalConfirmed} />
              <StatCard label="Espera" value={totalWaiting} />
            </div>
          </div>

          <div className="zeus-card rounded p-5">
            <p className="text-sm font-bold uppercase text-[#D4AF37]">
              Destaque
            </p>
            {nextEvent ? (
              <div className="mt-3">
                <h3 className="text-2xl font-black text-white">{nextEvent.title}</h3>
                <div className="mt-4 grid gap-3 text-sm text-[#CBD5E1] sm:grid-cols-2">
                  <span className="inline-flex items-center gap-2">
                    <Calendar size={16} className="text-[#D4AF37]" />
                    {formatDate(nextEvent.event_date)}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Clock size={16} className="text-[#D4AF37]" />
                    {nextEvent.start_time.slice(0, 5)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="zeus-muted mt-3 text-base">
                Nenhum evento ativo no momento.
              </p>
            )}
          </div>
        </div>
      </div>

      <div id="eventos">
        <h2 className="zeus-heading text-3xl font-bold lg:text-4xl">
          Eventos ativos
        </h2>
        <p className="zeus-muted mt-2 text-base lg:text-lg">
          Escolha um evento para participar.
        </p>
      </div>

      {loading && <p className="zeus-muted">Carregando eventos...</p>}
      {error && (
        <p className="rounded border border-red-400/40 bg-red-950/40 p-3 text-red-100">
          {error}
        </p>
      )}
      {!loading && items.length === 0 && (
        <p className="zeus-muted">Nenhum evento ativo no momento.</p>
      )}

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {items.map(({ event, participants }) => {
          const { confirmedCount, waitingCount } = getParticipantStats(participants);
          const capacity = event.max_participants ?? confirmedCount;
          const hasLimit = event.max_participants !== null;
          const isFull = hasLimit && confirmedCount >= capacity;
          const available = Math.max(capacity - confirmedCount, 0);

          return (
            <article key={event.id} className="zeus-card flex h-full flex-col rounded p-5">
              <div className="min-w-0 flex-1">
                <h3 className="text-2xl font-bold text-[#F8FAFC]">{event.title}</h3>
                <div className="mt-4 grid gap-3 text-sm text-[#CBD5E1]">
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
                  <span className="inline-flex items-center gap-2">
                    <Users size={16} className="text-[#0F766E]" />
                    {confirmedCount}/{capacity} vagas preenchidas
                  </span>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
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
              <Link
                className="zeus-btn-primary mt-6 inline-flex items-center justify-center gap-2 rounded px-4 py-3"
                to={`/eventos/${event.id}`}
              >
                <Users size={16} />
                Participar
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function StatCard(props: { label: string; value: number }) {
  return (
    <div className="rounded border border-white/10 bg-white/[0.04] p-3">
      <p className="text-2xl font-black text-white">{props.value}</p>
      <p className="zeus-muted mt-1 text-xs font-medium uppercase">{props.label}</p>
    </div>
  );
}
