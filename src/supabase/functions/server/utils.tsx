import { createClient } from 'jsr:@supabase/supabase-js@2';

// Constants
export const MOCK_USER_ID = 'mock-user-id';

// Initialize Supabase client
export const supabase = (() => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  
  if (!supabaseUrl || !serviceRoleKey) {
    console.log('Warning: Supabase credentials not configured');
    return null;
  }
  
  return createClient(supabaseUrl, serviceRoleKey);
})();

// Utility function to verify user authorization (currently unused but kept for future)
export async function verifyUser(authHeader: string | undefined) {
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }
  
  // If no Supabase client available, return mock user for development
  if (!supabase) {
    return { id: MOCK_USER_ID, email: 'demo@example.com' };
  }
  
  const accessToken = authHeader.split(' ')[1];
  try {
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return null;
    }
    return user;
  } catch (error) {
    console.log('Error verifying user:', error);
    return null;
  }
}