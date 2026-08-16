import type { ProductionLine, Order, DPP, DeadstockItem, Factory, RFQ, Quote, PurchaseOrder, SubOrder, PONotification, User } from '../types';

export const mockLines: ProductionLine[] = [
  { id: 'L1', name: 'Line Alpha', status: 'running', oee: 87, output: 342, target: 400, product: 'Organic Tee - Black', workers: 12, uptime: 94 },
  { id: 'L2', name: 'Line Beta', status: 'running', oee: 92, output: 418, target: 450, product: 'Denim Jacket', workers: 15, uptime: 98 },
  { id: 'L3', name: 'Line Gamma', status: 'setup', oee: 0, output: 0, target: 380, product: 'Setup: Linen Dress', workers: 8, uptime: 0 },
  { id: 'L4', name: 'Line Delta', status: 'running', oee: 78, output: 298, target: 400, product: 'Hoodie - Heather', workers: 14, uptime: 89 },
  { id: 'L5', name: 'Line Epsilon', status: 'idle', oee: 0, output: 0, target: 350, product: 'Idle', workers: 0, uptime: 0 },
  { id: 'L6', name: 'Line Zeta', status: 'maintenance', oee: 0, output: 0, target: 400, product: 'Maint: Overlock', workers: 3, uptime: 0 },
];

export const mockOrders: Order[] = [
  { id: 'O1', po: 'PO-8847', buyer: 'Everlane', product: 'Organic Tee', qty: 5000, status: 'sewing', dueDate: '2026-09-28', progress: 68, value: 87500, priority: 'high', factory: 'Dhaka Apparel' },
  { id: 'O2', po: 'PO-8848', buyer: 'Patagonia', product: 'Recycled Fleece', qty: 3200, status: 'cutting', dueDate: '2026-10-15', progress: 34, value: 128000, priority: 'urgent', factory: 'Saigon Garments' },
  { id: 'O3', po: 'PO-8849', buyer: 'Everlane', product: 'Linen Dress', qty: 1800, status: 'confirmed', dueDate: '2026-10-30', progress: 12, value: 68400, priority: 'medium', factory: 'Karachi Textiles' },
  { id: 'O4', po: 'PO-8850', buyer: 'Reformation', product: 'Merino Knit', qty: 1200, status: 'qc', dueDate: '2026-09-20', progress: 91, value: 45600, priority: 'high', factory: 'Dhaka Apparel' },
  { id: 'O5', po: 'PO-8851', buyer: 'Allbirds', product: 'Tencel Tee', qty: 8500, status: 'rfq', dueDate: '2026-11-10', progress: 0, value: 127500, priority: 'low' },
  { id: 'O6', po: 'PO-8852', buyer: 'Pangaia', product: 'Deadstock Hoodie', qty: 2100, status: 'packing', dueDate: '2026-09-18', progress: 97, value: 63000, priority: 'high', factory: 'Saigon Garments' },
];

export const mockDPPs: DPP[] = [
  { id: 'DPP-001', product: 'Organic Cotton Tee', sku: 'OCT-BLK-001', materials: [{ name: 'Organic Cotton', percent: 100, origin: 'Turkey' }], carbon: 2.1, water: 245, status: 'published', qrCode: 'threados.id/dpp/oct001' },
  { id: 'DPP-002', product: 'Recycled Fleece', sku: 'RF-GRY-009', materials: [{ name: 'rPET', percent: 85, origin: 'India' }, { name: 'Organic Cotton', percent: 15, origin: 'Bangladesh' }], carbon: 3.4, water: 412, status: 'verified', qrCode: 'threados.id/dpp/rf009' },
  { id: 'DPP-003', product: 'Linen Dress', sku: 'LD-NAT-018', materials: [{ name: 'European Linen', percent: 100, origin: 'France' }], carbon: 1.8, water: 95, status: 'draft', qrCode: 'threados.id/dpp/ld018' },
];

