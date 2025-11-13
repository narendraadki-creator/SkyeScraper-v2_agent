export type ProjectStatus = 'draft' | 'published' | 'archived' | string;

export interface ProjectMarker {
	id: string;
	name: string;
	status: ProjectStatus;
	project_type?: string | null;
	organization_id: string;
	organization_name?: string | null;
	latitude: number;
	longitude: number;
	description?: string | null;
	amenities?: unknown;
	connectivity?: unknown;
	landmarks?: unknown;
	created_at: string;
}

export interface MapBounds {
	north: number;
	south: number;
	east: number;
	west: number;
}

export interface MapStats {
	total_projects: number;
	published_projects: number;
}

export interface DistrictPolygon {
	id: string;
	name: string;
	geojson: any;
}


