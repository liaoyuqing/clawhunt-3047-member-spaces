export interface SpaceType {
  code: string;
  name: string;
}

export interface Facility {
  code: string;
  name: string;
  icon: string;
}

export interface SpaceSummary {
  slug: string;
  name: string;
  type: string;
  type_name: string;
  cover_url: string;
  capacity_min: number;
  capacity_max: number;
  facilities: Facility[];
}

export interface FacilityGroup {
  group_name: string;
  items: Facility[];
}

export interface GalleryItem {
  url: string;
  alt: string;
}

export interface SpaceDetail extends SpaceSummary {
  intro_html: string;
  facilities_groups: FacilityGroup[];
  gallery: GalleryItem[];
}

export type CapacityFilter = '1-10' | '11-30' | '31-100' | '100+';

export interface Filters {
  types: string[];
  capacity?: CapacityFilter;
}

export interface SpacesResponse {
  items: SpaceSummary[];
  total: number;
}
