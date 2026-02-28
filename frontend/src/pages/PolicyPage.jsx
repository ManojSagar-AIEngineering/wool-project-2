import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getPageInfo } from '../services/cmsService';
import SEO from '../components/SEO';
import styles from './PolicyPage.module.css';

const PolicyPage = ({ slug }) => {
    const navigate = useNavigate();
    const [pageData, setPageData] = useState(null);

    useEffect(() => {
        window.scrollTo(0, 0);
        const data = getPageInfo(slug);
        if (data) {
            setPageData(data);
        } else {
            navigate('/');
        }
    }, [slug, navigate]);

    if (!pageData) return null;

    // Convert basic markdown to safe HTML for the scope of this project
    // Note: In strict production we'd use `marked` + `dompurify`
    const parseMarkdown = (md) => {
        let html = md;
        // Headers
        html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
        html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
        html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
        // Bold
        html = html.replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>');
        // Paragraphs
        html = html.replace(/^\s*(\n)?(.+)/gim, (m) => m.startsWith('<h') ? m : `<p>${m}</p>`);
        // Remove rogue newlines
        html = html.replace(/\n/g, '');
        return html;
    };

    return (
        <div className={styles.page}>
            <SEO title={`${pageData.title} | WoolBazaar`} description={`Read the ${pageData.title} of WoolBazaar.`} />
            <div className={styles.inner}>
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <div className={styles.paper}>
                        <div
                            className={styles.content}
                            dangerouslySetInnerHTML={{ __html: parseMarkdown(pageData.content) }}
                        />
                        <div className={styles.footer}>
                            Last Updated: {new Date(pageData.updatedAt).toLocaleDateString()}
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default PolicyPage;
