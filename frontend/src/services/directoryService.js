// Mock service for fetching region-based wool producer data

const REGIONS = [
    {
        id: 'karnataka-north',
        name: 'North Karnataka',
        state: 'Karnataka',
        center: [16.2, 76.5], // Lat, Lng
        zoom: 7,
        description: 'Home to the Deccani sheep breed, known for its coarse, black wool.',
    },
    {
        id: 'karnataka-south',
        name: 'South Karnataka',
        state: 'Karnataka',
        center: [12.9, 77.0],
        zoom: 7,
        description: 'Features a mix of traditional and modern wool processing units.',
    },
    {
        id: 'andhra-pradesh',
        name: 'Andhra Pradesh',
        state: 'Andhra Pradesh',
        center: [15.9, 79.9],
        zoom: 7,
        description: 'Known for vibrant natural dye traditions and mixed-breed wool.',
    },
    {
        id: 'telangana',
        name: 'Telangana',
        state: 'Telangana',
        center: [17.8, 79.0],
        zoom: 7,
        description: 'Growing cooperative movement among pastoralist communities.',
    }
];

// Mock data: In a real app, this would be fetched from Firestore,
// joining user profiles (where role='producer') with their location data.
const PRODUCERS = [
    {
        id: 'P1',
        name: 'Ramu Gopalappa',
        storeName: 'Deccani Heritage Wools',
        regionId: 'karnataka-north',
        location: { lat: 15.7667, lng: 76.7833, name: 'Sindhanur' },
        rating: 4.8,
        tags: ['Deccani', 'Organic', 'Hand-spun']
    },
    {
        id: 'P2',
        name: 'Savithri Muniraju',
        storeName: 'Tungabhadra Yarns',
        regionId: 'karnataka-north',
        location: { lat: 15.2689, lng: 76.3909, name: 'Hospet' },
        rating: 4.5,
        tags: ['Mixed Breed', 'Cooperative']
    },
    {
        id: 'P3',
        name: 'Lakshmi Reddy',
        storeName: 'Rayalaseema Wool Co.',
        regionId: 'andhra-pradesh',
        location: { lat: 15.8281, lng: 78.0373, name: 'Kurnool' },
        rating: 4.7,
        tags: ['Deccani Pure', 'Heritage Certified']
    },
    {
        id: 'P4',
        name: 'Ibrahim Masood Khan',
        storeName: 'Deccan Fibers',
        regionId: 'karnataka-north',
        location: { lat: 16.2008, lng: 77.3616, name: 'Raichur' },
        rating: 4.9,
        tags: ['Merino Mix', 'Large Scale']
    },
    {
        id: 'P5',
        name: 'Venkatesh Pillai',
        storeName: 'Bidar Wool Works',
        regionId: 'karnataka-north',
        location: { lat: 17.9104, lng: 77.5199, name: 'Bidar' },
        rating: 4.6,
        tags: ['Deccani Cross', 'Traditional']
    },
    {
        id: 'P6',
        name: 'Oorgaum Shepherds Co-op',
        storeName: 'Oorgaum Shepherds',
        regionId: 'karnataka-south',
        location: { lat: 12.9611, lng: 78.2708, name: 'KGF' },
        rating: 4.4,
        tags: ['Cooperative', 'Natural Dyes']
    }
];

export const getAllRegions = () => {
    return REGIONS;
};

export const getProducersByRegion = (regionId) => {
    if (regionId === 'all') return PRODUCERS;
    return PRODUCERS.filter(p => p.regionId === regionId);
};

export const getIndiaCenter = () => {
    return { lat: 20.5937, lng: 78.9629, zoom: 5 }; // Rough center of India
};
