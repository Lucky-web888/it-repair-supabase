import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://nghybcltvckcyewhsvyy.supabase.co';
const supabaseAnonKey = 'sb_publishable_LVV8kAaUgEywTXsozAz2mQ_QV01I963';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);