// ============================================================
// TEXTILE GRID — Landing Cost Calculator & Trade Data Engine
// Calculates: Product + Shipping + Insurance + Duty + VAT + EPR + Handling
// ============================================================

export interface CostBreakdown {
  productCost: number;
  shippingCost: number;
  insurance: number;
  importDuty: number;
  importDutyAmount: number;
  vat: number;
  eprTax: number;
  handlingFee: number;
  totalLanded: number;
  currency: string;
  perUnit: number;
}

export interface EprBreakdown {
  packagingWeight: number;
  packagingCost: number;
  textileWeight: number;
  textileCost: number;
  trimWeight: number;
  trimCost: number;
  endOfLifeCost: number;
  recyclingCredit: number;
  totalEpr: number;
  eprPerUnit: number;
  materialNotes: string[];
  savingsTips: string[];
}

export interface TradeAgreement {
  name: string;
  code: string;
  dutyRate: number;
  vatRate: number;
  eprRate: number;
  notes: string;
}

export interface CountryTradeData {
  countryCode: string;
  countryName: string;
  region: 'EU' | 'UK' | 'US' | 'Other';
  hsChapter52: TradeAgreement;
  hsChapter61: TradeAgreement;
  hsChapter62: TradeAgreement;
  shippingBase: number;
  shippingDays: number;
}

export interface EprRate {
  packaging: number; // $ per kg of packaging
  textile: number;   // $ per kg of textile waste
  label: string;
}

export interface MaterialOption {
  id: string;
  name: string;
  weightG: number;       // grams per unit
  eprMultiplier: number; // 1.0 = standard, 0.5 = recycled (less EPR), 1.5 = synthetic (more)
  recyclable: boolean;
  costPerUnit: number;   // extra cost per unit
  category: 'fabric' | 'trim' | 'packaging' | 'label';
}

export interface CostConfig {
  materials: string[];        // selected material IDs
  trims: string[];            // selected trim IDs
  packaging: string;          // selected packaging ID
  includeRecycling: boolean;  // opt-in for recycling program
  targetMarket: 'EU' | 'UK' | 'US' | 'Other';
  targetCountry: string;
  quantity: number;
  unitPrice: number;
  hsCode: string;
  countryCode: string;
}

// ==================== MATERIAL OPTIONS ====================
export const materialOptions: MaterialOption[] = [
  // FABRICS
  { id: 'organic-cotton', name: 'Organic Cotton', weightG: 180, eprMultiplier: 0.8, recyclable: true, costPerUnit: 0.50, category: 'fabric' },
  { id: 'recycled-poly', name: 'Recycled Polyester', weightG: 160, eprMultiplier: 0.6, recyclable: true, costPerUnit: 0.30, category: 'fabric' },
  { id: 'virgin-poly', name: 'Virgin Polyester', weightG: 160, eprMultiplier: 1.4, recyclable: false, costPerUnit: 0.00, category: 'fabric' },
  { id: 'linen', name: 'Linen', weightG: 200, eprMultiplier: 0.7, recyclable: true, costPerUnit: 0.80, category: 'fabric' },
  { id: 'tencel', name: 'Tencel / Lyocell', weightG: 170, eprMultiplier: 0.7, recyclable: true, costPerUnit: 0.60, category: 'fabric' },
  { id: 'wool', name: 'Wool', weightG: 220, eprMultiplier: 0.9, recyclable: true, costPerUnit: 1.20, category: 'fabric' },
  { id: 'silk', name: 'Silk', weightG: 100, eprMultiplier: 0.8, recyclable: true, costPerUnit: 2.00, category: 'fabric' },
  { id: 'hemp', name: 'Hemp', weightG: 190, eprMultiplier: 0.6, recyclable: true, costPerUnit: 0.40, category: 'fabric' },
  { id: 'deadstock', name: 'Deadstock Fabric', weightG: 180, eprMultiplier: 0.5, recyclable: true, costPerUnit: -0.20, category: 'fabric' },
  // TRIMS
  { id: 'zip-ykk', name: 'YKK Metal Zip', weightG: 15, eprMultiplier: 1.2, recyclable: true, costPerUnit: 0.35, category: 'trim' },
  { id: 'zip-plastic', name: 'Plastic Zip', weightG: 8, eprMultiplier: 1.5, recyclable: false, costPerUnit: 0.15, category: 'trim' },
  { id: 'button-metal', name: 'Metal Buttons (2x)', weightG: 10, eprMultiplier: 1.0, recyclable: true, costPerUnit: 0.20, category: 'trim' },
  { id: 'button-coconut', name: 'Coconut Buttons (2x)', weightG: 6, eprMultiplier: 0.5, recyclable: true, costPerUnit: 0.25, category: 'trim' },
  { id: 'button-plastic', name: 'Plastic Buttons (2x)', weightG: 4, eprMultiplier: 1.5, recyclable: false, costPerUnit: 0.05, category: 'trim' },
  { id: 'drawstring-cotton', name: 'Cotton Drawstring', weightG: 5, eprMultiplier: 0.6, recyclable: true, costPerUnit: 0.10, category: 'trim' },
  { id: 'drawstring-poly', name: 'Polyester Drawstring', weightG: 4, eprMultiplier: 1.4, recyclable: false, costPerUnit: 0.05, category: 'trim' },
  { id: 'elastic-waist', name: 'Elastic Waistband', weightG: 12, eprMultiplier: 1.3, recyclable: false, costPerUnit: 0.15, category: 'trim' },
  { id: 'rivets', name: 'Metal Rivets (2x)', weightG: 8, eprMultiplier: 1.0, recyclable: true, costPerUnit: 0.12, category: 'trim' },
  { id: 'patch-woven', name: 'Woven Label Patch', weightG: 3, eprMultiplier: 0.8, recyclable: true, costPerUnit: 0.08, category: 'trim' },
  { id: 'patch-printed', name: 'Printed Label', weightG: 2, eprMultiplier: 1.0, recyclable: true, costPerUnit: 0.05, category: 'trim' },
  { id: 'tag-hang', name: 'Hang Tag + String', weightG: 5, eprMultiplier: 1.2, recyclable: false, costPerUnit: 0.10, category: 'trim' },
  { id: 'tag-seed', name: 'Seed Paper Tag', weightG: 4, eprMultiplier: 0.3, recyclable: true, costPerUnit: 0.20, category: 'trim' },
  // PACKAGING
  { id: 'polybag-standard', name: 'Standard Polybag', weightG: 8, eprMultiplier: 1.5, recyclable: false, costPerUnit: 0.08, category: 'packaging' },
  { id: 'polybag-recycled', name: 'Recycled Polybag', weightG: 8, eprMultiplier: 1.0, recyclable: true, costPerUnit: 0.12, category: 'packaging' },
  { id: 'paper-tissue', name: 'Tissue Paper Wrap', weightG: 5, eprMultiplier: 0.6, recyclable: true, costPerUnit: 0.06, category: 'packaging' },
  { id: 'box-cardboard', name: 'Cardboard Box', weightG: 120, eprMultiplier: 0.8, recyclable: true, costPerUnit: 0.45, category: 'packaging' },
  { id: 'box-none', name: 'No Individual Box', weightG: 0, eprMultiplier: 0, recyclable: true, costPerUnit: -0.15, category: 'packaging' },
];

