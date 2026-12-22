import { createClient } from "@supabase/supabase-js";

export type StoreOrderStatus = "New" | "Packed" | "Dispatched" | "Delivered" | "Cancelled";

export interface StoreOrderItem {
  sku: string;
  name: string;
  qty: number;
  priceKsh: number;
  edition?: string;
}

export interface StoreOrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  email: string | null;
  delivery_zone: string;
  address: string | null;
  items: StoreOrderItem[];
  subtotal_ksh: number;
  delivery_fee_ksh: number;
  total_ksh: number;
  payment_method: string;
  status: StoreOrderStatus;
  created_at: string;
}

export interface StoreProductRecord {
  id: string;
  sku: string;
  name: string;
  category: string;
  price_ksh: number;
  stock_qty: number;
  active: boolean;
  created_at: string;
}

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://kqktluyctqjbykssnegz.supabase.co";
// Public anon key (safe to expose; RLS enabled). Used only as a fallback when env vars are absent.
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtxa3RsdXljdHFqYnlrc3NuZWd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3ODgyOTMsImV4cCI6MjExMzM2NDI5M30.cZOHkiRajcne_wFOiU2Cply3BFVMvtu31xm3vEg7Lak";

export function getSupabaseServerClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