export const mockDeadstock: DeadstockItem[] = [
  { id: 'DS1', fabric: 'Japanese Selvedge Denim', composition: '100% Cotton', color: 'Indigo', qty: 340, unit: 'meters', price: 18.5, location: 'Portugal', seller: 'Sintra Mills', image: '/images/fabrics.jpg', certifications: ['GOTS', 'Oeko-Tex'], saved: true },
  { id: 'DS2', fabric: 'Organic Cotton Twill', composition: '100% Organic Cotton', color: 'Natural', qty: 1200, unit: 'meters', price: 6.2, location: 'Turkey', seller: 'Izmir Textiles', image: '/images/fabrics.jpg', certifications: ['GOTS'] },
  { id: 'DS3', fabric: 'Deadstock Silk Charmeuse', composition: '100% Silk', color: 'Blush Pink', qty: 85, unit: 'meters', price: 24.0, location: 'Italy', seller: 'Como Silks', image: '/images/fabrics.jpg', certifications: ['Oeko-Tex'], saved: true },
  { id: 'DS4', fabric: 'Recycled Wool Melton', composition: '80% Wool, 20% rPoly', color: 'Charcoal', qty: 560, unit: 'meters', price: 14.75, location: 'UK', seller: 'Huddersfield Wool', image: '/images/fabrics.jpg', certifications: ['GRS'] },
  { id: 'DS5', fabric: 'Linen-Cotton Blend', composition: '55% Linen, 45% Cotton', color: 'Oatmeal', qty: 420, unit: 'meters', price: 9.8, location: 'Lithuania', seller: 'Baltic Linen Co', image: '/images/fabrics.jpg', certifications: ['European Flax'] },
  { id: 'DS6', fabric: 'Tencel Lyocell Jersey', composition: '100% Tencel', color: 'Sage', qty: 680, unit: 'meters', price: 11.2, location: 'Austria', seller: 'Lenzing Partner', image: '/images/fabrics.jpg', certifications: ['FSC', 'Oeko-Tex'] },
];