export const defaultCostConfig: CostConfig = {
  materials: ['organic-cotton'],
  trims: ['zip-ykk', 'button-metal', 'patch-woven', 'tag-hang'],
  packaging: 'polybag-standard',
  includeRecycling: false,
  targetMarket: 'EU',
  targetCountry: 'DE',
  quantity: 5000,
  unitPrice: 12.5,
  hsCode: '6109',
  countryCode: 'BD',
};

// ==================== TRADE AGREEMENTS DATA ====================

export const tradeData: Record<string, CountryTradeData> = {
  BD: {
    countryCode: 'BD', countryName: 'Bangladesh', region: 'EU',
    hsChapter52: { name: 'EBA (Everything But Arms)', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'LDC duty-free access to EU' },
    hsChapter61: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Full duty-free for LDCs' },
    hsChapter62: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Full duty-free for LDCs' },
    shippingBase: 85, shippingDays: 28,
  },
  PK: {
    countryCode: 'PK', countryName: 'Pakistan', region: 'EU',
    hsChapter52: { name: 'GSP+', code: 'GSP+', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP+ concession — duty-free to EU' },
    hsChapter61: { name: 'GSP+', code: 'GSP+', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP+ concession — duty-free to EU' },
    hsChapter62: { name: 'GSP+', code: 'GSP+', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP+ concession — duty-free to EU' },
    shippingBase: 90, shippingDays: 32,
  },
  VN: {
    countryCode: 'VN', countryName: 'Vietnam', region: 'EU',
    hsChapter52: { name: 'EVFTA', code: 'EVFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU-Vietnam FTA — duty-free' },
    hsChapter61: { name: 'EVFTA', code: 'EVFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU-Vietnam FTA — duty-free' },
    hsChapter62: { name: 'EVFTA', code: 'EVFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU-Vietnam FTA — duty-free' },
    shippingBase: 95, shippingDays: 30,
  },
  IN: {
    countryCode: 'IN', countryName: 'India', region: 'EU',
    hsChapter52: { name: 'Standard GSP', code: 'GSP', dutyRate: 2.7, vatRate: 0, eprRate: 0.15, notes: 'GSP reduced rate on cotton' },
    hsChapter61: { name: 'Standard GSP', code: 'GSP', dutyRate: 9.6, vatRate: 0, eprRate: 0.15, notes: 'GSP rate on knit apparel' },
    hsChapter62: { name: 'Standard GSP', code: 'GSP', dutyRate: 9.6, vatRate: 0, eprRate: 0.15, notes: 'GSP rate on woven apparel' },
    shippingBase: 100, shippingDays: 24,
  },
  LK: {
    countryCode: 'LK', countryName: 'Sri Lanka', region: 'EU',
    hsChapter52: { name: 'GSP', code: 'GSP', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP duty-free for cotton' },
    hsChapter61: { name: 'GSP', code: 'GSP', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP duty-free for knit apparel' },
    hsChapter62: { name: 'GSP', code: 'GSP', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP duty-free for woven apparel' },
    shippingBase: 88, shippingDays: 26,
  },
  ID: {
    countryCode: 'ID', countryName: 'Indonesia', region: 'EU',
    hsChapter52: { name: 'Standard GSP', code: 'GSP', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP duty-free on cotton' },
    hsChapter61: { name: 'Standard GSP', code: 'GSP', dutyRate: 9.6, vatRate: 0, eprRate: 0.15, notes: 'Standard GSP rate on knit apparel' },
    hsChapter62: { name: 'Standard GSP', code: 'GSP', dutyRate: 9.6, vatRate: 0, eprRate: 0.15, notes: 'Standard GSP rate on woven apparel' },
    shippingBase: 92, shippingDays: 28,
  },
  TR: {
    countryCode: 'TR', countryName: 'Turkey', region: 'EU',
    hsChapter52: { name: 'EU Customs Union', code: 'EUCU', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Full customs union — no duty to EU' },
    hsChapter61: { name: 'EU Customs Union', code: 'EUCU', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Full customs union — no duty to EU' },
    hsChapter62: { name: 'EU Customs Union', code: 'EUCU', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Full customs union — no duty to EU' },
    shippingBase: 45, shippingDays: 10,
  },
  CN: {
    countryCode: 'CN', countryName: 'China', region: 'EU',
    hsChapter52: { name: 'MFN Standard', code: 'MFN', dutyRate: 4.0, vatRate: 0, eprRate: 0.15, notes: 'Most Favoured Nation rate' },
    hsChapter61: { name: 'MFN Standard', code: 'MFN', dutyRate: 11.5, vatRate: 0, eprRate: 0.15, notes: 'Standard MFN duty on knit apparel' },
    hsChapter62: { name: 'MFN Standard', code: 'MFN', dutyRate: 11.5, vatRate: 0, eprRate: 0.15, notes: 'Standard MFN duty on woven apparel' },
    shippingBase: 75, shippingDays: 22,
  },
  PT: {
    countryCode: 'PT', countryName: 'Portugal', region: 'EU',
    hsChapter52: { name: 'EU Single Market', code: 'EU', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'No customs within EU' },
    hsChapter61: { name: 'EU Single Market', code: 'EU', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'No customs within EU' },
    hsChapter62: { name: 'EU Single Market', code: 'EU', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'No customs within EU' },
    shippingBase: 15, shippingDays: 3,
  },
  ET: {
    countryCode: 'ET', countryName: 'Ethiopia', region: 'EU',
    hsChapter52: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Everything But Arms — duty-free' },
    hsChapter61: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'LDC duty-free access' },
    hsChapter62: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'LDC duty-free access' },
    shippingBase: 110, shippingDays: 35,
  },
  KH: {
    countryCode: 'KH', countryName: 'Cambodia', region: 'EU',
    hsChapter52: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Everything But Arms — duty-free' },
    hsChapter61: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'LDC duty-free access' },
    hsChapter62: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'LDC duty-free access' },
    shippingBase: 92, shippingDays: 28,
  },
  TN: {
    countryCode: 'TN', countryName: 'Tunisia', region: 'EU',
    hsChapter52: { name: 'EU-Tunisia AA', code: 'EUTN', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    hsChapter61: { name: 'EU-Tunisia AA', code: 'EUTN', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    hsChapter62: { name: 'EU-Tunisia AA', code: 'EUTN', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    shippingBase: 55, shippingDays: 14,
  },
  MA: {
    countryCode: 'MA', countryName: 'Morocco', region: 'EU',
    hsChapter52: { name: 'EU-Morocco AA', code: 'EUMO', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    hsChapter61: { name: 'EU-Morocco AA', code: 'EUMO', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    hsChapter62: { name: 'EU-Morocco AA', code: 'EUMO', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    shippingBase: 50, shippingDays: 12,
  },
  HN: {
    countryCode: 'HN', countryName: 'Honduras', region: 'US',
    hsChapter52: { name: 'CAFTA-DR', code: 'CAFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Central America FTA — duty-free' },
    hsChapter61: { name: 'CAFTA-DR', code: 'CAFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Central America FTA — duty-free' },
    hsChapter62: { name: 'CAFTA-DR', code: 'CAFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Central America FTA — duty-free' },
    shippingBase: 40, shippingDays: 12,
  },
  GT: {
    countryCode: 'GT', countryName: 'Guatemala', region: 'US',
    hsChapter52: { name: 'CAFTA-DR', code: 'CAFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Central America FTA — duty-free' },
    hsChapter61: { name: 'CAFTA-DR', code: 'CAFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Central America FTA — duty-free' },
    hsChapter62: { name: 'CAFTA-DR', code: 'CAFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Central America FTA — duty-free' },
    shippingBase: 42, shippingDays: 14,
  },
  MM: {
    countryCode: 'MM', countryName: 'Myanmar', region: 'EU',
    hsChapter52: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Everything But Arms — duty-free' },
    hsChapter61: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'LDC duty-free access' },
    hsChapter62: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'LDC duty-free access' },
    shippingBase: 88, shippingDays: 28,
  },
  NP: {
    countryCode: 'NP', countryName: 'Nepal', region: 'EU',
    hsChapter52: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Everything But Arms — duty-free' },
    hsChapter61: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'LDC duty-free access' },
    hsChapter62: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'LDC duty-free access' },
    shippingBase: 95, shippingDays: 30,
  },
  KE: {
    countryCode: 'KE', countryName: 'Kenya', region: 'EU',
    hsChapter52: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'ACP/Economic Partnership — duty-free' },
    hsChapter61: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'ACP duty-free access' },
    hsChapter62: { name: 'EBA', code: 'EBA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'ACP duty-free access' },
    shippingBase: 105, shippingDays: 32,
  },
  PH: {
    countryCode: 'PH', countryName: 'Philippines', region: 'EU',
    hsChapter52: { name: 'GSP+', code: 'GSP+', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP+ concession — duty-free to EU' },
    hsChapter61: { name: 'GSP+', code: 'GSP+', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP+ concession — duty-free to EU' },
    hsChapter62: { name: 'GSP+', code: 'GSP+', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'GSP+ concession — duty-free to EU' },
    shippingBase: 98, shippingDays: 30,
  },
  EG: {
    countryCode: 'EG', countryName: 'Egypt', region: 'EU',
    hsChapter52: { name: 'EU-Egypt AA', code: 'EUEG', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    hsChapter61: { name: 'EU-Egypt AA', code: 'EUEG', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    hsChapter62: { name: 'EU-Egypt AA', code: 'EUEG', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    shippingBase: 48, shippingDays: 10,
  },
  JO: {
    countryCode: 'JO', countryName: 'Jordan', region: 'EU',
    hsChapter52: { name: 'EU-Jordan AA', code: 'EUJO', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    hsChapter61: { name: 'EU-Jordan AA', code: 'EUJO', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    hsChapter62: { name: 'EU-Jordan AA', code: 'EUJO', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'EU Association Agreement — duty-free' },
    shippingBase: 52, shippingDays: 14,
  },
  MX: {
    countryCode: 'MX', countryName: 'Mexico', region: 'US',
    hsChapter52: { name: 'USMCA', code: 'USMCA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'USMCA (ex-NAFTA) — duty-free to US' },
    hsChapter61: { name: 'USMCA', code: 'USMCA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'USMCA — duty-free to US' },
    hsChapter62: { name: 'USMCA', code: 'USMCA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'USMCA — duty-free to US' },
    shippingBase: 35, shippingDays: 8,
  },
  PE: {
    countryCode: 'PE', countryName: 'Peru', region: 'US',
    hsChapter52: { name: 'US-Peru TPA', code: 'USPE', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Peru Trade Promotion — duty-free' },
    hsChapter61: { name: 'US-Peru TPA', code: 'USPE', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Peru TPA — duty-free' },
    hsChapter62: { name: 'US-Peru TPA', code: 'USPE', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Peru TPA — duty-free' },
    shippingBase: 65, shippingDays: 18,
  },
  DO: {
    countryCode: 'DO', countryName: 'Dominican Republic', region: 'US',
    hsChapter52: { name: 'CAFTA-DR', code: 'CAFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Central America FTA — duty-free' },
    hsChapter61: { name: 'CAFTA-DR', code: 'CAFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Central America FTA — duty-free' },
    hsChapter62: { name: 'CAFTA-DR', code: 'CAFTA', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Central America FTA — duty-free' },
    shippingBase: 38, shippingDays: 10,
  },
  KR: {
    countryCode: 'KR', countryName: 'South Korea', region: 'US',
    hsChapter52: { name: 'KORUS', code: 'KORUS', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Korea-US FTA — duty-free' },
    hsChapter61: { name: 'KORUS', code: 'KORUS', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Korea-US FTA — duty-free' },
    hsChapter62: { name: 'KORUS', code: 'KORUS', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'Korea-US FTA — duty-free' },
    shippingBase: 70, shippingDays: 20,
  },
  CO: {
    countryCode: 'CO', countryName: 'Colombia', region: 'US',
    hsChapter52: { name: 'US-Colombia TPA', code: 'USCO', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Colombia Trade Promotion — duty-free' },
    hsChapter61: { name: 'US-Colombia TPA', code: 'USCO', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Colombia TPA — duty-free' },
    hsChapter62: { name: 'US-Colombia TPA', code: 'USCO', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'US-Colombia TPA — duty-free' },
    shippingBase: 60, shippingDays: 16,
  },
  BR: {
    countryCode: 'BR', countryName: 'Brazil', region: 'Other',
    hsChapter52: { name: 'Standard MFN', code: 'MFN', dutyRate: 4.0, vatRate: 0, eprRate: 0.15, notes: 'Standard WTO MFN rate' },
    hsChapter61: { name: 'Standard MFN', code: 'MFN', dutyRate: 11.5, vatRate: 0, eprRate: 0.15, notes: 'Standard MFN duty' },
    hsChapter62: { name: 'Standard MFN', code: 'MFN', dutyRate: 11.5, vatRate: 0, eprRate: 0.15, notes: 'Standard MFN duty' },
    shippingBase: 72, shippingDays: 21,
  },
  TH: {
    countryCode: 'TH', countryName: 'Thailand', region: 'Other',
    hsChapter52: { name: 'Standard MFN', code: 'MFN', dutyRate: 4.0, vatRate: 0, eprRate: 0.15, notes: 'Standard WTO MFN rate' },
    hsChapter61: { name: 'Standard MFN', code: 'MFN', dutyRate: 11.5, vatRate: 0, eprRate: 0.15, notes: 'Standard MFN duty' },
    hsChapter62: { name: 'Standard MFN', code: 'MFN', dutyRate: 11.5, vatRate: 0, eprRate: 0.15, notes: 'Standard MFN duty' },
    shippingBase: 82, shippingDays: 24,
  },
  GB: {
    countryCode: 'GB', countryName: 'United Kingdom', region: 'UK',
    hsChapter52: { name: 'DCTS', code: 'DCTS', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'UK Developing Countries Trading Scheme' },
    hsChapter61: { name: 'DCTS', code: 'DCTS', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'UK DCTS — duty-free' },
    hsChapter62: { name: 'DCTS', code: 'DCTS', dutyRate: 0, vatRate: 0, eprRate: 0.15, notes: 'UK DCTS — duty-free' },
    shippingBase: 20, shippingDays: 3,
  },
};

// ==================== EPR RATES (per kg of packaging) ====================

export const eprRates: Record<string, EprRate> = {
  EU:    { packaging: 0.80, textile: 0.15, label: 'EU EPR (PPWR 2024)' },
  FR:    { packaging: 1.20, textile: 0.25, label: 'France Triman + AGEC' },
  DE:    { packaging: 1.50, textile: 0.30, label: 'Germany VerpackG + LkSG' },
  IT:    { packaging: 0.90, textile: 0.18, label: 'Italy CONAI' },
  NL:    { packaging: 0.85, textile: 0.16, label: 'Netherlands Afvalfonds' },
  ES:    { packaging: 0.95, textile: 0.17, label: 'Spain Ecoembes' },
  UK:    { packaging: 0.50, textile: 0.10, label: 'UK EPR (2026)' },
  US:    { packaging: 0.30, textile: 0.05, label: 'US State EPR (varies)' },
  Other: { packaging: 0.20, textile: 0.03, label: 'No EPR scheme' },
};

// ==================== EPR CALCULATOR ====================

export function calculateEPR(config: CostConfig): EprBreakdown {
  const { materials, trims, packaging, includeRecycling, targetMarket, targetCountry, quantity } = config;

  const epr = eprRates[targetCountry] || eprRates[targetMarket] || eprRates['Other'];

  // Fabric materials
  let fabricWeightG = 0;
  let fabricEprCost = 0;
  const materialNotes: string[] = [];
  const savingsTips: string[] = [];

  for (const matId of materials) {
    const mat = materialOptions.find(m => m.id === matId);
    if (mat && mat.category === 'fabric') {
      fabricWeightG += mat.weightG;
      const fabricKg = (mat.weightG * quantity) / 1000;
      const cost = fabricKg * epr.textile * mat.eprMultiplier;
      fabricEprCost += cost;
      if (mat.eprMultiplier > 1.0) {
        materialNotes.push(`${mat.name}: +${(((mat.eprMultiplier - 1) * 100) ?? 0).toFixed(0)}% EPR surcharge`);
      }
      if (mat.eprMultiplier < 0.8 && !mat.recyclable) {
        savingsTips.push(`Switch to ${mat.name} to save $${(((cost * (1 - mat.eprMultiplier)) / quantity) ?? 0).toFixed(2)}/unit on EPR`);
      }
    }
  }

  // Trims
  let trimWeightG = 0;
  let trimEprCost = 0;
  for (const trimId of trims) {
    const trim = materialOptions.find(m => m.id === trimId);
    if (trim && trim.category === 'trim') {
      trimWeightG += trim.weightG;
      const trimKg = (trim.weightG * quantity) / 1000;
      const cost = trimKg * epr.textile * trim.eprMultiplier * 1.5; // trims have higher disposal cost
      trimEprCost += cost;
      if (trim.eprMultiplier > 1.2) {
        materialNotes.push(`${trim.name}: high EPR impact due to material`);
      }
    }
  }

  // Packaging
  let packagingWeightG = 0;
  let packagingEprCost = 0;
  const pack = materialOptions.find(m => m.id === packaging);
  if (pack) {
    packagingWeightG = pack.weightG;
    const packKg = (pack.weightG * quantity) / 1000;
    packagingEprCost = packKg * epr.packaging * pack.eprMultiplier;
  }

  // End of life cost (disposal if not recycling)
  const totalWeightKg = ((fabricWeightG + trimWeightG + packagingWeightG) * quantity) / 1000;
  let endOfLifeCost = 0;
  let recyclingCredit = 0;

  if (includeRecycling) {
    // Recycling program: get credit for recyclable materials
    const recyclableWeightKg = ((fabricWeightG + trimWeightG) * quantity) / 1000;
    recyclingCredit = recyclableWeightKg * 0.30; // $0.30/kg credit
    endOfLifeCost = totalWeightKg * 0.10; // minimal disposal fee
  } else {
    // No recycling: full disposal cost
    endOfLifeCost = totalWeightKg * 0.45; // $0.45/kg disposal
  }

  const totalEpr = packagingEprCost + fabricEprCost + trimEprCost + endOfLifeCost - recyclingCredit;

  // Add recycling tips
  if (!includeRecycling && materials.some(m => ['organic-cotton', 'recycled-poly', 'linen', 'hemp', 'deadstock'].includes(m))) {
    savingsTips.push(`Enable recycling program to save $${((recyclingCredit / quantity) ?? 0).toFixed(2)}/unit and reduce disposal costs`);
  }
  if (trims.includes('zip-plastic') && !trims.includes('zip-ykk')) {
    savingsTips.push(`Switch to metal zips to reduce EPR by 20% and improve recyclability`);
  }
  if (trims.includes('button-plastic') && !trims.includes('button-coconut')) {
    savingsTips.push(`Coconut buttons reduce EPR by 67% vs plastic — save $${((0.05 * quantity / 1000 * epr.textile) ?? 0).toFixed(2)}/unit`);
  }
  if (packaging === 'polybag-standard' && !packaging.includes('recycled')) {
    savingsTips.push(`Switch to recycled polybag to reduce packaging EPR by 33%`);
  }
  if (materials.includes('virgin-poly') && materials.includes('organic-cotton')) {
    savingsTips.push(`Replace virgin polyester with recycled to save $${((0.40 * quantity / 1000 * epr.textile) ?? 0).toFixed(2)}/unit on EPR`);
  }

  return {
    packagingWeight: packagingWeightG,
    packagingCost: packagingEprCost,
    textileWeight: fabricWeightG,
    textileCost: fabricEprCost,
    trimWeight: trimWeightG,
    trimCost: trimEprCost,
    endOfLifeCost,
    recyclingCredit,
    totalEpr,
    eprPerUnit: totalEpr / quantity,
    materialNotes,
    savingsTips,
  };
}

// ==================== HELPERS ====================

function getHsChapter(hsCode: string): 'hsChapter52' | 'hsChapter61' | 'hsChapter62' {
  const chapter = hsCode.substring(0, 2);
  if (chapter === '52') return 'hsChapter52';
  if (chapter === '61') return 'hsChapter61';
  if (chapter === '62') return 'hsChapter62';
  if (chapter === '63') return 'hsChapter62';
  if (chapter === '64') return 'hsChapter62';
  return 'hsChapter61';
}

function getEprScheme(countryCode: string, targetMarket: string): { rate: number; label: string } {
  const country = tradeData[countryCode];
  if (!country) return { rate: 0, label: 'No EPR data' };

  if (targetMarket === 'FR' || targetMarket === 'DE' || targetMarket === 'IT' ||
      targetMarket === 'NL' || targetMarket === 'ES' || targetMarket === 'PL' ||
      targetMarket === 'BE' || targetMarket === 'AT') {
    const epr = eprRates[targetMarket] || eprRates['EU'];
    return { rate: epr.packaging, label: epr.label };
  }
  if (targetMarket === 'EU') {
    const epr = eprRates['EU'];
    return { rate: epr.packaging, label: epr.label };
  }
  if (targetMarket === 'UK') {
    const epr = eprRates['UK'];
    return { rate: epr.packaging, label: epr.label };
  }
  if (targetMarket === 'US') {
    const epr = eprRates['US'];
    return { rate: epr.packaging, label: epr.label };
  }
  const epr = eprRates['Other'];
  return { rate: epr.packaging, label: epr.label };
}

// ==================== MAIN CALCULATOR ====================

export function calculateLandingCost(params: {
  countryCode: string;
  hsCode: string;
  unitPrice: number;
  quantity: number;
  targetMarket: 'EU' | 'UK' | 'US' | 'Other';
  targetCountry?: string;
  cmbPerUnit?: number;
  weightKgPerUnit?: number;
}): CostBreakdown & { tradeAgreement: TradeAgreement; eprScheme: { rate: number; label: string }; shippingDays: number } {
  const { countryCode, hsCode, unitPrice, quantity, targetMarket, targetCountry, cmbPerUnit = 0.002, weightKgPerUnit = 0.25 } = params;

  const country = tradeData[countryCode];
  if (!country) {
    return {
      productCost: unitPrice * quantity,
      shippingCost: 0, insurance: 0, importDuty: 0, importDutyAmount: 0,
      vat: 0, eprTax: 0, handlingFee: 0, totalLanded: unitPrice * quantity,
      currency: 'USD', perUnit: unitPrice,
      tradeAgreement: { name: 'Unknown', code: 'UNK', dutyRate: 0, vatRate: 0, eprRate: 0, notes: 'No trade data available' },
      eprScheme: { rate: 0, label: 'Unknown' },
      shippingDays: 0,
    };
  }

  const chapter = getHsChapter(hsCode);
  const agreement = country[chapter];

  const productCost = unitPrice * quantity;
  const totalCbm = cmbPerUnit * quantity;
  const shippingCost = country.shippingBase * totalCbm;
  const cifValue = productCost + shippingCost;
  const insurance = cifValue * 0.005;
  const dutyBase = cifValue + insurance;
  const importDutyAmount = dutyBase * (agreement.dutyRate / 100);
  const vatBase = dutyBase + importDutyAmount;
  const vatRate = targetMarket === 'EU' ? 0.20 : targetMarket === 'UK' ? 0.20 : targetMarket === 'US' ? 0 : 0;
  const vat = vatBase * vatRate;
  const eprScheme = getEprScheme(countryCode, targetCountry || targetMarket);
  const totalWeightKg = weightKgPerUnit * quantity;
  const eprTax = totalWeightKg * eprScheme.rate;
  const handlingFee = 250 + (quantity > 5000 ? 150 : 0) + (quantity > 10000 ? 200 : 0);
  const totalLanded = productCost + shippingCost + insurance + importDutyAmount + vat + eprTax + handlingFee;

  return {
    productCost,
    shippingCost,
    insurance,
    importDuty: agreement.dutyRate,
    importDutyAmount,
    vat,
    eprTax,
    handlingFee,
    totalLanded,
    currency: 'USD',
    perUnit: totalLanded / quantity,
    tradeAgreement: agreement,
    eprScheme,
    shippingDays: country.shippingDays,
  };
}

// ==================== TOTAL COST WITH MATERIALS ====================

export function calculateTotalCost(config: CostConfig): {
  landingCost: CostBreakdown & { tradeAgreement: TradeAgreement; eprScheme: { rate: number; label: string }; shippingDays: number };
  eprBreakdown: EprBreakdown;
  materialCost: number;
  materialCostPerUnit: number;
  grandTotal: number;
  grandTotalPerUnit: number;
  savings: number;
} {
  const { unitPrice, quantity, countryCode, hsCode, targetMarket, targetCountry } = config;

  const landingCost = calculateLandingCost({
    countryCode,
    hsCode,
    unitPrice,
    quantity,
    targetMarket,
    targetCountry,
  });

  const eprBreakdown = calculateEPR(config);

  // Material cost adjustments
  let materialCost = 0;
  for (const id of config.materials) {
    const mat = materialOptions.find(m => m.id === id);
    if (mat) materialCost += mat.costPerUnit * quantity;
  }
  for (const id of config.trims) {
    const trim = materialOptions.find(m => m.id === id);
    if (trim) materialCost += trim.costPerUnit * quantity;
  }
  const pack = materialOptions.find(m => m.id === config.packaging);
  if (pack) materialCost += pack.costPerUnit * quantity;

  const materialCostPerUnit = materialCost / quantity;
  const grandTotal = landingCost.totalLanded + eprBreakdown.totalEpr + materialCost;
  const grandTotalPerUnit = grandTotal / quantity;

  // Calculate savings vs default config
  const defaultEpr = calculateEPR(defaultCostConfig);
  const savings = defaultEpr.totalEpr - eprBreakdown.totalEpr;

  return {
    landingCost,
    eprBreakdown,
    materialCost,
    materialCostPerUnit,
    grandTotal,
    grandTotalPerUnit,
    savings,
  };
}

// ==================== FORMATTERS ====================

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value);
}

export function formatCurrencyCompact(value: number): string {
  if (value >= 1000000) return `$${((value / 1000000) ?? 0).toFixed(1)}M`;
  if (value >= 1000) return `$${((value / 1000) ?? 0).toFixed(1)}k`;
  return `$${(value ?? 0).toFixed(2)}`;
}

// ==================== COMPARISON ENGINE ====================

export function compareSuppliers(params: {
  suppliers: { countryCode: string; hsCode: string; unitPrice: number; factoryName: string; factoryId: string }[];
  quantity: number;
  targetMarket: 'EU' | 'UK' | 'US' | 'Other';
  targetCountry?: string;
}): Array<ReturnType<typeof calculateLandingCost> & { factoryName: string; factoryId: string; savingsVsHighest: number }> {
  const { suppliers, quantity, targetMarket, targetCountry } = params;

  const results = suppliers.map(s => ({
    ...calculateLandingCost({
      countryCode: s.countryCode,
      hsCode: s.hsCode,
      unitPrice: s.unitPrice,
      quantity,
      targetMarket,
      targetCountry,
    }),
    factoryName: s.factoryName,
    factoryId: s.factoryId,
    savingsVsHighest: 0,
  }));

  const highest = Math.max(...results.map(r => r.totalLanded));

  return results.map(r => ({
    ...r,
    savingsVsHighest: highest - r.totalLanded,
  })).sort((a, b) => a.totalLanded - b.totalLanded);
}

// ==================== TRADE AGREEMENT INFO ====================

export const tradeAgreementInfo: Record<string, { fullName: string; description: string; countries: string[] }> = {
  EBA: {
    fullName: 'Everything But Arms (EBA)',
    description: 'EU unilateral preference granting duty-free, quota-free access to all products except arms and ammunition for Least Developed Countries.',
    countries: ['Bangladesh', 'Cambodia', 'Myanmar', 'Laos', 'Nepal', 'Ethiopia', 'Kenya', 'Rwanda', 'Uganda', 'Tanzania'],
  },
  GSP: {
    fullName: 'Generalized Scheme of Preferences (GSP)',
    description: 'EU tariff reduction for developing countries. Standard GSP reduces MFN duties by approximately 3.5 percentage points.',
    countries: ['India', 'Indonesia', 'Thailand', 'Brazil', 'Egypt', 'Vietnam (until EVFTA)'],
  },
  'GSP+': {
    fullName: 'GSP+ (Special Incentive Arrangement)',
    description: 'Full duty suspension for vulnerable developing countries that ratify and implement 27 international conventions on human rights, labor rights, environmental protection, and good governance.',
    countries: ['Pakistan', 'Philippines', 'Sri Lanka', 'Ukraine', 'Georgia', 'Moldova'],
  },
  EVFTA: {
    fullName: 'EU-Vietnam Free Trade Agreement',
    description: 'Bilateral FTA eliminating 99% of tariffs between EU and Vietnam. Full duty elimination on textile and apparel.',
    countries: ['Vietnam'],
  },
  EUCU: {
    fullName: 'EU-Turkey Customs Union',
    description: 'Complete customs union eliminating all customs duties and quantitative restrictions on industrial goods between EU and Turkey.',
    countries: ['Turkey'],
  },
  CAFTA: {
    fullName: 'CAFTA-DR (Dominican Republic-Central America FTA)',
    description: 'US FTA with Central America and Dominican Republic eliminating duties on textile and apparel made with US or regional yarn and fabric.',
    countries: ['Honduras', 'Guatemala', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Dominican Republic'],
  },
  USMCA: {
    fullName: 'US-Mexico-Canada Agreement (USMCA)',
    description: 'Trilateral FTA replacing NAFTA. Duty-free on textile and apparel meeting yarn-forward rules of origin.',
    countries: ['Mexico', 'Canada'],
  },
  KORUS: {
    fullName: 'Korea-US Free Trade Agreement',
    description: 'Bilateral FTA eliminating duties on textile and apparel. Phase-out completed in 2026.',
    countries: ['South Korea'],
  },
  DCTS: {
    fullName: 'UK Developing Countries Trading Scheme',
    description: 'UK post-Brexit preference scheme replacing EU GSP. Simplified rules of origin and duty-free access for LDCs and lower-income countries.',
    countries: ['Bangladesh', 'Cambodia', 'Myanmar', 'Nepal', 'Laos', 'Pakistan', 'Sri Lanka', 'India (partial)'],
  },
  MFN: {
    fullName: 'Most Favoured Nation (Standard WTO)',
    description: 'Standard WTO tariff rates applied to countries without preferential trade agreements. No special concessions.',
    countries: ['China', 'Brazil', 'Thailand', 'Russia', 'South Africa'],
  },
};
