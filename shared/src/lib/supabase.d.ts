import { SupabaseClient } from '@supabase/supabase-js';
declare global {
    interface ImportMeta {
        readonly env: {
            readonly VITE_SUPABASE_URL: string;
            readonly VITE_SUPABASE_ANON_KEY: string;
        };
    }
}
export declare const isSupabaseConfigured: boolean;
export declare const supabase: SupabaseClient | null;
//# sourceMappingURL=supabase.d.ts.map