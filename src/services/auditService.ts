import {
  supabase,
  type AuditAction,
  type AuditLog,
  type Json,
} from "./supabase";

export const AUDIT_ACTIONS: AuditAction[] = [
  "CREATE_EVENT",
  "UPDATE_EVENT",
  "CLOSE_EVENT",
  "DELETE_EVENT",
  "ADD_PARTICIPANT",
  "UPDATE_PARTICIPANT",
  "REMOVE_PARTICIPANT",
  "PROMOTE_WAITING",
  "CREATE_ADMIN",
  "UPDATE_ADMIN",
  "DELETE_ADMIN",
  "LOGIN",
  "LOGOUT",
];

export type AuditLogInput = {
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  description: string;
  metadata?: Json;
};

export type AuditLogFilters = {
  action?: AuditAction | "";
  endDate?: string;
  startDate?: string;
  user?: string;
};

export type AuditLogPage = {
  logs: AuditLog[];
  total: number;
};

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;

  const { error } = await supabase.from("audit_logs").insert({
    admin_user_id: user?.id ?? null,
    admin_email: user?.email ?? null,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    description: input.description,
    metadata: input.metadata ?? {},
  });

  if (error) throw error;
}

export async function listAuditLogs(params: {
  filters: AuditLogFilters;
  page: number;
  pageSize: number;
}): Promise<AuditLogPage> {
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  let query = supabase
    .from("audit_logs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.filters.startDate) {
    query = query.gte("created_at", `${params.filters.startDate}T00:00:00`);
  }

  if (params.filters.endDate) {
    query = query.lte("created_at", `${params.filters.endDate}T23:59:59.999`);
  }

  if (params.filters.user?.trim()) {
    query = query.ilike("admin_email", `%${params.filters.user.trim()}%`);
  }

  if (params.filters.action) {
    query = query.eq("action", params.filters.action);
  }

  const { count, data, error } = await query.range(from, to);

  if (error) throw error;

  return {
    logs: data,
    total: count ?? 0,
  };
}
