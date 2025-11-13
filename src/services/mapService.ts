import { supabase } from '../lib/supabase';
import type { MapBounds, MapStats, ProjectMarker, DistrictPolygon } from '../types/map';

export interface ViewportParams extends MapBounds {
	zoom?: number;
	status?: string | null;
	organizationId?: string | null;
	projectType?: string | null;
	cityId?: string | null;
	districtId?: string | null;
	limit?: number | null;
}

async function getCurrentEmployeeOrganizationId(): Promise<string | null> {
	const { data: auth } = await supabase.auth.getUser();
	if (!auth?.user) return null;
	const { data: employee } = await supabase
		.from('employees')
		.select('organization_id')
		.eq('user_id', auth.user.id)
		.single();
	return employee?.organization_id ?? null;
}

export async function fetchProjectsInViewport(params: ViewportParams): Promise<ProjectMarker[]> {
	const { north, south, east, west } = params;
	if (
		[north, south, east, west].some(
			(v) => typeof v !== 'number' || Number.isNaN(v as number),
		)
	) {
		throw new Error('Invalid bounds provided to fetchProjectsInViewport');
	}

	const organizationId =
		params.organizationId !== undefined
			? params.organizationId
			: await getCurrentEmployeeOrganizationId();

	const { data, error } = await supabase.rpc('get_map_projects', {
		p_north: north,
		p_south: south,
		p_east: east,
		p_west: west,
		p_zoom: params.zoom ?? 12,
		p_status: params.status ?? null,
		p_city: params.cityId ?? null,
		p_district: params.districtId ?? null,
		p_organization_id: organizationId ?? null,
		p_project_type: params.projectType ?? null,
	});

	if (error) {
		console.error('get_map_projects error:', error);
		throw error;
	}

	return (data as ProjectMarker[]) ?? [];
}

export async function fetchNearbyProjects(args: {
	latitude: number;
	longitude: number;
	radiusKm?: number;
	limit?: number;
	status?: string | null;
	organizationId?: string | null;
	projectType?: string | null;
}): Promise<Array<ProjectMarker & { distance_km: number }>> {
	const { latitude, longitude } = args;
	if (
		[latitude, longitude].some(
			(v) => typeof v !== 'number' || Number.isNaN(v as number),
		)
	) {
		throw new Error('Invalid coordinates provided to fetchNearbyProjects');
	}

	const organizationId =
		args.organizationId !== undefined
			? args.organizationId
			: await getCurrentEmployeeOrganizationId();

	const { data, error } = await supabase.rpc('get_nearby_projects', {
		p_latitude: latitude,
		p_longitude: longitude,
		p_radius_km: args.radiusKm ?? 5,
		p_limit: args.limit ?? 25,
		p_status: args.status ?? null,
		p_organization_id: organizationId ?? null,
		p_project_type: args.projectType ?? null,
	});

	if (error) {
		console.error('get_nearby_projects error:', error);
		throw error;
	}

	return (data as Array<ProjectMarker & { distance_km: number }>) ?? [];
}

export async function fetchMapStats(bounds: MapBounds & {
	status?: string | null;
	organizationId?: string | null;
	projectType?: string | null;
}): Promise<MapStats> {
	const organizationId =
		bounds.organizationId !== undefined
			? bounds.organizationId
			: await getCurrentEmployeeOrganizationId();

	const { data, error } = await supabase.rpc('get_map_stats', {
		p_north: bounds.north,
		p_south: bounds.south,
		p_east: bounds.east,
		p_west: bounds.west,
		p_status: bounds.status ?? null,
		p_organization_id: organizationId ?? null,
		p_project_type: bounds.projectType ?? null,
	});

	if (error) {
		console.error('get_map_stats error:', error);
		throw error;
	}

	const first = (data && (data as MapStats[])[0]) as MapStats | undefined;
	return (
		first ?? {
			total_projects: 0,
			published_projects: 0,
		}
	);
}

export const mapService = {
	fetchProjectsInViewport,
	fetchNearbyProjects,
	fetchMapStats,
	async fetchDistrictPolygons(bounds: MapBounds & { zoom: number }): Promise<DistrictPolygon[]> {
		try {
			const { data, error } = await supabase.rpc('map_get_districts_in_bbox', {
				min_lng: bounds.west,
				min_lat: bounds.south,
				max_lng: bounds.east,
				max_lat: bounds.north,
				zoom: bounds.zoom,
			});
			if (error) {
				// If RPC not present, just return empty; polygons are optional
				console.warn('map_get_districts_in_bbox not available:', error.message);
				return [];
			}
			return (data as DistrictPolygon[]) ?? [];
		} catch (e) {
			console.warn('District polygon fetch failed:', e);
			return [];
		}
	},
};