export const mockFactories: Factory[] = [
  { id: 'F-T1-001', name: 'Dhaka Apparel Ltd', country: 'Bangladesh', countryCode: 'BD', city: 'Dhaka', address: 'EPZ, Savar, Dhaka', tier: 1, type: 'Cut & Sew', hsCodes: ['6109', '6110', '6203', '6204'], workers: 2450, certifications: ['WRAP', 'BSCI', 'Oeko-Tex', 'GOTS'], complianceScore: 92, status: 'green', lat: 23.8103, lng: 90.4125, children: ['F-T2-001', 'F-T2-002'], importDutyEU: 0, importDutyUK: 0, products: ['T-Shirts', 'Hoodies', 'Jeans'], capabilities: ['Cut & Sew', 'Print', 'Embroidery'], lastAudit: '2026-08-15' },
  { id: 'F-T1-002', name: 'Saigon Garments Co', country: 'Vietnam', countryCode: 'VN', city: 'Ho Chi Minh', address: 'Tan Thuan EPZ', tier: 1, type: 'Full Package', hsCodes: ['6104', '6105', '6205', '6206'], workers: 1800, certifications: ['SA8000', 'ISO 14001', 'Higg'], complianceScore: 88, status: 'green', lat: 10.7769, lng: 106.7009, children: ['F-T2-003', 'F-T2-004'], importDutyEU: 0, importDutyUK: 2.5, products: ['Activewear', 'Outerwear'], capabilities: ['Full Package', 'Dyeing', 'Printing'], lastAudit: '2026-08-10' },
  { id: 'F-T1-003', name: 'Karachi Textiles', country: 'Pakistan', countryCode: 'PK', city: 'Karachi', address: 'S.I.T.E Area', tier: 1, type: 'Woven', hsCodes: ['6203', '6204', '6205'], workers: 3200, certifications: ['GOTS', 'Fair Trade'], complianceScore: 76, status: 'yellow', lat: 24.8607, lng: 67.0011, children: ['F-T2-005'], importDutyEU: 0, importDutyUK: 0, products: ['Shirts', 'Trousers', 'Jackets'], capabilities: ['Woven', 'Dyeing', 'Finishing'], lastAudit: '2026-07-20', issues: ['Water treatment upgrade needed'] },
  { id: 'F-T2-001', name: 'Jamuna Denim', country: 'Bangladesh', countryCode: 'BD', city: 'Narayanganj', address: 'Madanganj', tier: 2, type: 'Fabric Mill', hsCodes: ['5208', '5209'], workers: 800, certifications: ['Oeko-Tex', 'BCI'], complianceScore: 85, status: 'green', lat: 23.6238, lng: 90.5000, parentId: 'F-T1-001', children: ['F-T3-001'], importDutyEU: 0, importDutyUK: 0, products: ['Denim', 'Twill'], capabilities: ['Weaving', 'Dyeing'], lastAudit: '2026-08-05' },
  { id: 'F-T2-002', name: 'Bengal Knit', country: 'Bangladesh', countryCode: 'BD', city: 'Gazipur', address: 'Tongi', tier: 2, type: 'Knit Fabric', hsCodes: ['6006', '6101'], workers: 650, certifications: ['GOTS', 'Oeko-Tex'], complianceScore: 90, status: 'green', lat: 23.9999, lng: 90.4203, parentId: 'F-T1-001', children: ['F-T3-002'], importDutyEU: 0, importDutyUK: 0, products: ['Jersey', 'Rib', 'Fleece'], capabilities: ['Knitting', 'Dyeing'], lastAudit: '2026-08-08' },
  { id: 'F-T2-003', name: 'Vietnam Textile JSC', country: 'Vietnam', countryCode: 'VN', city: 'Hanoi', address: 'Long Bien', tier: 2, type: 'Fabric Mill', hsCodes: ['5407', '5408'], workers: 1200, certifications: ['ISO 14001', 'Higg'], complianceScore: 82, status: 'yellow', lat: 21.0285, lng: 105.8542, parentId: 'F-T1-002', children: ['F-T3-003'], importDutyEU: 0, importDutyUK: 2.5, products: ['Synthetic', 'Blends'], capabilities: ['Weaving', 'Dyeing', 'Finishing'], lastAudit: '2026-06-15', issues: ['Energy audit pending'] },
  { id: 'F-T2-004', name: 'Lahore Fabric', country: 'Pakistan', countryCode: 'PK', city: 'Lahore', address: 'Ferozepur Road', tier: 2, type: 'Woven Fabric', hsCodes: ['5208', '5512'], workers: 950, certifications: ['GOTS'], complianceScore: 78, status: 'yellow', lat: 31.5204, lng: 74.3587, parentId: 'F-T1-003', children: ['F-T3-004'], importDutyEU: 0, importDutyUK: 0, products: ['Cotton Woven', 'Poly-Cotton'], capabilities: ['Weaving', 'Dyeing'], lastAudit: '2026-05-20', issues: ['Fire safety audit required'] },
  { id: 'F-T2-005', name: 'Karachi Fabric', country: 'Pakistan', countryCode: 'PK', city: 'Karachi', address: 'Landhi', tier: 2, type: 'Knit Fabric', hsCodes: ['6006'], workers: 1100, certifications: ['Fair Trade'], complianceScore: 74, status: 'yellow', lat: 24.8607, lng: 67.0011, parentId: 'F-T1-003', children: ['F-T3-005'], importDutyEU: 0, importDutyUK: 0, products: ['Knit Fabric'], capabilities: ['Knitting', 'Dyeing'], lastAudit: '2026-04-15', issues: ['Child labor policy review'] },
  { id: 'F-T3-001', name: 'Saigon Yarn', country: 'Vietnam', countryCode: 'VN', city: 'Bien Hoa', address: 'Lot A', tier: 3, type: 'Yarn Spinner', hsCodes: ['5205', '5206'], workers: 400, certifications: ['ISO 9001', 'Oeko-Tex'], complianceScore: 89, status: 'green', lat: 10.9500, lng: 106.8200, parentId: 'F-T2-001', children: ['F-T4-001'], importDutyEU: 0, importDutyUK: 2.5, products: ['Ring Spun', 'Open End'], capabilities: ['Spinning'], lastAudit: '2026-08-12' },
  { id: 'F-T3-002', name: 'Faisalabad Spinning', country: 'Pakistan', countryCode: 'PK', city: 'Faisalabad', address: 'Sargodha Road', tier: 3, type: 'Yarn Spinner', hsCodes: ['5205'], workers: 550, certifications: ['GOTS'], complianceScore: 81, status: 'yellow', lat: 31.4180, lng: 73.0790, parentId: 'F-T2-002', children: ['F-T4-002'], importDutyEU: 0, importDutyUK: 0, products: ['Organic Yarn', 'Combed Yarn'], capabilities: ['Spinning', 'Gassing'], lastAudit: '2026-06-01' },
  { id: 'F-T3-003', name: 'Gazipur Yarn', country: 'Bangladesh', countryCode: 'BD', city: 'Gazipur', address: 'Tongi', tier: 3, type: 'Yarn Spinner', hsCodes: ['5509'], workers: 380, certifications: ['BCI', 'Oeko-Tex'], complianceScore: 84, status: 'green', lat: 23.9999, lng: 90.4203, parentId: 'F-T2-003', children: ['F-T4-003'], importDutyEU: 0, importDutyUK: 0, products: ['Synthetic Yarn'], capabilities: ['Spinning', 'Texturing'], lastAudit: '2026-07-01' },
  { id: 'F-T3-004', name: 'Narayanganj Spinners', country: 'Bangladesh', countryCode: 'BD', city: 'Narayanganj', address: 'Madanganj', tier: 3, type: 'Yarn Spinner', hsCodes: ['5205'], workers: 290, certifications: [], complianceScore: 54, status: 'red', lat: 23.6238, lng: 90.5000, parentId: 'F-T2-004', children: ['F-T4-004'], importDutyEU: 0, importDutyUK: 0, products: ['Carded Yarn'], capabilities: ['Spinning'], lastAudit: '2026-01-20', issues: ['No certifications', 'Child labor risk', 'Unregistered facility'] },
  { id: 'F-T4-001', name: 'Punjab Cotton', country: 'Pakistan', countryCode: 'PK', city: 'Multan', address: 'Bahawalpur Road', tier: 4, type: 'Raw Cotton', hsCodes: ['5201', '5203'], workers: 120, certifications: ['BCI'], complianceScore: 72, status: 'yellow', lat: 30.1575, lng: 71.5249, parentId: 'F-T3-002', children: [], importDutyEU: 0, importDutyUK: 0, products: ['Raw Cotton', 'Cotton Waste'], capabilities: ['Ginning', 'Trading'], lastAudit: '2026-03-10', issues: ['Water treatment needed'] },
  { id: 'F-T4-002', name: 'Sindh Farms', country: 'Pakistan', countryCode: 'PK', city: 'Hyderabad', address: 'Sindh', tier: 4, type: 'Raw Cotton', hsCodes: ['5201'], workers: 85, certifications: ['Organic'], complianceScore: 88, status: 'green', lat: 25.3960, lng: 68.3578, parentId: 'F-T3-002', children: [], importDutyEU: 0, importDutyUK: 0, products: ['Organic Cotton', 'Conventional Cotton'], capabilities: ['Farming', 'Ginning'], lastAudit: '2026-07-15' },
  { id: 'F-T4-003', name: 'Mekong Cotton', country: 'Vietnam', countryCode: 'VN', city: 'Can Tho', address: 'Mekong Delta', tier: 4, type: 'Raw Cotton', hsCodes: ['5201'], workers: 200, certifications: ['BCI'], complianceScore: 91, status: 'green', lat: 10.0452, lng: 105.7469, parentId: 'F-T3-003', children: [], importDutyEU: 0, importDutyUK: 2.5, products: ['BCI Cotton', 'Organic Cotton'], capabilities: ['Farming', 'Ginning'], lastAudit: '2026-08-20' },
  { id: 'F-T4-004', name: 'Uzbek Import Trading', country: 'Uzbekistan', countryCode: 'UZ', city: 'Tashkent', address: 'Port Area', tier: 4, type: 'Importer', hsCodes: ['5201', '5203'], workers: 45, certifications: [], complianceScore: 61, status: 'yellow', lat: 22.3569, lng: 91.7832, parentId: 'F-T3-003', children: [], importDutyEU: 0, importDutyUK: 0, products: ['Imported Cotton'], capabilities: ['Import', 'Trading'], lastAudit: '2026-01-10', issues: ['Uzbek cotton - forced labor concerns'] },
];

