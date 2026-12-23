import { useEffect, useState } from 'react';
import { supabase, type SettingsMap } from '@/lib/supabase';

const DEFAULTS: SettingsMap = {
  site_name: 'ROYAL CLUB MEMBERS',
  ticker_text: '',
  whatsapp_number: '',
  upi_id: '',
  upi_instructions: '',
};

export function useSettings(): SettingsMap {
  const [settings, setSettings] = useState<SettingsMap>(DEFAULTS);

  useEffect(() => {
    supabase
      .from('settings')
      .select('key, value')
      .then(({ data }) => {
        if (data) {
          const map: SettingsMap = { ...DEFAULTS };
          for (const row of data) map[row.key] = row.value;
          setSettings(map);
        }
      });
  }, []);

  return settings;
}
