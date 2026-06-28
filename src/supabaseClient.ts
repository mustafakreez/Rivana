import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { PajamaModel, Customer, Invoice, Expense } from "./types";

// Default credentials provided by the user
export const DEFAULT_SUPABASE_URL = "https://phjddltbphetjadztigc.supabase.co";
export const DEFAULT_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBoamRkbHRicGhldGphZHp0aWdjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2NTY3MTksImV4cCI6MjA5ODIzMjcxOX0.A5zxsJxtl1fZjLpAMJ8p5x-2X0xeXfhs9eslbFA_PF4";

// Initialize Supabase Client lazily to avoid throwing errors during startup
let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (supabaseInstance) return supabaseInstance;

  const url = localStorage.getItem("REBILA_SUPABASE_URL") || DEFAULT_SUPABASE_URL;
  const key = localStorage.getItem("REBILA_SUPABASE_KEY") || DEFAULT_SUPABASE_KEY;

  if (!url || !key) return null;

  try {
    supabaseInstance = createClient(url, key, {
      auth: {
        persistSession: false
      }
    });
    return supabaseInstance;
  } catch (error) {
    console.error("Failed to initialize Supabase client:", error);
    return null;
  }
}

// Reset instance to force re-creation (e.g. if credentials change)
export function resetSupabaseClient() {
  supabaseInstance = null;
}

export interface AppStateData {
  inventory: PajamaModel[];
  customers: Customer[];
  invoices: Invoice[];
  expenses: Expense[];
}

/**
 * Checks if the connection is active and if the tables exist
 */
export async function testConnection(): Promise<{ success: boolean; hasStateTable: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, hasStateTable: false, error: "لم يتم تهيئة عميل سوبابيس بشكل صحيح" };
  }

  try {
    // Try to query the state table
    const { error } = await client.from("rivana_state").select("id").limit(1);
    
    if (error) {
      if (error.code === "42P01") {
        // Table does not exist
        return { success: true, hasStateTable: false };
      }
      return { success: false, hasStateTable: false, error: error.message };
    }
    
    return { success: true, hasStateTable: true };
  } catch (err: any) {
    return { success: false, hasStateTable: false, error: err.message || "حدث خطأ أثناء اختبار الاتصال" };
  }
}

/**
 * Saves the active state to `rivana_state` table (single row with ID 'active')
 */
export async function saveActiveStateToCloud(data: AppStateData): Promise<{ success: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false, error: "العميل غير متصل" };

  try {
    const { error } = await client.from("rivana_state").upsert({
      id: "active",
      updated_at: new Date().toISOString(),
      inventory: data.inventory,
      customers: data.customers,
      invoices: data.invoices,
      expenses: data.expenses
    });

    if (error) {
      throw error;
    }
    return { success: true };
  } catch (err: any) {
    console.error("Error saving live state to Supabase:", err);
    return { success: false, error: err.message || "فشل حفظ الحالة النشطة سحابياً" };
  }
}

/**
 * Fetches the active state from `rivana_state` table
 */
export async function fetchActiveStateFromCloud(): Promise<{ success: boolean; data?: AppStateData; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false, error: "العميل غير متصل" };

  try {
    const { data, error } = await client
      .from("rivana_state")
      .select("inventory, customers, invoices, expenses")
      .eq("id", "active")
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        // No row found, but table exists
        return { success: true };
      }
      throw error;
    }

    return {
      success: true,
      data: {
        inventory: data.inventory || [],
        customers: data.customers || [],
        invoices: data.invoices || [],
        expenses: data.expenses || []
      }
    };
  } catch (err: any) {
    console.error("Error fetching live state from Supabase:", err);
    return { success: false, error: err.message || "فشل جلب الحالة السحابية" };
  }
}

/**
 * Creates a historical backup in `rivana_backups` table
 */
export async function createCloudBackup(data: AppStateData, notes: string): Promise<{ success: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false, error: "العميل غير متصل" };

  try {
    const { error } = await client.from("rivana_backups").insert({
      inventory: data.inventory,
      customers: data.customers,
      invoices: data.invoices,
      expenses: data.expenses,
      notes: notes || `نسخة احتياطية يدوية - ${new Date().toLocaleDateString("ar-SY")}`
    });

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("Error creating cloud backup:", err);
    return { success: false, error: err.message || "فشل رفع النسخة الاحتياطية" };
  }
}

export interface CloudBackupItem {
  id: string;
  created_at: string;
  notes: string;
  inventory: PajamaModel[];
  customers: Customer[];
  invoices: Invoice[];
  expenses: Expense[];
}

/**
 * Fetches list of all historical backups from `rivana_backups`
 */
export async function fetchCloudBackupsList(): Promise<{ success: boolean; list?: CloudBackupItem[]; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false, error: "العميل غير متصل" };

  try {
    const { data, error } = await client
      .from("rivana_backups")
      .select("id, created_at, notes, inventory, customers, invoices, expenses")
      .order("created_at", { ascending: false });

    if (error) {
      if (error.code === "42P01") {
        return { success: true, list: [] }; // Table doesn't exist yet, return empty list gracefully
      }
      throw error;
    }

    return { success: true, list: data as CloudBackupItem[] };
  } catch (err: any) {
    console.error("Error fetching cloud backups:", err);
    return { success: false, error: err.message || "فشل تحميل النسخ الاحتياطية" };
  }
}

/**
 * Deletes a historical cloud backup by ID
 */
export async function deleteCloudBackup(id: string): Promise<{ success: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { success: false, error: "العميل غير متصل" };

  try {
    const { error } = await client.from("rivana_backups").delete().eq("id", id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting cloud backup:", err);
    return { success: false, error: err.message || "فشل حذف النسخة السحابية" };
  }
}