export const mockUsers: User[] = [
  { id: 'U1', name: 'Alice Kim', email: 'alice@textilegrid.com', role: 'buyer', company: 'Everlane', avatar: 'AK' },
  { id: 'U2', name: 'Rafiq Hossain', email: 'rafiq@dhakaapparel.com', role: 'factory', company: 'Dhaka Apparel Ltd', avatar: 'RH' },
  { id: 'U3', name: 'Sarah Chen', email: 'sarah@textilegrid.com', role: 'buyer', company: 'Patagonia', avatar: 'SC' },
  { id: 'U4', name: 'Minh Nguyen', email: 'minh@saigongarments.com', role: 'factory', company: 'Saigon Garments Co', avatar: 'MN' },
  { id: 'U5', name: 'Investor Demo', email: 'demo@textilegrid.com', role: 'investor', company: 'Y Combinator', avatar: 'YC' },
];

export const mockRFQs: RFQ[] = [
  {
    id: 'RFQ-2026-001', title: 'Q2 Organic Cotton T-Shirts', buyer: 'Everlane', product: 'Organic Cotton T-Shirt', category: 'Apparel',
    qty: 5000, targetPrice: 17.50, deliveryDate: '2026-10-15', hsCode: '6109',
    certifications: ['GOTS', 'Oeko-Tex', 'Fair Trade'], materials: ['100% Organic Cotton'],
    status: 'awarded', sentDate: '2026-08-05', deadline: '2026-08-12',
    invitedFactories: ['F-T1-001', 'F-T1-002', 'F-T1-003'],
    techPack: 'techpack_oct_v2.pdf', colorStandards: ['Pantone 19-4052', 'Pantone 15-0343'], sizeSet: true, paymentTerms: 'Net 60', incoterm: 'FOB'
  },
  {
    id: 'RFQ-2026-002', title: 'Recycled Fleece Hoodies', buyer: 'Patagonia', product: 'Recycled Fleece Hoodie', category: 'Apparel',
    qty: 3200, targetPrice: 40.00, deliveryDate: '2026-10-30', hsCode: '6110',
    certifications: ['GRS', 'Oeko-Tex', 'Higg'], materials: ['85% rPET', '15% Organic Cotton'],
    status: 'quoting', sentDate: '2026-08-10', deadline: '2026-08-17',
    invitedFactories: ['F-T1-001', 'F-T1-002'], techPack: 'techpack_fleece_v1.pdf'
  },
  {
    id: 'RFQ-2026-003', title: 'European Linen Dresses', buyer: 'Reformation', product: 'Linen Dress', category: 'Apparel',
    qty: 1800, targetPrice: 38.50, deliveryDate: '2026-10-30', hsCode: '6204',
    certifications: ['European Flax', 'Oeko-Tex'], materials: ['100% European Linen'],
    status: 'sent', sentDate: '2026-08-12', deadline: '2026-08-19',
    invitedFactories: ['F-T1-001']
  },
];

