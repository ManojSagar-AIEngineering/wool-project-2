/**
 * productService.js — Product CRUD, Image Upload, Inventory, CSV Bulk Upload
 *                  + Variants (Color/Weight/Size), SKU, 360° Images, Video, Digital Certificate
 *
 * localStorage key: wool_products
 */

const PRODUCTS_KEY = 'wool_products';

const getProducts = () => JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');
const saveProducts = (p) => localStorage.setItem(PRODUCTS_KEY, JSON.stringify(p));
const genId = (prefix = 'prod') => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// ─── Categories ───────────────────────────────────────────────────────────────
export const WOOL_CATEGORIES = [
    'Fine Wool', 'Coarse Wool', 'Semi-Fine Wool', 'Carpet Wool',
    'Specialty Wool', 'Synthetic Blends', 'Raw/Unprocessed',
];

export const WOOL_COLORS = [
    { label: 'Natural White', hex: '#F5F5DC' },
    { label: 'Ivory', hex: '#FFFFF0' },
    { label: 'Cream', hex: '#FFFDD0' },
    { label: 'Light Brown', hex: '#C4A882' },
    { label: 'Brown', hex: '#8B4513' },
    { label: 'Dark Brown', hex: '#4A2C0A' },
    { label: 'Black', hex: '#1C1C1C' },
    { label: 'Grey', hex: '#808080' },
    { label: 'Natural Dyed', hex: '#C87941' },
    { label: 'Custom', hex: '#D87D4A' },
];

export const WEIGHT_OPTIONS = ['100g', '250g', '500g', '1kg', '2kg', '5kg', '10kg', '25kg', '50kg', 'Custom'];
export const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'One Size', 'Bulk', 'Custom'];

// ─── SKU Generation ───────────────────────────────────────────────────────────
export const generateSKU = (category = '', colorLabel = '', weight = '') => {
    const catCode = (category.replace(/[^A-Z]/gi, '').slice(0, 3).toUpperCase().padEnd(3, 'X'));
    const colCode = (colorLabel.replace(/\s/g, '').slice(0, 2).toUpperCase().padEnd(2, 'X'));
    const wgtCode = weight.replace(/[^0-9KGkgMLml]/g, '').slice(0, 4).toUpperCase() || 'STD';
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `WOOL-${catCode}-${rand}-${colCode}-${wgtCode}`;
};

