import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Star, Navigation, Store } from 'lucide-react';
import { getAllRegions, getProducersByRegion, getIndiaCenter } from '../services/directoryService';
import styles from './RegionDirectory.module.css';

// Fix for default Leaflet marker icons in React
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Component to dynamically update map center/zoom
const MapUpdater = ({ center, zoom }) => {
    const map = useMap();
    useEffect(() => {
        map.setView(center, zoom);
    }, [center, zoom, map]);
    return null;
};

const RegionDirectory = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [regions, setRegions] = useState([]);
    const [producers, setProducers] = useState([]);
    const [selectedRegion, setSelectedRegion] = useState('all');
    const [mapCenter, setMapCenter] = useState(getIndiaCenter());
    const [selectedProducerId, setSelectedProducerId] = useState(null);

    const mapRef = useRef(null);

    useEffect(() => {
        const fetchRegions = () => {
            const data = getAllRegions();
            setRegions(data);
        };
        fetchRegions();
    }, []);

    useEffect(() => {
        setProducers(getProducersByRegion(selectedRegion));

        if (selectedRegion === 'all') {
            setMapCenter(getIndiaCenter());
        } else {
            const region = regions.find(r => r.id === selectedRegion);
            if (region) {
                setMapCenter({ lat: region.center[0], lng: region.center[1], zoom: region.zoom });
            }
        }
    }, [selectedRegion, regions]);

    const handleProducerClick = (p) => {
        setSelectedProducerId(p.id);
        // Pan map locally to marker
        setMapCenter({ lat: p.location.lat, lng: p.location.lat, zoom: 9 });
    };

    const getDirectionsUrl = (lat, lng) => {
        return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    };

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <h1 className={styles.pageTitle}>Regional Wool Directory</h1>
                <p className={styles.pageSub}>
                    Discover heritage shearers, artisanal cooperatives, and established producers across India.
                </p>
            </div>

            <div className={styles.layout}>
                {/* Sidebar Filter & List */}
                <div className={styles.sidebar}>
                    <div className={styles.sidebarHeader}>
                        <label className={styles.filterLabel}>Filter by Region</label>
                        <select
                            className={styles.regionSelect}
                            value={selectedRegion}
                            onChange={(e) => setSelectedRegion(e.target.value)}
                        >
                            <option value="all">All India</option>
                            {regions.map(r => (
                                <option key={r.id} value={r.id}>{r.name} ({r.state})</option>
                            ))}
                        </select>
                    </div>

                    <div className={styles.producerList}>
                        {producers.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '20px' }}>No producers found in this region.</p>
                        ) : (
                            producers.map(p => (
                                <div
                                    key={p.id}
                                    className={`${styles.producerCard} ${selectedProducerId === p.id ? styles.activeCard : ''}`}
                                    onClick={() => handleProducerClick(p)}
                                >
                                    <h3 className={styles.pName}>{p.name}</h3>
                                    <p className={styles.pStore}><Store size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: '-2px' }} />{p.storeName}</p>

                                    <div className={styles.pMeta}>
                                        <span className={styles.pLoc}><MapPin size={14} /> {p.location.name}</span>
                                        <span className={styles.pLoc}><Star size={14} color="#F59E0B" /> {p.rating}</span>
                                    </div>

                                    <div className={styles.pTags}>
                                        {p.tags.map(tag => <span key={tag} className={styles.tag}>{tag}</span>)}
                                    </div>

                                    <a
                                        href={getDirectionsUrl(p.location.lat, p.location.lng)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.directionsBtn}
                                        onClick={(e) => e.stopPropagation()} // Prevent card click
                                    >
                                        <Navigation size={14} /> Get Directions
                                    </a>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Real-time Map */}
                <div className={styles.mapWrapper}>
                    <MapContainer
                        center={[mapCenter.lat, mapCenter.lng]}
                        zoom={mapCenter.zoom}
                        scrollWheelZoom={true}
                        ref={mapRef}
                        style={{ height: '100%', width: '100%' }}
                    >
                        <MapUpdater center={[mapCenter.lat, mapCenter.lng]} zoom={mapCenter.zoom} />

                        {/* 
                            Using standard OpenStreetMap tiles. 
                            In a real app, you might want a custom stylized Mapbox or Google map for aesthetics.
                        */}
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        {producers.map(p => (
                            <Marker
                                key={p.id}
                                position={[p.location.lat, p.location.lng]}
                                eventHandlers={{
                                    click: () => setSelectedProducerId(p.id),
                                }}
                            >
                                <Popup>
                                    <div className={styles.popupContent}>
                                        <h4 className={styles.popupName}>{p.name}</h4>
                                        <p className={styles.popupStore}>{p.storeName}</p>
                                        <button
                                            className={styles.popupBtn}
                                            onClick={() => navigate(`/store/${p.id}`)}
                                        >
                                            Visit Store
                                        </button>
                                        <a
                                            href={getDirectionsUrl(p.location.lat, p.location.lng)}
                                            className={styles.popupDirections}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            Directions
                                        </a>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                </div>
            </div>
        </div>
    );
};

export default RegionDirectory;
