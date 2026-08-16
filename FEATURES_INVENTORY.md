# THREADOS - Complete Features Inventory
**Version:** 1.0 - DPP Complete
**Last Updated:** 2024
**File:** src/App.tsx (1,244 lines)

## 🏭 FACTORY OS MODULES

### 1. Command Center Dashboard
- **Location:** factoryView === 'dashboard'
- **Features:**
  - Live OEE gauge (85.3%, updates every 3s)
  - 4 KPI cards: OEE, Output, Active Orders, QC Pass
  - 6 production lines with real-time status
  - Active alerts (needle breakage, maintenance)
  - Today's impact: water saved, CO₂ avoided, waste %
  - Priority orders table

### 2. Production Floor
- **Location:** factoryView === 'production'
- **Features:**
  - 6 interactive line cards (Alpha, Beta, Gamma, Delta, Epsilon, Zeta)
  - Live OEE, output, workers per line
  - Status indicators (running, setup, maintenance)
  - Production workflow visualization (6 stages)
  - Progress bars with targets

### 3. Orders Management
- **Location:** factoryView === 'orders'
- **Features:**
  - Full order list with filters
  - Statuses: rfq, quoted, confirmed, cutting, sewing, qc, packing, shipped
  - Priority levels (urgent, high, medium, low)
  - Progress tracking
  - Click to view order details modal

### 4. DPP Studio ⭐ NEW
- **Location:** factoryView === 'dpp'
- **Features:**
  - DPP gallery (3 examples)
  - **6-Step Wizard:**
    1. Product Identity (GTIN, SKU, batch)
    2. Materials (composition %, origin, recycled)
    3. Manufacturing (facilities, processes)
    4. Environmental (carbon, water, energy, durability)
    5. Compliance (certifications, hazardous substances)
    6. Review & Publish
  - **Country Compliance:**
    - EU ESPR 2024/1781
    - France AGEC (Triman, repairability index)
    - Germany LkSG (Green Button)
    - Italy CAM (Made in Italy)
    - UK (UKCA, Modern Slavery)
  - Auto-prefill based on country
  - Real-time validation
  - QR code generation
  - Blockchain verification ready

### 5. Quality Control
- **Location:** factoryView === 'qc'
- **Status:** Placeholder (UI ready)

### 6. Inventory
- **Location:** factoryView === 'inventory'
- **Status:** Placeholder (UI ready)

### 7. Workforce
- **Location:** factoryView === 'workers'
- **Status:** Placeholder (UI ready)

### 8. Analytics
- **Location:** factoryView === 'analytics'
- **Status:** Placeholder (UI ready)

## 🛍️ BUYER OS MODULES

### 1. Sourcing Hub Dashboard
- **Location:** buyerView === 'dashboard'
- **Features:**
  - 4 KPIs: Active Orders, OTIF Rate, DPPs Verified, Deadstock Saved
  - Interactive supply chain map (Istanbul, Dhaka, Hanoi)
  - Sustainability metrics (carbon, water, recycled %)
  - Orders in production list

### 2. Create RFQ
- **Location:** buyerView === 'sourcing'
- **Features:**
  - Full RFQ form
  - Product details, quantity, target price
  - Materials & certifications
  - Tech pack upload
  - Send to matched factories

### 3. Orders Tracking
- **Location:** buyerView === 'orders'
- **Status:** Uses same order system as factory

### 4. Suppliers
- **Location:** buyerView === 'suppliers'
- **Status:** Placeholder

### 5. Sustainability
- **Location:** buyerView === 'sustainability'
- **Status:** Placeholder

### 6. DPP Vault
- **Location:** buyerView === 'dpp-vault'
- **Status:** Placeholder

### 7. Deadstock
- **Location:** buyerView === 'deadstock'
- **Features:** Same as marketplace

## ♻️ DEADSTOCK HUB

### Marketplace
- **Location:** role === 'marketplace'
- **Features:**
  - 6 fabric listings with images
  - Filters: fiber type, certifications, price
  - Product cards with: seller, location, price/m, qty
  - Certifications badges (GOTS, Oeko-Tex, GRS)
  - Save to favorites
  - Buy / Request sample

## 🤖 SHARED FEATURES

### AI Copilot
- **Trigger:** Sparkles icon top-right
- **Features:**
  - Context-aware (factory vs buyer)
  - Live chat interface
  - Suggested prompts
  - Production diagnostics
  - Deadstock matching

### Onboarding
- **Trigger:** First load
- **Features:**
  - 4-step tour
  - Factory OS preview
  - Buyer OS preview
  - Deadstock preview

### Modals
1. **Order Details:** Full production timeline, environmental data
2. **DPP Viewer:** QR code, materials, carbon/water
3. **RFQ Quick:** (placeholder)
4. **DPP Wizard:** 6-step full form ⭐

## 🎨 DESIGN TOKENS (LOCKED)

```css
Background: #050507
Cards: #0B0B0F
Border: rgba(255,255,255,0.05) to 0.1
Text: white, slate-400, slate-500
Accent: #F59E0B (amber-500)
Success: #10B981 (emerald-500)
Info: #0EA5E9 (sky-500)
```

## 📊 MOCK DATA

All data is in-memory and preserved:
- 6 production lines
- 6 orders
- 3 DPPs
- 6 deadstock items
- Live OEE simulation

## 🔧 TECHNICAL

- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4
- **Animation:** Framer Motion
- **Icons:** Lucide React
- **State:** React useState (no external store)
- **Build:** 457KB JS, 50KB CSS

## 🚫 DO NOT MODIFY

- Color scheme
- Typography
- Layout structure (sidebar, top nav)
- Component styling patterns
- Existing interfaces
- Mock data structure

## ✅ SAFE TO ADD

- New state variables
- New views (add to FactoryView/BuyerView types)
- New modals
- New features within existing views
- Additional mock data
- New pages/routes
