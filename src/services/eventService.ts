import { Participant, ParticipantStatus, supabase, type Event } from "./supabase";
import { recordAuditLog } from "./auditService";

export type EventInput = {
  title: string;
  event_date: string;
  start_time: string;
  end_time: string | null;
  max_participants: number | null;
};

export type ParticipantInput = {
  name: string;
  status: ParticipantStatus;
};

export type RemoveParticipantResult = {
  promotedParticipant: Participant | null;
  removedParticipantId: string;
};

const DEVICE_ID_KEY = "deviceId";
const MAX_PARTICIPANTS_PER_DEVICE = 3;
const ADMIN_DEVICE_ID = "admin";

export function getDeviceId(): string {
  const storedDeviceId = localStorage.getItem(DEVICE_ID_KEY);

  if (storedDeviceId) return storedDeviceId;

  const deviceId = crypto.randomUUID();
  localStorage.setItem(DEVICE_ID_KEY, deviceId);
  return deviceId;
}

export async function listActiveEvents(): Promise<Event[]> {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("is_active", true)
    .order("event_date", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) throw error;
  return data;
}

export async function listEvents(): Promise<Event[]> {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("event_date", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) throw error;
  return data;
}

export async function getEvent(eventId: string): Promise<Event | null> {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createEvent(input: EventInput): Promise<Event> {
  const { data, error } = await supabase
    .from("events")
    .insert({ ...input, is_active: true })
    .select()
    .single();

  if (error) throw error;
  await recordAuditLog({
    action: "CREATE_EVENT",
    entityType: "event",
    entityId: data.id,
    description: `Evento ${data.title} criado`,
    metadata: data,
  });
  return data;
}

export async function updateEvent(
  eventId: string,
  input: EventInput,
): Promise<Event> {
  const { data, error } = await supabase
    .from("events")
    .update(input)
    .eq("id", eventId)
    .select()
    .single();

  if (error) throw error;
  await recordAuditLog({
    action: "UPDATE_EVENT",
    entityType: "event",
    entityId: data.id,
    description: `Evento ${data.title} atualizado`,
    metadata: data,
  });
  return data;
}

export async function closeEvent(eventId: string): Promise<void> {
  const event = await getEvent(eventId);
  const { error } = await supabase
    .from("events")
    .update({ is_active: false, closed_at: new Date().toISOString() })
    .eq("id", eventId);

  if (error) throw error;
  await recordAuditLog({
    action: "CLOSE_EVENT",
    entityType: "event",
    entityId: eventId,
    description: `Evento ${event?.title ?? eventId} encerrado`,
    metadata: event ?? { eventId },
  });
}

export async function deleteEvent(event: Event): Promise<void> {
  const { error: participantsError } = await supabase
    .from("participants")
    .delete()
    .eq("event_id", event.id);

  if (participantsError) throw participantsError;

  const { error } = await supabase.from("events").delete().eq("id", event.id);

  if (error) throw error;
  await recordAuditLog({
    action: "DELETE_EVENT",
    entityType: "event",
    entityId: event.id,
    description: `Evento ${event.title} removido`,
    metadata: event,
  });
}

export async function listParticipants(eventId: string): Promise<Participant[]> {
  const { data, error } = await supabase
    .from("participants")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data;
}

export async function joinEvent(params: {
  event: Event;
  name: string;
}): Promise<Participant> {
  const deviceId = getDeviceId();
  const participants = await listParticipants(params.event.id);
  const deviceParticipants = participants.filter(
    (participant) => participant.device_id === deviceId,
  );

  if (deviceParticipants.length >= MAX_PARTICIPANTS_PER_DEVICE) {
    throw new Error("Este aparelho já cadastrou 3 participantes neste evento.");
  }

  return createParticipant({
    event: params.event,
    name: params.name,
    deviceId,
    enforceCapacity: true,
    participants,
  });
}

export async function createParticipantAsAdmin(params: {
  event: Event;
  name: string;
  status?: ParticipantStatus;
}): Promise<Participant> {
  return createParticipant({
    event: params.event,
    name: params.name,
    deviceId: ADMIN_DEVICE_ID,
    enforceCapacity: params.status === undefined,
    forcedStatus: params.status,
  });
}

async function createParticipant(params: {
  deviceId: string;
  enforceCapacity: boolean;
  event: Event;
  forcedStatus?: ParticipantStatus;
  name: string;
  participants?: Participant[];
}): Promise<Participant> {
  const participants =
    params.participants ?? (await listParticipants(params.event.id));
  const confirmedCount = participants.filter(
    (participant) => participant.status === "participant",
  ).length;
  const status: ParticipantStatus =
    params.forcedStatus ??
    (params.enforceCapacity &&
    params.event.max_participants !== null &&
    confirmedCount >= params.event.max_participants
      ? "waiting"
      : "participant");

  const { data, error } = await supabase
    .from("participants")
    .insert({
      event_id: params.event.id,
      name: params.name.trim(),
      device_id: params.deviceId,
      status,
    })
    .select()
    .single();

  if (error) throw error;
  await recordAuditLog({
    action: "ADD_PARTICIPANT",
    entityType: "participant",
    entityId: data.id,
    description: `Participante ${data.name} adicionado ao evento ${params.event.title}`,
    metadata: {
      eventId: params.event.id,
      participant: data,
    },
  });
  return data;
}

export async function updateParticipant(
  participantId: string,
  input: ParticipantInput,
): Promise<Participant> {
  const { data: previousParticipant, error: previousError } = await supabase
    .from("participants")
    .select("*")
    .eq("id", participantId)
    .maybeSingle();

  if (previousError) throw previousError;

  const { data, error } = await supabase
    .from("participants")
    .update({
      name: input.name.trim(),
      status: input.status,
    })
    .eq("id", participantId)
    .select()
    .single();

  if (error) throw error;
  const action =
    previousParticipant?.status === "waiting" && data.status === "participant"
      ? "PROMOTE_WAITING"
      : "UPDATE_PARTICIPANT";
  await recordAuditLog({
    action,
    entityType: "participant",
    entityId: data.id,
    description:
      action === "PROMOTE_WAITING"
        ? `Participante ${data.name} promovido da lista de espera`
        : `Participante ${data.name} atualizado`,
    metadata: {
      previous: previousParticipant,
      current: data,
    },
  });
  return data;
}

export async function removeParticipant(
  participant: Participant,
): Promise<RemoveParticipantResult> {
  const deviceId = getDeviceId();

  if (participant.device_id !== deviceId) {
    throw new Error("Você só pode remover participantes criados neste aparelho.");
  }

  return removeParticipantAndPromote(participant);
}

export async function removeParticipantAsAdmin(
  participant: Participant,
): Promise<RemoveParticipantResult> {
  return removeParticipantAndPromote(participant);
}

async function removeParticipantAndPromote(
  participant: Participant,
): Promise<RemoveParticipantResult> {
  const { error } = await supabase
    .from("participants")
    .delete()
    .eq("id", participant.id)
    .eq("event_id", participant.event_id);

  if (error) throw error;
  await recordAuditLog({
    action: "REMOVE_PARTICIPANT",
    entityType: "participant",
    entityId: participant.id,
    description: `Participante ${participant.name} removido`,
    metadata: participant,
  });

  if (participant.status !== "participant") {
    return { promotedParticipant: null, removedParticipantId: participant.id };
  }

  const promotedParticipant = await promoteOldestWaitingParticipant(
    participant.event_id,
  );

  return { promotedParticipant, removedParticipantId: participant.id };
}

async function promoteOldestWaitingParticipant(
  eventId: string,
): Promise<Participant | null> {
  const { data: waitingParticipant, error: waitingError } = await supabase
    .from("participants")
    .select("*")
    .eq("event_id", eventId)
    .eq("status", "waiting")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (waitingError) throw waitingError;
  if (!waitingParticipant) return null;

  const { data, error } = await supabase
    .from("participants")
    .update({ status: "participant" })
    .eq("id", waitingParticipant.id)
    .select()
    .single();

  if (error) throw error;
  await recordAuditLog({
    action: "PROMOTE_WAITING",
    entityType: "participant",
    entityId: data.id,
    description: `Participante ${data.name} promovido da lista de espera`,
    metadata: data,
  });
  return data;
}
