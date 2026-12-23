import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ResultRow {
  id: string;
  result_date: string;
  bazi_number: number;
  patti: string;
  single: string;
  declared: boolean;
  created_at: string;
  updated_at: string;
}

export interface TipRow {
  id: string;
  result_date: string;
  bazi_number: number;
  numbers: string;
  hit: number;
  created_at: string;
  updated_at: string;
}

export interface VoteRow {
  id: string;
  result_date: string;
  number: number;
  created_at: string;
}

export interface SettingsMap {
  site_name: string;
  ticker_text: string;
  whatsapp_number: string;
  upi_id: string;
  upi_instructions: string;
  [key: string]: string;
}

export const BAZI_TIMES = ['10:30', '12:00', '1:30', '3:00', '4:30', '6:00', '7:30', '9:00'];

export function todayISO(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function formatDateLong(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
