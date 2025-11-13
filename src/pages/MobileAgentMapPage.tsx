import React from 'react';
import { useJsApiLoader, GoogleMap, Marker, MarkerClustererF } from '@react-google-maps/api';
import { mapService } from '../services/mapService'; // note: path relative to src/pages
import type { ProjectMarker } from '../types/map';
import { useNavigate } from 'react-router-dom';

// Use a stable libraries array to avoid reload warnings
const GOOGLE_LIBRARIES: ('places')[] = ['places'];
const ENABLE_POLYGONS = (import.meta.env.VITE_ENABLE_DISTRICTS as string) === 'true';

const containerStyle: React.CSSProperties = {
	width: '100%',
	height: '100vh',
	position: 'fixed',
	top: 0,
	left: 0,
	right: 0,
	bottom: 0,
	background: '#f8fafc',
};

const defaultCenter = { lat: 12.9716, lng: 77.5946 }; // Bengaluru as a sensible default

function getBoundsFromMap(map: google.maps.Map | null) {
	if (!map) return null;
	const bounds = map.getBounds();
	if (!bounds) return null;
	const ne = bounds.getNorthEast();
	const sw = bounds.getSouthWest();
	return {
		north: ne.lat(),
		east: ne.lng(),
		south: sw.lat(),
		west: sw.lng(),
	};
}

const fetchDebounceMs = 250;

