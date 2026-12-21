import { useMemo } from 'react';
import { GeoJSON2SVG } from 'geojson2svg';

type MiniMapProps = {
    feature?: GeoJSON.Feature | GeoJSON.FeatureCollection | null;
};

function getBoundsWithPadding(featureData: any) {
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;

    const geom = featureData.geometry || featureData;

    const updateBounds = (lng: number, lat: number) => {
        if (lng < minLng) minLng = lng;
        if (lat < minLat) minLat = lat;
        if (lng > maxLng) maxLng = lng;
        if (lat > maxLat) maxLat = lat;
    };

    if (geom.type === 'Polygon') {
        geom.coordinates[0].forEach(([lng, lat]: number[]) => updateBounds(lng, lat));
    } else if (geom.type === 'MultiPolygon') {
        geom.coordinates.forEach((poly: any) =>
            poly[0].forEach(([lng, lat]: number[]) => updateBounds(lng, lat))
        );
    } else if (geom.type === 'Point') {
        updateBounds(geom.coordinates[0], geom.coordinates[1]);
    }

    // Handle empty or invalid bounds
    if (minLng === Infinity) {
        return { left: -180, bottom: -90, right: 180, top: 90 };
    }

    const width = maxLng - minLng;
    const height = maxLat - minLat;

    const padX = width === 0 ? 0.01 : width * 0.1;
    const padY = height === 0 ? 0.01 : height * 0.1;

    return {
        left: minLng - padX,
        bottom: minLat - padY,
        right: maxLng + padX,
        top: maxLat + padY,
    };
}

export default function MiniMap({ feature }: MiniMapProps) {
    const svgPaths = useMemo(() => {
        if (!feature) return [];

        const featureData =
            feature.type === 'FeatureCollection' ? feature.features[0] : feature;

        if (!featureData) return [];

        const mapExtent = getBoundsWithPadding(featureData);

        const converter = new GeoJSON2SVG({
            mapExtent,
            viewportSize: { width: 150, height: 100 },
            attributes: {
                fill: '#C47B55',
                'fill-opacity': '0.7',
                stroke: '#8B8073',
                'stroke-width': '1',
            },
        });

        return converter.convert(featureData);
    }, [feature]);

    return (
        <div
            style={{
                width: 150,
                height: 100,
                borderRadius: 8,
                overflow: 'hidden',
            }}
        >
            <svg
                width="150"
                height="100"
                viewBox="0 0 150 100"
                xmlns="http://www.w3.org/2000/svg"
                dangerouslySetInnerHTML={{ __html: svgPaths.join('') }}
            />
        </div>
    );
}
