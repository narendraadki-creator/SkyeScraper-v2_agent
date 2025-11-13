const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

// Initialize Supabase
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // Use service role for script
);

const GOOGLE_GEOCODING_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

async function geocodeAddress(address) {
  try {
    const response = await axios.get(
      'https://maps.googleapis.com/maps/api/geocode/json',
      {
        params: {
          address: address,
          key: GOOGLE_GEOCODING_API_KEY
        }
      }
    );

    if (response.data.status === 'OK' && response.data.results.length > 0) {
      const location = response.data.results[0].geometry.location;
      const addressComponents = response.data.results[0].address_components;

      // Extract city, district, area
      let city = '';
      let district = '';
      let area = '';
      let country = 'UAE';
      
      addressComponents.forEach(component => {
        if (component.types.includes('locality')) {
          city = component.long_name;
        }
        if (component.types.includes('sublocality') || 
            component.types.includes('sublocality_level_1')) {
          district = component.long_name;
        }
        if (component.types.includes('neighborhood')) {
          area = component.long_name;
        }
        if (component.types.includes('country')) {
          country = component.short_name;
        }
      });

      return {
        latitude: location.lat,
        longitude: location.lng,
        city: city,
        district: district,
        area: area,
        country: country,
        formatted_address: response.data.results[0].formatted_address
      };
    }

    return null;
  } catch (error) {
    console.error('Geocoding error:', error.message);
    return null;
  }
}

async function geocodeAllProjects() {
  console.log('🗺️  Starting geocoding process for SKYSCRAPER projects...\n');

  // Get all projects without coordinates
  const { data: projects, error } = await supabase
    .from('projects')
    .select('id, name, location, location_city, organization_id')
    .is('latitude', null);

  if (error) {
    console.error('Error fetching projects:', error);
    return;
  }

  console.log('Found ${projects.length} projects to geocode\n');

  for (const project of projects) {
    console.log('\n📍 Processing: ${project.name}');

    // Build full address from existing location field
    const fullAddress = project.location 
      ? '${project.location}, ${project.location_city || 'Dubai'}, UAE'
      : '${project.name}, Dubai, UAE';

    console.log('   Address: ${fullAddress}');

    const geocoded = await geocodeAddress(fullAddress);

    if (geocoded) {
      // Update project with coordinates
      const { error: updateError } = await supabase
        .from('projects')
        .update({
          latitude: geocoded.latitude,
          longitude: geocoded.longitude,
          location_city: geocoded.city || project.location_city || 'Dubai',
          location_district: geocoded.district,
          location_area: geocoded.area,
          location_country: geocoded.country
        })
        .eq('id', project.id);

      if (updateError) {
        console.error('   ❌ Failed to update: ${updateError.message}');
      } else {
        console.log('   ✅ Updated with coordinates: ${geocoded.latitude}, ${geocoded.longitude}');
        console.log('   📍 Location: ${geocoded.city}, ${geocoded.district}');
      }
    } else {
      console.log('   ⚠️  Could not geocode this address');
    }

    // Wait 200ms between requests (Google rate limit: 50 req/sec)
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  console.log('\n✨ Geocoding complete!');
  console.log('\nVerifying results...');

  // Verify how many now have coordinates
  const { data: withCoords } = await supabase
    .from('projects')
    .select('id')
    .not('latitude', 'is', null);

  console.log('\n✅ ${withCoords.length} projects now have coordinates');
}