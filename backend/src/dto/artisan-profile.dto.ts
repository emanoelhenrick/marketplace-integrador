export interface UpdateArtisanProfileDto {
  avatarUrl?: string;
  bio?: string;
  culturalHistory?: string;
  quote?: string;
  craft?: string;
  craftYears?: string;
  location?: string;
  polo?: string;
  region?: string;
  techniques?: string[] | string;
  materials?: string[] | string;
  culturalSeal?: boolean | string;
}