// ─── Certificate ID ───────────────────────────────────────────────────────────
const genCertId = () => `WOOL-CERT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

// ─── Seed Demo Data ───────────────────────────────────────────────────────────
export const seedDemoProducts = (producerId) => {
    const existing = getProducts().filter(p => p.producerId === producerId);
    if (existing.length > 0) return;

    const makeVariants = (cat, baseColor, weights, basePrice) => weights.map((w, i) => ({
        id: genId('var'), name: `${baseColor.label} ${w}`,
        color: baseColor, weight: w, size: 'One Size',
        sku: generateSKU(cat, baseColor.label, w),
        stock: [45, 20, 8][i] || 5,
        price: null, // inherit base price
    }));

    const demo = [
        {
            id: genId(), producerId,
            title: 'Premium Dakhni Fine Wool',
            description: 'Hand-sheared, sun-dried fine wool from Karnataka highlands. Certified Grade A.',
            category: 'Fine Wool', subType: 'Merino Grade A',
            price: 1200, stock: 45, lowStockThreshold: 10,
            unit: 'kg', images: [],
            images360: [], videoData: null,
            tags: ['merino', 'grade-a', 'karnataka'],
            variants: makeVariants('Fine Wool', WOOL_COLORS[0], ['500g', '1kg', '5kg'], 1200),
            certificate: { enabled: true, certId: genCertId(), producerName: 'Demo Producer', region: 'Karnataka', batchYear: 2024, issuedAt: new Date().toISOString() },
            isActive: true, rating: 4.5, reviewCount: 12,
            totalSold: 38, totalRevenue: 45600,
            createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            id: genId(), producerId,
            title: 'Organic Coarse Wool Fleece',
            description: 'Naturally dyed coarse wool fleece. Ideal for carpets and rugs.',
            category: 'Coarse Wool', subType: 'Natural Dyed',
            price: 650, stock: 8, lowStockThreshold: 10,
            unit: 'kg', images: [],
            images360: [], videoData: null,
            tags: ['organic', 'carpet', 'natural-dye'],
            variants: makeVariants('Coarse Wool', WOOL_COLORS[8], ['1kg', '5kg'], 650),
            certificate: { enabled: false },
            isActive: true, rating: 4.2, reviewCount: 7,
            totalSold: 22, totalRevenue: 14300,
            createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            id: genId(), producerId,
            title: 'Raw Wool Batch — Unprocessed',
            description: 'Fresh-sheared, unprocessed wool batch, 50kg lots available.',
            category: 'Raw/Unprocessed', subType: 'Fresh Shear',
            price: 380, stock: 0, lowStockThreshold: 5,
            unit: 'kg', images: [],
            images360: [], videoData: null,
            tags: ['raw', 'bulk', 'unprocessed'],
            variants: [],
            certificate: { enabled: false },
            isActive: true, rating: 3.8, reviewCount: 3,
            totalSold: 90, totalRevenue: 34200,
            createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
            updatedAt: new Date().toISOString(),
        },
    ];

    const all = getProducts();
    saveProducts([...all, ...demo]);
};

export const initializeMarketplace = () => {
    if (getProducts().length === 0) {
        seedDemoProducts('demo-producer-123');
    }
};

// ─── CRUD ─────────────────────────────────────────────────────────────────────
export const addProduct = (producerId, data) => {
    if (!data.title) return { success: false, error: 'Product title is required.' };
    if (!data.price || isNaN(data.price) || data.price <= 0) return { success: false, error: 'Enter a valid price.' };
    if (data.stock === undefined || isNaN(data.stock)) return { success: false, error: 'Enter a valid stock quantity.' };

    const product = {
        id: genId(),
        producerId,
        title: data.title.trim(),
        description: data.description?.trim() || '',
        category: data.category || 'Raw/Unprocessed',
        subType: data.subType?.trim() || '',
        price: parseFloat(data.price),
        stock: parseInt(data.stock),
        lowStockThreshold: parseInt(data.lowStockThreshold) || 10,
        unit: data.unit || 'kg',
        images: data.images || [],
        images360: data.images360 || [],
        videoData: data.videoData || null,
        tags: Array.isArray(data.tags) ? data.tags : (data.tags || '').split(',').map(t => t.trim()).filter(Boolean),
        variants: data.variants || [],
        certificate: data.certificate || { enabled: false },
        isActive: true,
        rating: 0,
        reviewCount: 0,
        totalSold: 0,
        totalRevenue: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    const products = getProducts();
    products.push(product);
    saveProducts(products);
    return { success: true, product };
};

export const updateProduct = (productId, producerId, updates) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === productId && p.producerId === producerId);
    if (idx === -1) return { success: false, error: 'Product not found or unauthorized.' };

    const safe = { ...updates };
    delete safe.id; delete safe.producerId; delete safe.totalSold; delete safe.totalRevenue; delete safe.createdAt;
    if (safe.price !== undefined) safe.price = parseFloat(safe.price);
    if (safe.stock !== undefined) safe.stock = parseInt(safe.stock);
    if (safe.lowStockThreshold) safe.lowStockThreshold = parseInt(safe.lowStockThreshold);

    products[idx] = { ...products[idx], ...safe, updatedAt: new Date().toISOString() };
    saveProducts(products);
    return { success: true, product: products[idx] };
};

export const deleteProduct = (productId, producerId) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === productId && p.producerId === producerId);
    if (idx === -1) return { success: false, error: 'Product not found.' };
    products[idx].isActive = false;
    products[idx].updatedAt = new Date().toISOString();
    saveProducts(products);
    return { success: true };
};

export const restoreProduct = (productId, producerId) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === productId && p.producerId === producerId);
    if (idx === -1) return { success: false };
    products[idx].isActive = true;
    saveProducts(products);
    return { success: true };
};

export const getProductsByProducer = (producerId, includeInactive = false) =>
    getProducts().filter(p => p.producerId === producerId && (includeInactive || p.isActive));

export const getProductById = (id) => getProducts().find(p => p.id === id) || null;
export const getAllActiveProducts = () => getProducts().filter(p => p.isActive);
export const getAllProducts = () => getProducts();

// ─── Variant Management ───────────────────────────────────────────────────────
export const addVariant = (productId, producerId, variantData) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === productId && p.producerId === producerId);
    if (idx === -1) return { success: false, error: 'Product not found.' };

    const variant = {
        id: genId('var'),
        name: variantData.name?.trim() || `${variantData.color?.label || ''} ${variantData.weight || ''}`.trim() || 'Variant',
        color: variantData.color || null,
        weight: variantData.weight || '',
        size: variantData.size || 'One Size',
        sku: variantData.sku || generateSKU(products[idx].category, variantData.color?.label, variantData.weight),
        stock: parseInt(variantData.stock) || 0,
        price: variantData.price ? parseFloat(variantData.price) : null,
    };

    products[idx].variants = [...(products[idx].variants || []), variant];
    products[idx].updatedAt = new Date().toISOString();
    saveProducts(products);
    return { success: true, variant };
};

export const updateVariant = (productId, producerId, variantId, updates) => {
    const products = getProducts();
    const pIdx = products.findIndex(p => p.id === productId && p.producerId === producerId);
    if (pIdx === -1) return { success: false };
    const vIdx = (products[pIdx].variants || []).findIndex(v => v.id === variantId);
    if (vIdx === -1) return { success: false, error: 'Variant not found.' };

    products[pIdx].variants[vIdx] = { ...products[pIdx].variants[vIdx], ...updates };
    products[pIdx].updatedAt = new Date().toISOString();
    saveProducts(products);
    return { success: true };
};

export const deleteVariant = (productId, producerId, variantId) => {
    const products = getProducts();
    const pIdx = products.findIndex(p => p.id === productId && p.producerId === producerId);
    if (pIdx === -1) return { success: false };
    products[pIdx].variants = (products[pIdx].variants || []).filter(v => v.id !== variantId);
    products[pIdx].updatedAt = new Date().toISOString();
    saveProducts(products);
    return { success: true };
};

// Total stock across all variants (or base stock if no variants)
export const getEffectiveStock = (product) => {
    if (!product.variants?.length) return product.stock;
    return product.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
};

// ─── Stock Management ─────────────────────────────────────────────────────────
export const updateStock = (productId, producerId, newStock) =>
    updateProduct(productId, producerId, { stock: parseInt(newStock) });

export const decrementStock = (productId, quantity, variantId = null) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === productId);
    if (idx === -1) return { success: false };

    if (variantId) {
        const vIdx = (products[idx].variants || []).findIndex(v => v.id === variantId);
        if (vIdx === -1) return { success: false, error: 'Variant not found.' };
        if (products[idx].variants[vIdx].stock < quantity) return { success: false, error: 'Insufficient stock in this variant.' };
        products[idx].variants[vIdx].stock -= quantity;
    } else {
        if (products[idx].stock < quantity) return { success: false, error: 'Insufficient stock.' };
        products[idx].stock -= quantity;
    }
    products[idx].updatedAt = new Date().toISOString();
    saveProducts(products);
    return { success: true };
};

export const checkLowStock = (producerId) =>
    getProducts().filter(p =>
        p.producerId === producerId &&
        p.isActive &&
        getEffectiveStock(p) <= p.lowStockThreshold
    );

// ─── Sales Tracking ────────────────────────────────────────────────────────────
export const recordProductSale = (productId, quantity, revenue) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === productId);
    if (idx === -1) return;
    products[idx].totalSold = (products[idx].totalSold || 0) + quantity;
    products[idx].totalRevenue = (products[idx].totalRevenue || 0) + revenue;
    products[idx].updatedAt = new Date().toISOString();
    saveProducts(products);
};

// ─── Digital Certificate ───────────────────────────────────────────────────────
export const issueCertificate = (productId, producerId, details) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === productId && p.producerId === producerId);
    if (idx === -1) return { success: false, error: 'Product not found.' };

    const certificate = {
        enabled: true,
        certId: genCertId(),
        producerName: details.producerName?.trim() || 'Producer',
        region: details.region?.trim() || '',
        batchYear: parseInt(details.batchYear) || new Date().getFullYear(),
        woolType: details.woolType?.trim() || products[idx].category,
        issuedAt: new Date().toISOString(),
    };

    products[idx].certificate = certificate;
    products[idx].updatedAt = new Date().toISOString();
    saveProducts(products);
    return { success: true, certificate };
};

export const revokeCertificate = (productId, producerId) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === productId && p.producerId === producerId);
    if (idx === -1) return { success: false };
    products[idx].certificate = { enabled: false };
    products[idx].updatedAt = new Date().toISOString();
    saveProducts(products);
    return { success: true };
};

// ─── Bulk CSV Upload ──────────────────────────────────────────────────────────
export const bulkUploadCSV = (producerId, csvText) => {
    const lines = csvText.trim().split('\n').filter(l => l.trim());
    if (lines.length < 2) return { success: false, error: 'CSV must have a header row and at least one data row.' };

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, ''));
    const required = ['title', 'price', 'stock'];
    for (const req of required) {
        if (!headers.includes(req)) return { success: false, error: `Missing required column: "${req}"` };
    }

    const results = { success: true, imported: 0, errors: [] };
    for (let i = 1; i < lines.length; i++) {
        const vals = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        const row = {};
        headers.forEach((h, idx) => { row[h] = vals[idx] || ''; });

        const result = addProduct(producerId, {
            title: row.title,
            description: row.description || '',
            category: row.category || 'Raw/Unprocessed',
            subType: row.subtype || row.sub_type || '',
            price: row.price,
            stock: row.stock,
            unit: row.unit || 'kg',
            lowStockThreshold: row.lowstockthreshold || row.low_stock_threshold || 10,
            tags: row.tags || '',
            images: [], variants: [], images360: [], videoData: null, certificate: { enabled: false },
        });

        if (result.success) results.imported++;
        else results.errors.push(`Row ${i}: ${result.error}`);
    }
    return results;
};

export const CSV_TEMPLATE = `title,description,category,price,stock,unit,lowStockThreshold,tags
Fine Wool Batch,Grade A merino wool from Karnataka,Fine Wool,1200,50,kg,10,"merino,grade-a"
Coarse Wool,Natural coarse wool for carpets,Coarse Wool,650,30,kg,5,"carpet,natural"
`;