const MobileAgentMapPage: React.FC = () => {
	const navigate = useNavigate();
	const [mapRef, setMapRef] = React.useState<google.maps.Map | null>(null);
	const [markers, setMarkers] = React.useState<ProjectMarker[]>([]);
	const [selected, setSelected] = React.useState<ProjectMarker | null>(null);
	const [loading, setLoading] = React.useState(false);
	const [statusFilter, setStatusFilter] = React.useState<string | null>('published');
	const [projectType, setProjectType] = React.useState<string | null>(null);
	const fetchTimer = React.useRef<number | null>(null);
	const polygonsAddedRef = React.useRef<google.maps.Data.Feature[] | null>(null);

	const { isLoaded } = useJsApiLoader({
		id: 'google-map-script',
		googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string,
		libraries: GOOGLE_LIBRARIES,
	});

	const fetchByViewport = React.useCallback(async () => {
		if (!mapRef) return;
		const b = getBoundsFromMap(mapRef);
		if (!b) return;
		setLoading(true);
		try {
			const data = await mapService.fetchProjectsInViewport({
				...b,
				zoom: Math.round(mapRef.getZoom() || 12),
				status: statusFilter,
				projectType: projectType,
			});
			setMarkers(data);

			// District polygons (optional; renders if RPC exists and enabled)
			if (ENABLE_POLYGONS) {
				const zoom = Math.round(mapRef.getZoom() || 12);
				const polys = await mapService.fetchDistrictPolygons({ ...b, zoom });
				if (mapRef) {
					// Clear existing features
					if (polygonsAddedRef.current && polygonsAddedRef.current.length > 0) {
						polygonsAddedRef.current.forEach((f) => {
							try {
								mapRef.data.remove(f);
							} catch {
								// ignore
							}
						});
						polygonsAddedRef.current = null;
					} else {
						// ensure layer style
						mapRef.data.setStyle({
							fillColor: '#16a34a',
							fillOpacity: 0.08,
							strokeColor: '#16a34a',
							strokeOpacity: 0.6,
							strokeWeight: 1,
						});
					}
					if (polys && polys.length > 0) {
						const fc = {
							type: 'FeatureCollection',
							features: polys.map((p) => ({
								type: 'Feature',
								geometry: typeof p.geojson === 'string' ? JSON.parse(p.geojson) : p.geojson,
								properties: { id: p.id, name: p.name },
							})),
						} as any;
						const added = mapRef.data.addGeoJson(fc);
						polygonsAddedRef.current = added;
					}
				}
			}
		} catch (err) {
			console.error('Map fetch error:', err);
		} finally {
			setLoading(false);
		}
	}, [mapRef, statusFilter, projectType]);

	const handleIdle = React.useCallback(() => {
		if (fetchTimer.current) {
			window.clearTimeout(fetchTimer.current);
		}
		fetchTimer.current = window.setTimeout(() => {
			fetchByViewport();
		}, fetchDebounceMs);
	}, [fetchByViewport]);

	const handleMarkerClick = (m: ProjectMarker) => {
		setSelected(m);
	};

	const handleViewDetails = () => {
		if (selected) {
			navigate(`/mobile/agent/project/${selected.id}`);
		}
	};

	React.useEffect(() => {
		if (isLoaded && mapRef) {
			fetchByViewport();
		}
	}, [isLoaded, mapRef, fetchByViewport]);

	return (
		<div style={{ width: '100%', height: '100%' }}>
			{/* Filter chips */}
			<div
				style={{
					position: 'fixed',
					top: 8,
					left: 0,
					right: 0,
					display: 'flex',
					gap: 8,
					padding: '0 12px',
					overflowX: 'auto',
					zIndex: 1002,
				}}
			>
				{/* Status chips */}
				{['All', 'published', 'draft'].map((s) => {
					const val = s === 'All' ? null : s;
					const active = (statusFilter ?? 'All') === s || (s === 'All' && statusFilter === null);
					return (
						<button
							key={s}
							onClick={() => setStatusFilter(val)}
							style={{
								whiteSpace: 'nowrap',
								borderRadius: 999,
								padding: '6px 10px',
								border: '1px solid ' + (active ? '#016A5D' : '#cbd5e1'),
								background: active ? '#016A5D' : '#fff',
								color: active ? '#fff' : '#0f172a',
								fontSize: 12,
								fontWeight: 600,
							}}
						>
							{typeof s === 'string' ? s : 'All'}
						</button>
					);
				})}

				{/* Project type chips (example set; adjust to your real values) */}
				{['Residential', 'Commercial', 'Mixed-Use'].map((t) => {
					const active = projectType === t;
					return (
						<button
							key={t}
							onClick={() => setProjectType(active ? null : t)}
							style={{
								whiteSpace: 'nowrap',
								borderRadius: 999,
								padding: '6px 10px',
								border: '1px solid ' + (active ? '#0ea5e9' : '#cbd5e1'),
								background: active ? '#0ea5e9' : '#fff',
								color: active ? '#fff' : '#0f172a',
								fontSize: 12,
								fontWeight: 600,
							}}
						>
							{t}
						</button>
					);
				})}
			</div>

			{isLoaded ? (
				<GoogleMap
					mapContainerStyle={containerStyle}
					center={defaultCenter}
					zoom={12}
					onLoad={(map) => setMapRef(map)}
					onIdle={handleIdle}
					options={{
						clickableIcons: false,
						disableDefaultUI: true,
						zoomControl: true,
						streetViewControl: false,
						mapTypeControl: false,
					}}
				>
					<MarkerClustererF>
						{(clusterer) =>
							markers.map((m) => (
								<Marker
									key={m.id}
									position={{ lat: m.latitude, lng: m.longitude }}
									clusterer={clusterer}
									onClick={() => handleMarkerClick(m)}
									title={m.name}
								/>
							))
						}
					</MarkerClustererF>
				</GoogleMap>
			) : (
				<div className="p-4">Loading map...</div>
			)}

			{/* Bottom sheet */}
			{selected ? (
				<div
					style={{
						position: 'fixed',
						left: 0,
						right: 0,
						bottom: 0,
						background: '#fff',
						boxShadow: '0 -6px 24px rgba(0,0,0,0.12)',
						borderTopLeftRadius: 16,
						borderTopRightRadius: 16,
						padding: 16,
						zIndex: 1001,
					}}
				>
					<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
						<div>
							<div style={{ fontWeight: 700 }}>{selected.name}</div>
							<div style={{ fontSize: 12, color: '#64748b' }}>
								{selected.organization_name || 'Developer'}
							</div>
						</div>
						<button
							onClick={() => setSelected(null)}
							style={{
								background: 'transparent',
								border: 'none',
								fontSize: 18,
								cursor: 'pointer',
							}}
							aria-label="Close"
						>
							×
						</button>
					</div>

					<div style={{ marginTop: 8, display: 'flex', gap: 12 }}>
						<button
							onClick={handleViewDetails}
							style={{
								flex: 1,
								background: '#016A5D',
								color: '#fff',
								border: 'none',
								borderRadius: 8,
								padding: '10px 12px',
								fontWeight: 600,
							}}
						>
							View Details
						</button>
						<button
							onClick={() => {
								if (navigator.share) {
									navigator
										.share({
											title: selected.name,
											text: selected.description || 'Check out this project',
											url: window.location.origin + `/mobile/agent/project/${selected.id}`,
										})
										.catch(() => {});
								} else {
									navigator.clipboard.writeText(
										window.location.origin + `/mobile/agent/project/${selected.id}`,
									);
									alert('Link copied');
								}
							}}
							style={{
								flex: 1,
								background: '#0ea5e9',
								color: '#fff',
								border: 'none',
								borderRadius: 8,
								padding: '10px 12px',
								fontWeight: 600,
							}}
						>
							Share
						</button>
					</div>
					{loading ? <div style={{ marginTop: 8, fontSize: 12 }}>Updating map…</div> : null}
				</div>
			) : null}
		</div>
	);
};

export default MobileAgentMapPage;


