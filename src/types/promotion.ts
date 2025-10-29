export type PromotionStatus = 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';

export interface Promotion {
  id: string;
  organization_id: string;
  project_id?: string | null;
  title: string;
  description?: string | null;
  promotion_type?: string | null;
  discount_percentage?: number | null;
  discount_amount?: number | null;
  start_date: string; // ISO date
  end_date: string;   // ISO date
  status: PromotionStatus;
  terms_conditions?: string | null;
  target_audience?: any; // JSONB
  banner_image?: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;

  // joined fields (optional)
  project?: { id: string; name: string } | null;
  developer?: { id: string; name: string } | null;
}

export interface PromotionFilters {
  project_id?: string;
  status?: 'active' | 'expired' | 'upcoming';
}

export interface PromotionListResponse {
  promotions: Promotion[];
}


