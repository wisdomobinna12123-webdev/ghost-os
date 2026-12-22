import { supabase } from "../supabaseClient.js";
import { queueOperation, readQueue, removeQueued } from "./offline.js";

export function requireClient() {
  if (!supabase) throw new Error("Supabase is not configured. Add your project URL and anon key to .env, then restart Vite.");
  return supabase;
}

export async function listRows(table, options = {}) {
  const client = requireClient();
  let query = client.from(table).select(options.select || "*");
  if (options.order) query = query.order(options.order, { ascending: options.ascending ?? false });
  if (options.limit) query = query.limit(options.limit);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function saveRow(table, values, id) {
  const client = requireClient();
  const payload = { ...values };
  if (!navigator.onLine) {
    const queued = { ...payload, id: id || crypto.randomUUID() };
    await queueOperation({ kind: id ? "update" : "insert", table, payload: queued });
    return { ...queued, _queued: true };
  }
  const request = id
    ? client.from(table).update(payload).eq("id", id).select().single()
    : client.from(table).insert(payload).select().single();
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

export async function deleteRow(table, id) {
  const client = requireClient();
  if (!navigator.onLine) {
    await queueOperation({ kind: "delete", table, payload: { id } });
    return { _queued: true };
  }
  const { error } = await client.from(table).delete().eq("id", id);
  if (error) throw error;
  return true;
}

export async function syncOfflineQueue() {
  if (!navigator.onLine || !supabase) return { synced: 0, failed: 0 };
  const queue = await readQueue();
  let synced = 0, failed = 0;
  for (const item of queue) {
    try {
      if (item.kind === "delete") {
        const { error } = await supabase.from(item.table).delete().eq("id", item.payload.id);
        if (error) throw error;
      } else if (item.kind === "update") {
        const { id, ...payload } = item.payload;
        const { error } = await supabase.from(item.table).upsert({ id, ...payload });
        if (error) throw error;
      } else {
        const { error } = await supabase.from(item.table).insert(item.payload);
        if (error) throw error;
      }
      await removeQueued(item.id);
      synced++;
    } catch (error) {
      failed++;
      console.error("Offline sync:", error.message);
    }
  }
  return { synced, failed };
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => syncOfflineQueue());
}
