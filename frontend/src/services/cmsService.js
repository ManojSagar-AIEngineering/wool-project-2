/**
 * cmsService.js — Legal & Policy Content Management System
 *
 * localStorage keys:
 *   wool_cms_pages — map of { [slug]: { title, content, updatedAt } }
 */

const CMS_KEY = 'wool_cms_pages';

const INITIAL_PAGES = {
    'terms': {
        title: 'Terms and Conditions',
        content: `# Terms and Conditions\n\nWelcome to WoolBazaar. By accessing our platform, you agree to these terms.\n\n## 1. Acceptance of Terms\nUsers must be 18 years or older...\n\n## 2. Platform Usage\nWoolBazaar acts merely as an ethical bridge...`,
        updatedAt: new Date().toISOString()
    },
    'privacy': {
        title: 'Privacy Policy',
        content: `# Privacy Policy\n\nYour data sovereignty is our top priority.\n\n## Data Collection\nWe only collect data necessary to process commerce.\n\n## Third Parties\nWe do not sell data to third-party ad networks.`,
        updatedAt: new Date().toISOString()
    },
    'refund': {
        title: 'Refund Policy',
        content: `# Refund Policy\n\nAll refund requests must be initiated within 7 days of delivery.\n\n## Eligibility\nItems must be unused and in original packaging.\n\n## Process\nContact the producer directly via our platform.`,
        updatedAt: new Date().toISOString()
    },
    'seller-agreement': {
        title: 'Seller Agreement',
        content: `# Producer/Seller Agreement\n\nProducers on WoolBazaar must maintain ethical, high-quality standards.\n\n## Fees\nWe charge a flat 5% platform fee on all successful deliveries.\n\n## Payouts\nWallet withdrawals process in 1-2 business days.`,
        updatedAt: new Date().toISOString()
    }
};

const getPages = () => {
    const pages = localStorage.getItem(CMS_KEY);
    if (!pages) {
        localStorage.setItem(CMS_KEY, JSON.stringify(INITIAL_PAGES));
        return INITIAL_PAGES;
    }
    return JSON.parse(pages);
};

const savePages = (pages) => localStorage.setItem(CMS_KEY, JSON.stringify(pages));

export const getPageInfo = (slug) => {
    const pages = getPages();
    return pages[slug] || null;
};

export const getAllPages = () => {
    return getPages();
};

export const updatePageContent = (slug, newContent) => {
    const pages = getPages();
    if (!pages[slug]) return { success: false, error: 'Page not found.' };

    pages[slug] = {
        ...pages[slug],
        content: newContent,
        updatedAt: new Date().toISOString()
    };

    savePages(pages);
    return { success: true, page: pages[slug] };
};