export const mockQuotes: Quote[] = [
  {
    id: 'Q-001', rfqId: 'RFQ-2026-001', factoryId: 'F-T1-001', factoryName: 'Dhaka Apparel Ltd', factoryCountry: 'Bangladesh',
    unitPrice: 16.80, totalPrice: 84000, deliveryWeeks: 6, sampleLeadTime: 2, moq: 3000,
    status: 'accepted', submittedAt: '2026-08-08', validUntil: '2026-08-15',
    notes: 'Includes GOTS certified organic cotton. Can provide full traceability.',
    complianceDocs: ['GOTS', 'BSCI', 'WRAP'], dppIncluded: true,
    subChain: { tier2: ['F-T2-001', 'F-T2-002'], tier3: ['F-T3-001', 'F-T3-002'], tier4: ['F-T4-001'], dppCompleteness: 94, eprRiskScore: 'low', missingCerts: [], chainComplianceAvg: 87 }
  },
  {
    id: 'Q-002', rfqId: 'RFQ-2026-001', factoryId: 'F-T1-002', factoryName: 'Saigon Garments Co', factoryCountry: 'Vietnam',
    unitPrice: 18.20, totalPrice: 91000, deliveryWeeks: 5, sampleLeadTime: 1, moq: 2000,
    status: 'rejected', submittedAt: '2026-08-09', validUntil: '2026-08-16',
    notes: 'Higher price but faster delivery. EVFTA duty free.',
    complianceDocs: ['SA8000', 'ISO 14001'], dppIncluded: true,
    subChain: { tier2: ['F-T2-003', 'F-T2-004'], tier3: ['F-T3-003'], tier4: ['F-T4-002', 'F-T4-003'], dppCompleteness: 78, eprRiskScore: 'medium', missingCerts: ['Oeko-Tex'], chainComplianceAvg: 76 }
  },
  {
    id: 'Q-003', rfqId: 'RFQ-2026-001', factoryId: 'F-T1-003', factoryName: 'Karachi Textiles', factoryCountry: 'Pakistan',
    unitPrice: 15.50, totalPrice: 77500, deliveryWeeks: 7, sampleLeadTime: 3, moq: 4000,
    status: 'expired', submittedAt: '2026-08-07', validUntil: '2026-08-14',
    notes: 'Lowest price but longer lead time. GOTS certified.',
    complianceDocs: ['GOTS', 'Fair Trade'], dppIncluded: false,
    subChain: { tier2: ['F-T2-005'], tier3: ['F-T3-004'], tier4: ['F-T4-004'], dppCompleteness: 45, eprRiskScore: 'high', missingCerts: ['BSCI', 'WRAP', 'Oeko-Tex'], chainComplianceAvg: 61 }
  },
  {
    id: 'Q-004', rfqId: 'RFQ-2026-002', factoryId: 'F-T1-002', factoryName: 'Saigon Garments Co', factoryCountry: 'Vietnam',
    unitPrice: 39.50, totalPrice: 126400, deliveryWeeks: 5, sampleLeadTime: 2, moq: 1500,
    status: 'submitted', submittedAt: '2026-08-11', validUntil: '2026-08-18',
    notes: 'GRS certified recycled fleece. Full DPP available.',
    complianceDocs: ['GRS', 'Oeko-Tex', 'Higg'], dppIncluded: true,
    subChain: { tier2: ['F-T2-003', 'F-T2-004'], tier3: ['F-T3-003'], tier4: ['F-T4-002'], dppCompleteness: 88, eprRiskScore: 'low', missingCerts: [], chainComplianceAvg: 84 }
  },
  {
    id: 'Q-005', rfqId: 'RFQ-2026-002', factoryId: 'F-T1-001', factoryName: 'Dhaka Apparel Ltd', factoryCountry: 'Bangladesh',
    unitPrice: 41.00, totalPrice: 131200, deliveryWeeks: 6, sampleLeadTime: 2, moq: 2000,
    status: 'submitted', submittedAt: '2026-08-12', validUntil: '2026-08-19',
    notes: 'Can source rPET locally. DPP in progress.',
    complianceDocs: ['WRAP', 'BSCI'], dppIncluded: false,
    subChain: { tier2: ['F-T2-001', 'F-T2-002'], tier3: ['F-T3-001', 'F-T3-002'], tier4: ['F-T4-001'], dppCompleteness: 62, eprRiskScore: 'medium', missingCerts: ['WRAP'], chainComplianceAvg: 79 }
  },
];

