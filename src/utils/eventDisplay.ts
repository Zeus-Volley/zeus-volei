import type { Event, Participant } from "../services/supabase";

export function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR");
}

export function formatTimeRange(event: Event): string {
  const startTime = event.start_time.slice(0, 5);
  const endTime = event.end_time?.slice(0, 5);

  if (!endTime) return startTime;
  return `${startTime} às ${endTime}`;
}

export function formatDuration(event: Event): string | null {
  if (!event.end_time) return null;

  const startMinutes = timeToMinutes(event.start_time);
  const endMinutes = timeToMinutes(event.end_time);
  const durationMinutes = endMinutes - startMinutes;

  if (durationMinutes <= 0) return null;

  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;

  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}min`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}min`;
}

export function getParticipantStats(participants: Participant[]) {
  const confirmedCount = participants.filter(
    (participant) => participant.status === "participant",
  ).length;
  const waitingCount = participants.filter(
    (participant) => participant.status === "waiting",
  ).length;

  return { confirmedCount, waitingCount };
}

function timeToMinutes(time: string): number {
  const [hour = "0", minute = "0"] = time.split(":");
  return Number(hour) * 60 + Number(minute);
}
