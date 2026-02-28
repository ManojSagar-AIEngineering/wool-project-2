import axios from 'axios';

// Ensure the local dev server knows where the backend is
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Intercept requests to attach JWT token if it exists
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('wool_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Intercept responses to handle 401s universally
apiClient.interceptors.response.use(
    (response) => {
        return response.data; // Optional: directly extract payload data here if standard
    },
    (error) => {
        // e.g., if token expired, logout user
        if (error.response?.status === 401) {
            localStorage.removeItem('wool_token');
            localStorage.removeItem('wool_user');
            // Can trigger a custom event or location reload
            // window.dispatchEvent(new Event('auth_expired'));
        }
        return Promise.reject(error);
    }
);

export default apiClient;