export const mockPurchaseOrders: PurchaseOrder[] = [
  {
    id: 'PO-2026-001', poNumber: 'PO-2026-001', buyer: 'Everlane', supplierId: 'F-T1-001', supplierName: 'Dhaka Apparel Ltd',
    product: 'Organic Cotton Tee', qty: 5000, unitPrice: 16.80, totalValue: 84000, currency: 'USD',
    incoterm: 'FOB', paymentTerms: 'Net 60', deliveryDate: '2026-10-15', orderDate: '2026-08-15',
    status: 'in_production', dppStatus: 'published', complianceStatus: 'approved',
    subOrders: [
      { id: 'SO-001', tier: 2, supplierName: 'Jamuna Denim', supplierId: 'F-T2-001', product: 'Cotton Fabric', qty: 5200, status: 'delivered', complianceScore: 85, dppLinked: true },
      { id: 'SO-002', tier: 2, supplierName: 'Bengal Knit', supplierId: 'F-T2-002', product: 'Knit Fabric', qty: 5100, status: 'in_production', complianceScore: 90, dppLinked: true },
      { id: 'SO-003', tier: 3, supplierName: 'Saigon Yarn', supplierId: 'F-T3-001', product: 'Cotton Yarn', qty: 1800, status: 'delivered', complianceScore: 89, dppLinked: true },
      { id: 'SO-004', tier: 4, supplierName: 'Punjab Cotton', supplierId: 'F-T4-001', product: 'Raw Cotton', qty: 1500, status: 'delivered', complianceScore: 72, dppLinked: true },
    ],
    notifications: [
      { id: 'N-001', poId: 'PO-2026-001', type: 'compliance', message: 'Tier 2 supplier DPP linked successfully', severity: 'low', createdAt: '2026-08-20', read: true, actionRequired: false },
      { id: 'N-002', poId: 'PO-2026-001', type: 'delay', message: 'Production ahead of schedule by 2 days', severity: 'low', createdAt: '2026-09-05', read: true, actionRequired: false },
    ]
  },
  {
    id: 'PO-2026-002', poNumber: 'PO-2026-002', buyer: 'Patagonia', supplierId: 'F-T1-002', supplierName: 'Saigon Garments Co',
    product: 'Recycled Fleece Hoodie', qty: 3200, unitPrice: 39.50, totalValue: 126400, currency: 'USD',
    incoterm: 'CIF', paymentTerms: 'Net 45', deliveryDate: '2026-10-30', orderDate: '2026-08-18',
    status: 'acknowledged', dppStatus: 'verified', complianceStatus: 'approved',
    subOrders: [
      { id: 'SO-005', tier: 2, supplierName: 'Vietnam Textile JSC', supplierId: 'F-T2-003', product: 'rPET Fabric', qty: 3400, status: 'pending', complianceScore: 82, dppLinked: true },
      { id: 'SO-006', tier: 3, supplierName: 'Gazipur Yarn', supplierId: 'F-T3-003', product: 'Synthetic Yarn', qty: 1200, status: 'pending', complianceScore: 84, dppLinked: true },
    ],
    notifications: [
      { id: 'N-003', poId: 'PO-2026-002', type: 'compliance', message: 'DPP verification in progress - 2 Tier 3 suppliers pending', severity: 'medium', createdAt: '2026-08-22', read: false, actionRequired: true },
    ]
  },
  {
    id: 'PO-2026-003', poNumber: 'PO-2026-003', buyer: 'Reformation', supplierId: 'F-T1-003', supplierName: 'Karachi Textiles',
    product: 'Linen Dress', qty: 1800, unitPrice: 38.50, totalValue: 69300, currency: 'USD',
    incoterm: 'FOB', paymentTerms: 'Net 30', deliveryDate: '2026-11-05', orderDate: '2026-08-20',
    status: 'draft', dppStatus: 'missing', complianceStatus: 'flagged',
    subOrders: [
      { id: 'SO-007', tier: 2, supplierName: 'Lahore Fabric', supplierId: 'F-T2-004', product: 'Linen Fabric', qty: 1900, status: 'pending', complianceScore: 78, dppLinked: false },
      { id: 'SO-008', tier: 3, supplierName: 'Narayanganj Spinners', supplierId: 'F-T3-004', product: 'Linen Yarn', qty: 700, status: 'pending', complianceScore: 54, dppLinked: false },
    ],
    notifications: [
      { id: 'N-004', poId: 'PO-2026-003', type: 'compliance', message: 'Tier 2 supplier missing GOTS certification', severity: 'high', createdAt: '2026-08-21', read: false, actionRequired: true },
      { id: 'N-005', poId: 'PO-2026-003', type: 'delay', message: 'Delivery delayed by 2 days - approved', severity: 'low', createdAt: '2026-08-25', read: true, actionRequired: false },
    ]
  },
];
