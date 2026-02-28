import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const BackButton = ({ label = 'Back', fallbackPath = '/' }) => {
    const navigate = useNavigate();

    const handleGoBack = () => {
        // If history stack has previous page, go back -1
        // window.history.length > 2 means we didn't just open a new tab here
        if (window.history.length > 2) {
            navigate(-1);
        } else {
            // Safe fallback if opened directly
            navigate(fallbackPath);
        }
    };

    return (
        <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleGoBack}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-4 px-3 py-2 rounded-lg hover:bg-white/5 w-fit"
            aria-label="Go back"
        >
            <ChevronLeft className="w-5 h-5" />
            <span className="font-medium text-sm">{label}</span>
        </motion.button>
    );
};

export default BackButton;
