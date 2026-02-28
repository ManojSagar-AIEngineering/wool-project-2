/**
 * useLocation.js — Geolocation + Reverse Geocode hook
 * Uses the browser's Geolocation API + Nominatim (OpenStreetMap) for free reverse geocoding.
 */
import { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse';

export const useUserLocation = () => {
    const { saveLocationCoords } = useAuth();
    const [locationState, setLocationState] = useState({
        loading: false,
        error: null,
        coords: null,   // { lat, lng }
        city: null,
        state: null,
        country: null,
    });

    const detectLocation = useCallback(async () => {
        if (!navigator.geolocation) {
            setLocationState(s => ({ ...s, error: 'Geolocation is not supported by your browser.' }));
            return;
        }

        setLocationState(s => ({ ...s, loading: true, error: null }));

        try {
            const position = await new Promise((resolve, reject) =>
                navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 })
            );

            const { latitude: lat, longitude: lng } = position.coords;

            // Reverse geocode via Nominatim
            const response = await fetch(
                `${NOMINATIM_URL}?lat=${lat}&lon=${lng}&format=json`,
                { headers: { 'Accept-Language': 'en' } }
            );
            const data = await response.json();

            const addr = data.address || {};
            const city = addr.city || addr.town || addr.village || addr.county || null;
            const state = addr.state || null;
            const country = addr.country || null;

            const coords = { lat, lng, city, state, country };
            setLocationState({ loading: false, error: null, coords: { lat, lng }, city, state, country });

            // Persist to user profile
            saveLocationCoords(coords);
            return coords;

        } catch (err) {
            const msg = err.code === 1 ? 'Location permission denied.'
                : err.code === 2 ? 'Unable to determine location.'
                    : 'Location detection timed out.';
            setLocationState(s => ({ ...s, loading: false, error: msg }));
        }
    }, [saveLocationCoords]);

    return { ...locationState, detectLocation };
};

export default useUserLocation;
