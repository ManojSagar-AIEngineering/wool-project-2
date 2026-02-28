import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Quote, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import HeritageBadge from '../components/HeritageBadge';
import styles from './Stories.module.css';

const STORIES = [
    {
        id: 1,
        name: 'Ramu Gopalappa',
        village: 'Sindhanur, Karnataka',
        photo: 'https://images.unsplash.com/photo-1607990283143-e81e7a2c9349?w=400&q=80',
        breed: 'Deccani Pure',
        years: 32,
        quote: "My grandfather taught me that the wool remembers where it came from. Every fibre carries the smell of these hills. Now my children will know that buyers across the world value what we do.",
        batches: 14,
        producerId: 'P1',
        isHeritageCertified: true
    },
    {
        id: 2,
        name: 'Savithri Muniraju',
        village: 'Hospet, Karnataka',
        photo: 'https://images.unsplash.com/photo-1580894742597-87bc8789db3d?w=400&q=80',
        breed: 'Deccani Cross',
        years: 19,
        quote: "Before this platform I had to trust the middleman's word for the price. Now I can see what my wool sells for and plan for my daughter's schooling. Transparency is dignity.",
        batches: 9,
        producerId: 'P2',
        isHeritageCertified: false
    },
    {
        id: 3,
        name: 'Ibrahim Masood Khan',
        village: 'Raichur, Karnataka',
        photo: 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=400&q=80',
        breed: 'Merino Mix',
        years: 24,
        quote: "The QR code on my batch travelled to a boutique in Bengaluru. The buyer sent me a photo of the finished shawl. That moment connected me to the city in a way I never imagined.",
        batches: 17,
        producerId: 'P4',
        isHeritageCertified: false
    },
    {
        id: 4,
        name: 'Lakshmi Reddy',
        village: 'Kurnool, Andhra Pradesh',
        photo: 'https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?w=400&q=80',
        breed: 'Deccani Pure',
        years: 27,
        quote: "Our cooperative pooled twelve families' wool in one batch. Together we got a fair price no single farmer could have negotiated. Unity is our strongest tool.",
        batches: 21,
        producerId: 'P3',
        isHeritageCertified: true
    },
    {
        id: 5,
        name: 'Venkatesh Pillai',
        village: 'Bidar, Karnataka',
        photo: 'https://images.unsplash.com/photo-1552058544-f2b08422138a?w=400&q=80',
        breed: 'Deccani Cross',
        years: 41,
        quote: "I sheared my first sheep with my father in 1983. The breed has changed a little, but the love for the flock never does. I am passing that love to my grandson now.",
        batches: 38,
        producerId: 'P5',
        isHeritageCertified: true
    },
    {
        id: 6,
        name: 'Anjali Devi Nayak',
        village: 'Gulbarga, Karnataka',
        photo: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&q=80',
        breed: 'Merino Mix',
        years: 11,
        quote: "I joined the cooperative two years after my husband passed. The platform gave me financial independence and a community of shepherd women who understand exactly what I face.",
        batches: 7,
        producerId: 'P6',
        isHeritageCertified: false
    },
];

const StoryCard = ({ story }) => {
    const [expanded, setExpanded] = useState(false);
    const shortQuote = story.quote.slice(0, 100) + '…';

    return (
        <motion.div
            className={styles.card}
            layout
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5 }}
            whileHover={{ y: -4 }}
        >
            <div className={styles.cardTop}>
                <img src={story.photo} alt={story.name} className={styles.photo} />
                <div className={styles.meta}>
                    <h3 className={styles.name}>
                        {story.name}
                        {story.isHeritageCertified && <HeritageBadge size="sm" showLabel={false} className={styles.storyBadge} title="Heritage Certified Method" />}
                    </h3>
                    <p className={styles.village}><MapPin size={13} />{story.village}</p>
                    <div className={styles.tags}>
                        <span className={styles.tag}>{story.breed}</span>
                        <span className={styles.tag}>{story.years}yrs exp</span>
                        <span className={styles.tag}>{story.batches} batches</span>
                    </div>
                    {story.producerId && (
                        <Link to={`/store/${story.producerId}`} className={styles.storeLink}>
                            Visit Store <ExternalLink size={12} />
                        </Link>
                    )}
                </div>
            </div>

            <div className={styles.quoteWrap}>
                <Quote size={22} className={styles.quoteIcon} />
                <AnimatePresence initial={false} mode="wait">
                    <motion.p
                        key={expanded ? 'full' : 'short'}
                        className={styles.quote}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        {expanded ? story.quote : shortQuote}
                    </motion.p>
                </AnimatePresence>
                <button className={styles.expandBtn} onClick={() => setExpanded(!expanded)}>
                    {expanded ? <><ChevronUp size={14} /> Less</> : <><ChevronDown size={14} /> Read more</>}
                </button>
            </div>
        </motion.div>
    );
};

const Stories = () => {
    const { t } = useTranslation();

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div className={styles.pageHeader}>
                    <div className={styles.headerText}>
                        <span className={styles.eyebrow}>🌾 Living Heritage</span>
                        <h1 className={styles.pageTitle}>Shepherd Stories</h1>
                        <p className={styles.pageSub}>
                            Meet the families whose generations of knowledge and care are woven into every thread of wool.
                        </p>
                    </div>
                </div>

                <div className={styles.ornamental}>
                    <div className={styles.line} />
                    <span className={styles.ornamentalIcon}>✦</span>
                    <div className={styles.line} />
                </div>

                <div className={styles.grid}>
                    {STORIES.map((story) => <StoryCard key={story.id} story={story} />)}
                </div>
            </div>
        </div>
    );
};

export default Stories;
