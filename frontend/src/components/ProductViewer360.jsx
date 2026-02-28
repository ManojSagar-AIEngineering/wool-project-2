import React, { useRef, useState, useCallback, useEffect } from 'react';
import styles from './ProductViewer360.module.css';

/**
 * ProductViewer360
 * Props:
 *   images: string[]  — array of base64 or URL strings in rotation order (8–36 frames)
 *   alt: string       — product name for aria-label
 */
const ProductViewer360 = ({ images = [], alt = 'Product' }) => {
    const [frameIdx, setFrameIdx] = useState(0);
    const [dragging, setDragging] = useState(false);
    const [startX, setStartX] = useState(0);
    const [autoSpin, setAutoSpin] = useState(true);
    const spinRef = useRef(null);
    const totalFrames = images.length;

    // Auto-spin on mount
    useEffect(() => {
        if (!autoSpin || totalFrames < 2) return;
        spinRef.current = setInterval(() =>
            setFrameIdx(f => (f + 1) % totalFrames), 80
        );
        return () => clearInterval(spinRef.current);
    }, [autoSpin, totalFrames]);

    const stopSpin = useCallback(() => {
        setAutoSpin(false);
        clearInterval(spinRef.current);
    }, []);

    const advance = useCallback((deltaX) => {
        const step = Math.round(deltaX / 8);
        if (step === 0) return;
        setFrameIdx(f => ((f + step) % totalFrames + totalFrames) % totalFrames);
    }, [totalFrames]);

    // Mouse
    const onMouseDown = (e) => { stopSpin(); setDragging(true); setStartX(e.clientX); };
    const onMouseMove = (e) => { if (!dragging) return; advance(e.clientX - startX); setStartX(e.clientX); };
    const onMouseUp = () => setDragging(false);

    // Touch
    const onTouchStart = (e) => { stopSpin(); setStartX(e.touches[0].clientX); };
    const onTouchMove = (e) => { advance(e.touches[0].clientX - startX); setStartX(e.touches[0].clientX); };

    // Keyboard
    const onKeyDown = (e) => {
        if (e.key === 'ArrowLeft') { stopSpin(); setFrameIdx(f => ((f - 1) + totalFrames) % totalFrames); }
        if (e.key === 'ArrowRight') { stopSpin(); setFrameIdx(f => (f + 1) % totalFrames); }
    };

    if (!totalFrames) return null;

    return (
        <div className={styles.wrapper}>
            {/* Frame counter */}
            <div className={styles.badge360}>360°</div>

            {/* Frame display */}
            <div
                className={`${styles.canvas} ${dragging ? styles.grabbing : styles.grab}`}
                onMouseDown={onMouseDown}
                onMouseMove={onMouseMove}
                onMouseUp={onMouseUp}
                onMouseLeave={onMouseUp}
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={() => { }}
                onKeyDown={onKeyDown}
                tabIndex={0}
                role="img"
                aria-label={`360° view of ${alt} — drag to rotate`}
            >
                <img
                    src={images[frameIdx]}
                    alt={`${alt} frame ${frameIdx + 1}`}
                    className={styles.frame}
                    draggable={false}
                />
                <div className={styles.hint}>
                    {autoSpin ? '⟳ Auto-spinning…' : '← Drag to rotate →'}
                </div>
            </div>

            {/* Progress dots */}
            <div className={styles.dots}>
                {totalFrames <= 24 && [...Array(totalFrames)].map((_, i) => (
                    <span key={i} className={`${styles.dot} ${i === frameIdx ? styles.dotActive : ''}`} />
                ))}
            </div>

            {/* Controls */}
            <div className={styles.controls}>
                <button className={styles.ctrlBtn} onClick={() => { stopSpin(); setFrameIdx(f => ((f - 1) + totalFrames) % totalFrames); }} aria-label="Previous frame">‹</button>
                <button className={styles.ctrlBtn} onClick={() => setAutoSpin(a => { if (!a) { setAutoSpin(true); } return !a; })} aria-label="Toggle spin">
                    {autoSpin ? '⏸' : '▶'}
                </button>
                <button className={styles.ctrlBtn} onClick={() => { stopSpin(); setFrameIdx(f => (f + 1) % totalFrames); }} aria-label="Next frame">›</button>
            </div>
        </div>
    );
};

export default ProductViewer360;
