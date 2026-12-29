import { TipTypeEnum } from '../enums';

export interface TipListDto {
  id: string;
  title: string;
  resume: string;
  type: TipTypeEnum;
  publicationDate: string;
  active: boolean;
  showOnLandingPage: boolean;
  sendViaEmail: boolean;
  averageRating: number;
  ratingsCount: number;
}

export interface TipRatingDto {
  id: string;
  tipId: string;
  anonymousUserId: string;
  rating: number;
  message?: string;
  gradingDate: string;
  updatedAt: string;
}

export interface TipDetailDto extends TipListDto {
  message: string;
  ratings: TipRatingDto[];
}

export type TipTypeFilter = TipTypeEnum | 'All';

export type TipActiveFilter = 'All' | 'Active' | 'Inactive';

export type TipLandingFilter = 'All' | 'true' | 'false';

export interface TipListQuery {
  type?: TipTypeEnum;
  active?: boolean;
  showOnLandingPage?: boolean;
  search?: string;
  skip: number;
  take: number;
}

export interface SaveTipRequest {
  title: string;
  resume: string;
  type: TipTypeEnum;
  message: string;
  publicationDate: string;
  showOnLandingPage: boolean;
  sendViaEmail: boolean;
}
