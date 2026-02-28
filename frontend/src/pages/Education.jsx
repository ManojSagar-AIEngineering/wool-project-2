import React, { useState } from 'react';
import { Play, BookOpen, Lightbulb, ChevronRight, PlayCircle } from 'lucide-react';
import styles from './Education.module.css';

const DOCS = [
    {
        id: 'd1',
        title: 'The Journey of Deccani',
        duration: '12:45',
        thumbnail: 'https://images.unsplash.com/photo-1542614471-001ccf2bb179?w=600&q=80',
        description: 'Follow the ancient trails of the Deccan Plateau and witness how the indigenous hardy sheep breed sustains entire communities.',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ' // placeholder
    },
    {
        id: 'd2',
        title: 'Natural Dyes of the Himalayas',
        duration: '08:20',
        thumbnail: 'https://images.unsplash.com/photo-1605371924599-2d0365da26f5?w=600&q=80',
        description: 'A deep dive into how high-altitude weavers use madder, indigo, and walnut shells to color their premium wool.',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
    },
    {
        id: 'd3',
        title: 'Shearing Season: A Community Effort',
        duration: '15:10',
        thumbnail: 'https://images.unsplash.com/photo-1481005231737-0dd64ff893b8?w=600&q=80',
        description: 'Watch how an entire village comes together during the shearing season, balancing speed with immense care for the animals.',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
    }
];

const INNOVATIONS = [
    {
        id: 'i1',
        title: 'QR-Coded Bale Tracking',
        icon: <BookOpen className={styles.iIcon} />,
        text: 'Every bale is tagged at the source. Buyers can scan to see the exact farm, sheep breed, and shearing date, ensuring 100% transparency.'
    },
    {
        id: 'i2',
        title: 'AI Fiber Analysis App',
        icon: <Lightbulb className={styles.iIcon} />,
        text: 'Producers use a smartphone macro lens and our AI app to instantly grade their wool micron count before it even reaches the market.'
    },
    {
        id: 'i3',
        title: 'Mobile Solar Scouring',
        icon: <BookOpen className={styles.iIcon} />,
        text: 'Portable, solar-powered scouring units that travel between villages, reducing water usage by 60% and keeping the value-add local.'
    }
];

const Education = () => {
    const [activeVideo, setActiveVideo] = useState(null);

    return (
        <div className={styles.page}>
            <div className={styles.hero}>
                <div className={styles.heroInner}>
                    <span className={styles.eyebrow}>Learn & Discover</span>
                    <h1 className={styles.pageTitle}>The Heritage & Future of Wool</h1>
                    <p className={styles.pageSub}>
                        Immerse yourself in the traditional practices that have sustained generations, and discover the innovations driving the industry forward.
                    </p>
                </div>
            </div>

            <div className={styles.inner}>
                {/* Documentaries Section */}
                <section className={styles.section}>
                    <div className={styles.secHeader}>
                        <h2 className={styles.secTitle}><PlayCircle size={24} /> Documentary Shorts</h2>
                        <p className={styles.secSub}>Visual journeys into the lives and crafts of our producers.</p>
                    </div>

                    {activeVideo && (
                        <div className={styles.videoPlayer}>
                            <iframe
                                src={activeVideo.videoUrl}
                                title={activeVideo.title}
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            ></iframe>
                            <button className={styles.closeVideo} onClick={() => setActiveVideo(null)}>Close Video</button>
                        </div>
                    )}

                    <div className={styles.videoGrid}>
                        {DOCS.map(doc => (
                            <div key={doc.id} className={styles.videoCard} onClick={() => setActiveVideo(doc)}>
                                <div className={styles.thumbWrap}>
                                    <img src={doc.thumbnail} alt={doc.title} className={styles.thumb} />
                                    <div className={styles.playOverlay}>
                                        <Play fill="white" size={32} />
                                    </div>
                                    <span className={styles.duration}>{doc.duration}</span>
                                </div>
                                <div className={styles.videoInfo}>
                                    <h3 className={styles.vTitle}>{doc.title}</h3>
                                    <p className={styles.vDesc}>{doc.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Innovations Section */}
                <section className={`${styles.section} ${styles.graySection}`}>
                    <div className={styles.secHeader}>
                        <h2 className={styles.secTitle}><Lightbulb size={24} /> Innovation at the Grassroots</h2>
                        <p className={styles.secSub}>How modern technology intertwines with ancient traditions to benefit the producer.</p>
                    </div>

                    <div className={styles.innovationGrid}>
                        {INNOVATIONS.map(inv => (
                            <div key={inv.id} className={styles.invCard}>
                                <div className={styles.iIconWrap}>
                                    {inv.icon}
                                </div>
                                <h3 className={styles.iTitle}>{inv.title}</h3>
                                <p className={styles.iText}>{inv.text}</p>
                                <button className={styles.iBtn}>Read Case Study <ChevronRight size={14} /></button>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Education;
