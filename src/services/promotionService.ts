import { supabase } from '../lib/supabase';
import type { Promotion, PromotionFilters, PromotionListResponse } from '../types/promotion';

export const promotionService = {
  async listAgentPromotions(filters?: PromotionFilters): Promise<PromotionListResponse> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get agent's organization id (viewer org)
    const { data: employee, error: empError } = await supabase
      .from('employees')
      .select('organization_id')
      .eq('user_id', user.id)
      .single();

    if (empError || !employee) throw new Error('Employee not found');

    // Promotions visible to all agents: status active and within date range
    let query = supabase
      .from('promotions')
      .select(`
        *,
        project:projects(id, name)
      `);

    // Date window and status active
    const today = new Date().toISOString().slice(0, 10);
    query = query.eq('status', 'active').lte('start_date', today).gte('end_date', today);

    if (filters?.project_id) {
      // include project-specific and global (project_id is null)
      query = query.or(`project_id.eq.${filters.project_id},project_id.is.null`);
    }

    // Order by most recent
    query = query.order('start_date', { ascending: false });

    const { data, error } = await query;
    if (error) throw error;

    return { promotions: data as Promotion[] };
  },

  async getPromotion(promotionId: string): Promise<Promotion> {
    const { data, error } = await supabase
      .from('promotions')
      .select(`
        *,
        project:projects(id, name)
      `)
      .eq('id', promotionId)
      .single();
    if (error) throw error;
    return data as Promotion;
  },

  async getProjectOptIn(projectId: string): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { data: employee, error: empError } = await supabase
      .from('employees')
      .select('id')
      .eq('user_id', user.id)
      .single();
    if (empError || !employee) throw new Error('Employee not found');

    const { data, error } = await supabase
      .from('agent_promotion_preferences')
      .select('promotion_opt_in')
      .eq('employee_id', employee.id)
      .eq('project_id', projectId)
      .maybeSingle();
    if (error) throw error;
    return data ? !!data.promotion_opt_in : false;
  },

  async setProjectOptIn(projectId: string, interested: boolean): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { data: employee, error: empError } = await supabase
      .from('employees')
      .select('id')
      .eq('user_id', user.id)
      .single();
    if (empError || !employee) throw new Error('Employee not found');

    const { error } = await supabase
      .from('agent_promotion_preferences')
      .upsert({
        employee_id: employee.id,
        project_id: projectId,
        promotion_opt_in: interested,
        updated_at: new Date().toISOString()
      }, { onConflict: 'employee_id,project_id' });
    if (error) throw error;
  }
};


