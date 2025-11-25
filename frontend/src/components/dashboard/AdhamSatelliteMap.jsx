import React from 'react';
import { MapContainer, TileLayer, LayersControl, Polygon } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// Sentinel Hub WMS Configuration
const INSTANCE_ID = import.meta.env.VITE_SENTINEL_ID;
const SENTINEL_URL = `https://services.sentinel-hub.com/ogc/wms/${INSTANCE_ID}`;

const AdhamSatelliteMap = ({ coords }) => {
    const center = coords && coords.length > 0 ? coords[0] : [30.0444, 31.2357]; // Default: Cairo

    return (
        <div className="w-full h-[450px] rounded-xl overflow-hidden border border-[#333] relative shadow-2xl">
            <MapContainer center={center} zoom={14} className="h-full w-full bg-adham-base">

                <LayersControl position="topright">
                    <LayersControl.BaseLayer checked name="Dark Matter">
                        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
                    </LayersControl.BaseLayer>

                    <LayersControl.Overlay checked name="Vegetation Health (NDVI)">
                        <TileLayer
                            url={`${SENTINEL_URL}?REQUEST=GetMap&LAYERS=NDVI&MAXCC=20&FORMAT=image/png`}
                            opacity={0.8}
                        />
                    </LayersControl.Overlay>
                </LayersControl>

                {coords && (
                    <Polygon positions={coords} pathOptions={{ color: '#00ff7f', fillColor: '#00ff7f', fillOpacity: 0.1 }} />
                )}
            </MapContainer>

            {/* Status Indicator */}
            <div className="absolute bottom-4 left-4 z-[400] bg-black/80 backdrop-blur px-3 py-2 rounded border border-adham-accent/50">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-adham-accent rounded-full animate-pulse"></div>
                    <span className="text-xs text-adham-accent font-mono">SATELLITE: LIVE</span>
                </div>
            </div>
        </div>
    );
};

export default AdhamSatelliteMap;
