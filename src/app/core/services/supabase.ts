import { Injectable } from '@angular/core';
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/** Creates the only Supabase client of the app, shared by all other services. */
@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  readonly client = createClient(environment.supabaseUrl, environment.supabaseKey);
}
