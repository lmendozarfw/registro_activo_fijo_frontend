export type TipAudience = 'landing' | 'landing_and_email';

export interface TipAdminDto {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  categoryLabel: string;
  slug: string;
  content: string;
  publishAt: string;
  expiresAt: string | null;
  audience: TipAudience;
  sendEmail: boolean;
  active: boolean;
  createdAt: string;
}

export interface TipAdminListQuery {
  search?: string;
  skip: number;
  take: number;
}

export interface SaveTipRequest {
  title: string;
  excerpt: string;
  category: string;
  categoryLabel: string;
  content: string;
  publishAt: string;
  expiresAt: string | null;
  audience: TipAudience;
  sendEmail: boolean;
  active: boolean;
}
