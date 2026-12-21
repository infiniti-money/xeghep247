import type {SessionProvider} from "./account-session.mjs";
export type SupabaseSessionEnv={NEXT_PUBLIC_SUPABASE_URL?:string;NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?:string;NEXT_PUBLIC_SUPABASE_ANON_KEY?:string};
export type SupabaseSessionProvider=SessionProvider&{canRegister:false};
export function createSupabaseSessionProvider(env:SupabaseSessionEnv,fetcher?:typeof fetch):SupabaseSessionProvider|undefined;
