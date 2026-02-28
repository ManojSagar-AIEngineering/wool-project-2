# Dakhni Wool — Design System (DESIGN.md)

## 1. Brand Identity
- **Name:** Dakhni Wool Digital Platform
- **Tagline:** Trace the Thread. Empower the Shepherd.
- **Personality:** Trustworthy, warm, heritage-rooted, modern cooperative

## 2. Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `--primary` | `#5D4037` | Primary actions, headings |
| `--primary-light` | `#8D6E63` | Hover states, borders |
| `--accent` | `#D87D4A` | CTAs, highlights, badges |
| `--success` | `#388E3C` | Status OK, QR verified |
| `--bg-dark` | `#1C1008` | Page background (dark mode) |
| `--bg-card` | `rgba(93,64,55,0.18)` | Glassmorphism card |
| `--bg-light` | `#FAF6F1` | Page background (light mode) |
| `--text-primary` | `#F5EDE4` | Primary text (dark mode) |
| `--text-muted` | `#A89880` | Muted / secondary text |
| `--border` | `rgba(216,125,74,0.25)` | Card borders |

## 3. Typography

| Role | Font | Weight | Size |
|------|------|--------|------|
| Display / Hero | Outfit | 800 | 48–64px |
| Heading H1 | Outfit | 700 | 32–40px |
| Heading H2 | Outfit | 600 | 24–28px |
| Body | Inter | 400 | 16px |
| Caption | Inter | 400 | 13px |
| Button | Inter | 600 | 15px |

## 4. Component Tokens

```css
--radius-sm: 8px;
--radius-md: 16px;
--radius-lg: 24px;
--shadow: 0 8px 32px rgba(0,0,0,0.4);
--blur: blur(16px);
--transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
```

## 5. UI Patterns
- **Cards:** Glassmorphism — `background: rgba(93,64,55,0.18)`, `backdrop-filter: blur(16px)`, `border: 1px solid rgba(216,125,74,0.25)`, `border-radius: 16px`
- **Buttons Primary:** `background: linear-gradient(135deg, #D87D4A, #5D4037)`, white text, rounded 12px, hover scale 1.03
- **Buttons Secondary:** `border: 1px solid #D87D4A`, transparent bg, accent color text
- **Inputs:** Dark bg `rgba(28,16,8,0.6)`, `border: 1px solid rgba(216,125,74,0.3)`, focus ring terracotta
- **Dividers:** Ornamental — thin gold/terracotta line with center icon/knot motif
- **Status Badges:** Pill shape, bg-success/tinted for logged; bg-accent/tinted for pending
- **Animations:** Fade-in + slide-up on mount; hover scale 1.02 on cards; smooth tab transitions

## 6. Design System Notes for Stitch Generation (REQUIRED block — copy into every prompt)

```
DESIGN SYSTEM:
Dark heritage-inspired UI. Background: #1C1008 (very dark brown-black).
Cards: glassmorphism with rgba(93,64,55,0.18) background, backdrop-filter: blur(16px),
border: 1px solid rgba(216,125,74,0.25), border-radius: 16px.
Primary color: #5D4037 (warm brown). Accent: #D87D4A (terracotta orange).
Success: #388E3C (forest green). Text: #F5EDE4 (warm cream).
Fonts: Outfit for headings (bold, display), Inter for body text.
Buttons: gradient from #D87D4A to #5D4037 with white text.
Micro-animations: fade-in + slide-up on mount. Hover: scale 1.02 on cards.
Layout: responsive grid, 2–4 columns, generous padding (24–40px).
Aesthetic: premium, warm, heritage wool cooperative feel.
Top navigation: dark bar with logo "🐑 Dakhni Wool", links: Home Dashboard Marketplace Stories Log Batch.
Language switcher: EN KN MR TE. Dark mode toggle.
```

## 7. Page-Specific Notes

### Home
Hero with large Outfit heading, sheep/wool imagery (warm tones), 3 feature cards (Traceability, Fair Trade, Culture), two CTAs.

### Login
Centered glassmorphism card. Three role-picker buttons (Farmer 🚜, Cooperative 👥, Buyer 🛍). Phone + Password fields, OTP step. Sign-in / Sign-up tabs.

### Dashboard
Top stat cards (Total Batches, Total Weight, Active Farmers). PieChart (Wool Type Distribution). Table (Recent Batches — ID, Type, Weight, Status).

### Log Batch
Form with fields: Wool Type (select), Weight (kg), Location (auto-detect + manual), Description, Photo Upload. QR Code preview section below form.

### Marketplace
Filter bar (Wool Type dropdown, Location search). Grid of listing cards — each with photo, wool type, weight badge, location, "Request to Buy" CTA button.

### Stories
Card grid with farmer photo, name, village, short story quote. Heritage narrative header. Cultural motif divider.

### Batch Details
Traceability timeline (Shearing → Processing → Cooperative → Marketplace). QR code panel. Batch facts sidebar (type, weight, origin, date, farmer name).

### Navbar
Logo left, nav links center, right: language switcher + dark mode toggle + user avatar/role badge.
