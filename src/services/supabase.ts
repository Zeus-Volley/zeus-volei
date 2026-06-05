import { createClient } from "@supabase/supabase-js";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ParticipantStatus = "participant" | "waiting";
export type AdminRole = "MASTER" | "ADMIN";
export type AuditAction =
  | "CREATE_EVENT"
  | "UPDATE_EVENT"
  | "CLOSE_EVENT"
  | "DELETE_EVENT"
  | "ADD_PARTICIPANT"
  | "UPDATE_PARTICIPANT"
  | "REMOVE_PARTICIPANT"
  | "PROMOTE_WAITING"
  | "CREATE_ADMIN"
  | "UPDATE_ADMIN"
  | "DELETE_ADMIN"
  | "LOGIN"
  | "LOGOUT";

export type Event = {
  id: string;
  title: string;
  event_date: string;
  start_time: string;
  end_time: string | null;
  max_participants: number | null;
  is_active: boolean;
  created_at: string;
  closed_at: string | null;
};

export type Participant = {
  id: string;
  event_id: string;
  name: string;
  device_id: string;
  status: ParticipantStatus;
  created_at: string;
};

export type Admin = {
  id: string;
  user_id: string;
  role: AdminRole;
  created_at: string;
};

export type AuditLog = {
  id: string;
  created_at: string;
  admin_user_id: string | null;
  admin_email: string | null;
  action: AuditAction;
  entity_type: string;
  entity_id: string | null;
  description: string;
  metadata: Json;
};

export type Database = {
  public: {
    Tables: {
      events: {
        Row: Event;
        Insert: Omit<Event, "id" | "created_at" | "closed_at"> & {
          id?: string;
          created_at?: string;
          closed_at?: string | null;
        };
        Update: Partial<Omit<Event, "id" | "created_at">>;
        Relationships: [];
      };
      participants: {
        Row: Participant;
        Insert: Omit<Participant, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<Participant, "id" | "created_at">>;
        Relationships: [];
      };
      admins: {
        Row: Admin;
        Insert: Omit<Admin, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<Admin, "id" | "created_at" | "user_id">>;
        Relationships: [];
      };
      audit_logs: {
        Row: AuditLog;
        Insert: Omit<AuditLog, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<AuditLog, "id" | "created_at">>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env",
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
