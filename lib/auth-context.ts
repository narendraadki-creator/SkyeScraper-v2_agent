import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function getUserContext(userId: string) {
  try {
    // Get employee record for the authenticated user
    const { data: employee, error } = await supabase
      .from('employees')
      .select('
        id,
        user_id,
        organization_id,
        role,
        email,
        organization:organizations (
          id,
          name,
          type
        )
      ')
      .eq('user_id', userId)
      .single();

    if (error) throw error;

    return {
      employeeId: employee.id,
      organizationId: employee.organization_id,
      role: employee.role, // 'admin' | 'developer' | 'agent'
      email: employee.email,
      organization: employee.organization
    };
  } catch (error) {
    console.error('Error getting user context:', error);
    return null;
  }
}