import type { Session } from "@supabase/supabase-js";
import { supabase, type Admin, type AdminRole } from "./supabase";

export async function signInAdmin(params: {
  email: string;
  password: string;
}): Promise<Session> {
  const { data, error } = await supabase.auth.signInWithPassword(params);

  if (error) throw error;
  if (!data.session) throw new Error("Nao foi possivel iniciar a sessao.");

  return data.session;
}

export async function signOutAdmin(): Promise<void> {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}

export async function getCurrentSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();

  if (error) throw error;
  return data.session;
}

export async function getAdminByUserId(userId: string): Promise<Admin | null> {
  const { data, error } = await supabase
    .from("admins")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function listAdmins(): Promise<Admin[]> {
  const { data, error } = await supabase
    .from("admins")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data;
}

export async function createAdmin(params: {
  role: AdminRole;
  userId: string;
}): Promise<Admin> {
  const { data, error } = await supabase
    .from("admins")
    .insert({ user_id: params.userId, role: params.role })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateAdminRole(
  adminId: string,
  role: AdminRole,
): Promise<Admin> {
  const { data, error } = await supabase
    .from("admins")
    .update({ role })
    .eq("id", adminId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteAdmin(adminId: string): Promise<void> {
  const { error } = await supabase.from("admins").delete().eq("id", adminId);

  if (error) throw error;
}
