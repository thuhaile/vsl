import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const STATE_ID = 'vlss';

export async function fetchLeagueState() {
  const { data, error } = await supabase
    .from('league_state')
    .select('state')
    .eq('id', STATE_ID)
    .maybeSingle();
  if (error) throw error;
  return data?.state ?? null;
}

export async function saveLeagueState(state) {
  const { error } = await supabase
    .from('league_state')
    .upsert({ id: STATE_ID, state, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function checkLeagueAdmin() {
  const { data, error } = await supabase.rpc('is_vlss_league_admin');
  if (error) throw error;
  return data === true;
}

async function uploadLeagueImage(file, bucket) {
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const objectPath = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(objectPath, file, { cacheControl: '3600', upsert: false, contentType: file.type });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return data.publicUrl;
}

export const uploadPlayerPortrait = (file) => uploadLeagueImage(file, 'player-portraits');
export const uploadTeamLogo = (file) => uploadLeagueImage(file, 'team-logos');

export function subscribeToLeagueState(onState) {
  return supabase
    .channel('vlss-league-state')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'league_state',
      filter: `id=eq.${STATE_ID}`,
    }, (payload) => {
      if (payload.new?.state) onState(payload.new.state);
    })
    .subscribe();
}
