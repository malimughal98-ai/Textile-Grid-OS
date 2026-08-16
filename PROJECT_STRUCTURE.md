# THREADOS - Project Structure & Preservation

## ✅ Everything Saved Locally

All code, assets, and configurations are stored in this workspace and preserved between sessions.

### Core Files (DO NOT DELETE)
```
src/
├── App.tsx          (108KB, 1,244 lines) - MAIN APPLICATION
├── main.tsx         - Entry point
├── index.css        - Tailwind v4 styles
└── App.css          - (empty, legacy)

public/
├── favicon.svg      - ThreadOS logo
├── images/
│   ├── factory.jpg  - Generated factory image
│   └── fabrics.jpg  - Generated fabrics image
└── vite.svg         - Vite logo

Configuration:
├── package.json     - Dependencies (React 19, Framer Motion, etc.)
├── vite.config.ts   - Build config
├── tsconfig.json    - TypeScript config
└── index.html       - HTML shell
```

## 🎨 Design System (LOCKED)

**Current UI/UX - DO NOT MODIFY:**
- **Theme:** Dark industrial (#050507 background, #0B0B0F cards)
- **Accent:** Amber #F59E0B (primary actions)
- **Typography:** Instrument Sans + Fragment Mono
- **Borders:** white/5 to white/10 opacity
- **Radius:** 2xl (16px), xl (12px)
- **Layout:** 240px sidebar, top nav 56px

**Components are styled with:**
- Tailwind CSS v4 (preflight included)
- Framer Motion for animations
- Lucide React icons
- No external UI libraries

## 💾 Data Structure

All data is currently MOCK (in-memory):
- `mockLines` - 6 production lines
- `mockOrders` - 6 orders with full lifecycle
- `mockDPPs` - 3 DPPs
- `mockDeadstock` - 6 fabric listings

**Future:** When adding database, use:
```typescript
// Keep existing interfaces
interface Order { ... }
interface DPP { ... }
// Add to these, don't replace
```

## 🔒 Preservation Rules

For all future features:

1. **NEVER overwrite** `src/App.tsx` completely - use `read_file` then `edit_file`
2. **ALWAYS** add new state variables, don't replace existing ones
3. **KEEP** all existing mock data and interfaces
4. **MATCH** existing design tokens (colors, spacing, fonts)
5. **ADD** features as new components/modals, not replacements
6. **PRESERVE** the role-based architecture (factory/buyer/marketplace)

## 📦 Current Features Built

✅ Factory OS Dashboard (live OEE, production lines)
✅ Buyer OS Sourcing Hub
✅ Deadstock Marketplace
✅ DPP Studio with 6-step wizard
✅ ESPR/EU/FR/DE/IT/UK compliance
✅ Order tracking workflow
✅ AI Copilot
✅ Onboarding flow
✅ All modals and interactions

## 🚀 Adding New Features

When you request new features, I will:
1. Read current App.tsx first
2. Add new code via surgical edits
3. Preserve all existing functionality
4. Match current design system exactly
5. Test build before deploying
6. Never delete existing code

## 📥 For Your Team

To access this code:
1. All files are in this workspace
2. Download `src/App.tsx` for full source
3. Run locally: `npm install && npm run dev`
4. Build: `npm run build`
5. Deploy: Uses Vercel (already configured)

**Git Recommendation:**
```bash
git init
git add .
git commit -m "Initial THREADOS build - Factory OS, Buyer OS, DPP Studio"
```

This preserves everything exactly as built.
