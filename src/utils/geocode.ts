export interface ReverseGeocodeDetails {
  name: string;
  displayName: string;
  district?: string;
  subdistrict?: string;
  state?: string;
  address?: Record<string, any>;
}

export async function reverseGeocodeDetails(
  lat: number,
  lng: number,
  limit: number = 1,
  addressdetails: boolean = true,
): Promise<ReverseGeocodeDetails | null> {
  try {
    const apiBase = import.meta.env.VITE_REACT_API_URL || '';
    const baseUrl = apiBase.replace(/\/+$/, '');
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      limit: String(limit),
      addressdetails: String(addressdetails),
    });

    // Try /place/reverse first, fallback to /reverse
    let response = await fetch(`${baseUrl}/place/reverse?${params.toString()}`, {
      headers: {
        'Accept-Language': 'en',
      },
    });

    if (!response.ok && response.status === 404) {
      response = await fetch(`${baseUrl}/reverse?${params.toString()}`, {
        headers: {
          'Accept-Language': 'en',
        },
      });
    }

    if (response.ok) {
      const data = await response.json();

      let item = data;
      if (Array.isArray(data)) {
        item = data[0];
      } else if (data && Array.isArray(data.results)) {
        item = data.results[0];
      } else if (data && Array.isArray(data.data)) {
        item = data.data[0];
      } else if (data && data.data && typeof data.data === 'object') {
        item = data.data;
      }

      if (item && !item.error) {
        const address = item.address || {};

        const district =
          address.district ||
          address.state_district ||
          address.county ||
          item.county ||
          undefined;

        const subdistrict =
          address.subdistrict ||
          address.tehsil ||
          address.taluk ||
          address.mandal ||
          undefined;

        // Specific local place name (preferring local features over district)
        const localName =
          item.name ||
          address.amenity ||
          address.building ||
          address.shop ||
          address.tourism ||
          address.road ||
          address.neighbourhood ||
          address.suburb ||
          address.quarter ||
          address.hamlet ||
          address.village ||
          address.town ||
          address.city ||
          address.municipality ||
          subdistrict ||
          (item.display_name ? item.display_name.split(',')[0].trim() : '') ||
          district ||
          '';

        let displayName = item.display_name || '';

        // If displayName is available but doesn't start with the localName, prepend localName
        if (
          localName &&
          displayName &&
          !displayName.toLowerCase().startsWith(localName.toLowerCase())
        ) {
          displayName = `${localName}, ${displayName}`;
        } else if (!displayName) {
          const parts = [localName, district, address.state, 'India'].filter(
            Boolean,
          );
          displayName = Array.from(new Set(parts)).join(', ');
        }

        return {
          name: localName,
          displayName,
          district,
          subdistrict,
          state: address.state || item.state,
          address,
        };
      } else {
        console.warn(
          'Reverse geocoding error:',
          item?.error || 'Empty response',
        );
      }
    } else {
      console.warn('Reverse geocoding status not OK:', response.status);
    }
  } catch (error) {
    console.error('Reverse geocoding failed', error);
  }

  return null;
}

export async function reverseGeocode(
  lat: number,
  lng: number,
  limit: number = 1,
  addressdetails: boolean = true,
): Promise<string | null> {
  const details = await reverseGeocodeDetails(lat, lng, limit, addressdetails);
  return details ? details.displayName || details.name : null;
}

export function cleanRegionName(name: string): string {
  if (!name) return '';

  // Matches patterns like "5P38+RV ", "282X+Q4 ", etc.
  const plusCodePattern = /^[A-Z0-9]{4,}\+[A-Z0-9]{2,}\s*/;

  // Remove only the plus code prefix
  let cleaned = name.replace(plusCodePattern, '').trim();

  // Remove leading commas and spaces: ", " or "," or " ,"
  cleaned = cleaned.replace(/^,\s*/, '');

  return cleaned;
}
