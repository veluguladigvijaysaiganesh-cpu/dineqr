import { createClient } from '@supabase/supabase-js';
// Environment variables
const getEnvVar = (key) => {
    if (typeof process !== 'undefined' && process?.env && process.env[key]) {
        return process.env[key];
    }
    if (typeof import.meta !== 'undefined' && import.meta.env?.[key]) {
        return import.meta.env[key];
    }
    return '';
};
const supabaseUrl = getEnvVar('VITE_SUPABASE_URL');
const supabaseAnonKey = getEnvVar('VITE_SUPABASE_ANON_KEY');
export const isSupabaseConfigured = Boolean(supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('placeholder') &&
    !supabaseAnonKey.includes('placeholder'));
export const supabase = isSupabaseConfigured
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: true,
            autoRefreshToken: true
        },
        realtime: {
            params: {
                eventsPerSecond: 10
            }
        }
    })
    : null;
//# sourceMappingURL=supabase.js.map