// ============================================================
// TEXTILE GRID — Comprehensive Factory Profile Data
// All dates updated to 2026 August onwards
// ============================================================

export interface FactoryProfile {
  id: string;
  name: string;
  legalName: string;
  dba: string;
  ogsId: string;
  slug: string;
  founded: number;
  website: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  countryCode: string;
  region: string;
  lat: number;
  lng: number;
  timezone: string;
  nearestPort: string;
  portDistance: number;
  tier: 1 | 2 | 3 | 4;
  facilityType: string;
  parentId?: string;
  children: string[];
  ownership: string;
  groupName: string;
  isOEM: boolean;
  isODM: boolean;
  isCMT: boolean;
  isSubcontractor: boolean;
  subcontractorTo: string[];
  productionLines: number;
  sewingMachines: number;
  cuttingTables: number;
  printingMachines: number;
  embroideryHeads: number;
  washingMachines: number;
  finishingMachines: number;
  monthlyCapacity: number;
  annualCapacity: number;
  utilizationRate: number;
  peakSeason: string;
  offPeakSeason: string;
  shiftCount: number;
  workingHours: string;
  overtimePolicy: string;
  contactPerson: {
    name: string;
    title: string;
    email: string;
    phone: string;
    mobile: string;
    whatsapp: string;
    wechat: string;
    linkedIn: string;
    languages: string[];
  };
  secondaryContacts: { name: string; title: string; email: string; phone: string }[];
  certifications: {
    name: string;
    standard: string;
    certifier: string;
    certNumber: string;
    issueDate: string;
    expiryDate: string;
    status: 'valid' | 'expired' | 'pending' | 'suspended';
    auditDate: string;
    nextAuditDate: string;
    score: number;
    scope: string;
  }[];
  compliance: {
    overallScore: number;
    laborScore: number;
    environmentScore: number;
    healthSafetyScore: number;
    ethicsScore: number;
    managementScore: number;
    lastAuditDate: string;
    auditType: string;
    auditor: string;
    nextAuditDate: string;
    auditFrequency: string;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    status: 'compliant' | 'conditional' | 'non-compliant' | 'suspended';
    nonConformities: {
      id: string;
      category: string;
      severity: 'minor' | 'major' | 'critical';
      description: string;
      date: string;
      status: 'open' | 'closed' | 'in-progress';
      evidence: string;
    }[];
    correctiveActions: {
      id: string;
      description: string;
      owner: string;
      dueDate: string;
      status: 'open' | 'completed' | 'overdue';
      closureDate: string;
    }[];
    previousAuditScores: { date: string; score: number; type: string }[];
  };
  products: string[];
  productCategories: string[];
  productSubCategories: string[];
  hsCodes: string[];
  specialties: string[];
  moq: number;
  leadTimeDays: number;
  sampleLeadTimeDays: number;
  sampleCost: number;
  priceRange: string;
  paymentTerms: string[];
  incoterms: string[];
  customers: {
    brandName: string;
    relationshipType: 'direct' | 'indirect' | 'former';
    productType: string;
    volume: string;
    years: number;
    status: 'active' | 'inactive';
  }[];
  supplyChain: {
    tier1Suppliers: { name: string; type: string; relationship: string; share: number }[];
    tier2Suppliers: { name: string; type: string; relationship: string; share: number }[];
    tier3Suppliers: { name: string; type: string; relationship: string; share: number }[];
    tier4Suppliers: { name: string; type: string; relationship: string; share: number }[];
    rawMaterialSources: { material: string; country: string; supplier: string; traceable: boolean }[];
    subContractors: { name: string; type: string; capacity: number; oversight: string }[];
  };
  environmental: {
    waterUsagePerUnit: number;
    recycledWaterPercent: number;
    energyPerUnit: number;
    renewableEnergyPercent: number;
    carbonFootprint: { scope1: number; scope2: number; scope3: number; total: number };
    wasteGenerated: number;
    wasteRecycled: number;
    wasteLandfill: number;
    chemicalManagement: string[];
    restrictedSubstances: string[];
    airEmissions: { co2: number; nox: number; sox: number; particulates: number };
    noiseLevel: number;
    effluentTreatment: string;
    effluentQuality: string;
    environmentalCertifications: string[];
    sustainabilityGoals: string[];
    yearEnvironmentalTarget: string;
  };
  social: {
    livingWagePercent: number;
    averageWage: number;
    minimumAge: number;
    demographics: { age: string; count: number; percent: number }[];
    tenureDistribution: { years: string; count: number; percent: number }[];
    educationLevel: { level: string; count: number; percent: number }[];
    unionStatus: string;
    workerCommittee: boolean;
    grievanceMechanism: { count: number; resolved: number; avgResolutionDays: number };
    trainingHours: number;
    trainingPrograms: string[];
    turnoverRate: number;
    absenteeismRate: number;
    benefits: { maternityLeave: boolean; paternityLeave: boolean; childcare: boolean; healthInsurance: boolean; accidentInsurance: boolean; pension: boolean; meals: boolean; transport: boolean; housing: boolean };
    fireDrills: number;
    firstAidStations: number;
    oshaCompliance: boolean;
    workerSatisfaction: number;
    workerVoiceSurvey: { date: string; participation: number; score: number; topConcerns: string[] };
  };
  materials: {
    mainFabric: string;
    fabricSuppliers: { name: string; country: string; type: string; certified: boolean }[];
    recycledPercent: number;
    organicPercent: number;
    traceablePercent: number;
    traceabilitySystem: string;
    chemicalList: string[];
    dyeTypes: string[];
    finishTypes: string[];
    packagingMaterials: string[];
    packagingSuppliers: string[];
  };
  dpp: {
    dppId: string;
    status: 'active' | 'draft' | 'pending';
    completeness: number;
    dataPoints: number;
    lastUpdated: string;
    eprRegistered: boolean;
    eprScheme: string;
    eprNumber: string;
    qrCode: string;
    blockchainVerified: boolean;
    dataSharing: string[];
    euTaxonomy: boolean;
    esprCompliant: boolean;
    dueDiligence: string;
  };
  trade: {
    exportMarkets: string[];
    domesticPercent: number;
    nearestPort: string;
    portDistance: number;
    logisticsProvider: string;
    customsBroker: string;
    incoterms: string[];
    containerType: string;
    avgContainerLoad: number;
    shippingTimeEU: number;
    shippingTimeUK: number;
    shippingTimeUS: number;
    shippingTimeOther: number;
    tradeAgreements: string[];
    importDutyEU: number;
    importDutyUK: number;
    importDutyUS: number;
  };
  financial: {
    revenue: number;
    creditRating: string;
    bankReferences: string[];
    insurance: string[];
    paymentTermsAccepted: string[];
    preferredPayment: string;
    taxId: string;
    vatNumber: string;
    registrationNumber: string;
  };
  machinery: { brand: string; type: string; model: string; year: number; count: number; status: string }[];
  rd: {
    designTeamSize: number;
    patternMaking: boolean;
    sampleRoom: boolean;
    threeDSampling: boolean;
    digitalPrinting: boolean;
    laserCutting: boolean;
    automationLevel: number;
    innovationAwards: string[];
  };
  issues: { id: string; type: string; severity: string; description: string; date: string; status: string; resolution: string; responsible: string; dueDate: string }[];
  importDutyEU: number;
  importDutyUK: number;
  importDutyUS: number;
  products: string[];
  capabilities: string[];
  lastAudit: string;
  workers: number;
  complianceScore: number;
  status: 'green' | 'yellow' | 'red';
}

export const factoryProfiles: Record<string, FactoryProfile> = {
  'F-T1-001': {
    id: 'F-T1-001', name: 'Dhaka Apparel Ltd', legalName: 'Dhaka Apparel Limited', dba: 'Dhaka Apparel',
    ogsId: 'BD202600001', slug: 'dhaka-apparel-ltd', founded: 2012, website: 'https://dhakaapparel.com', phone: '+880-2-988XXXX', email: 'info@dhakaapparel.com',
    address: 'EPZ, Savar, Dhaka', city: 'Dhaka', state: 'Dhaka Division', postalCode: '1340', country: 'Bangladesh', countryCode: 'BD', region: 'South Asia',
    lat: 23.8103, lng: 90.4125, timezone: 'Asia/Dhaka', nearestPort: 'Chittagong', portDistance: 260,
    tier: 1, facilityType: 'Cut & Sew Factory', parentId: undefined, children: ['F-T2-001', 'F-T2-002'],
    ownership: 'Private Limited', groupName: 'Dhaka Group', isOEM: true, isODM: false, isCMT: true, isSubcontractor: false, subcontractorTo: [],
    productionLines: 12, sewingMachines: 450, cuttingTables: 24, printingMachines: 8, embroideryHeads: 48, washingMachines: 6, finishingMachines: 18,
    monthlyCapacity: 350000, annualCapacity: 4200000, utilizationRate: 85, peakSeason: 'Aug-Dec', offPeakSeason: 'Jan-Mar', shiftCount: 2, workingHours: '8h/day', overtimePolicy: 'Voluntary, max 12h/week',
    contactPerson: { name: 'Mohammed Rahman', title: 'Managing Director', email: 'm.rahman@dhakaapparel.com', phone: '+880-2-988XXXX', mobile: '+880-171-XXXXXXX', whatsapp: '+880-171-XXXXXXX', wechat: 'rahman_dal', linkedIn: 'linkedin.com/in/mrahman-dal', languages: ['English', 'Bengali'] },
    secondaryContacts: [
      { name: 'Fatima Khan', title: 'Production Manager', email: 'f.khan@dhakaapparel.com', phone: '+880-2-988XXXX' },
      { name: 'Ali Hassan', title: 'Quality Manager', email: 'a.hassan@dhakaapparel.com', phone: '+880-2-988XXXX' },
      { name: 'Sarah Chen', title: 'Compliance Officer', email: 's.chen@dhakaapparel.com', phone: '+880-2-988XXXX' },
      { name: 'David Park', title: 'Sustainability Lead', email: 'd.park@dhakaapparel.com', phone: '+880-2-988XXXX' },
    ],
    certifications: [
      { name: 'GOTS', standard: 'Global Organic Textile Standard v6.0', certifier: 'Control Union', certNumber: 'CU-885743-BD', issueDate: '2026-10-15', expiryDate: '2027-10-14', status: 'valid', auditDate: '2026-10-10', nextAuditDate: '2027-10-10', score: 92, scope: 'Processing, manufacturing, trading of organic textile products' },
      { name: 'BSCI', standard: 'Business Social Compliance Initiative', certifier: 'SGS', certNumber: 'SGS-BSCI-2026-001', issueDate: '2026-09-20', expiryDate: '2027-09-19', status: 'valid', auditDate: '2026-09-15', nextAuditDate: '2027-09-15', score: 88, scope: 'Full facility social compliance audit' },
      { name: 'WRAP', standard: 'Worldwide Responsible Accredited Production', certifier: 'BV', certNumber: 'BV-WRAP-2026-015', issueDate: '2026-10-01', expiryDate: '2027-09-30', status: 'valid', auditDate: '2026-09-25', nextAuditDate: '2027-09-25', score: 90, scope: '12 principles of WRAP' },
      { name: 'Oeko-Tex', standard: 'STANDARD 100 by OEKO-TEX', certifier: 'Hohenstein', certNumber: 'HT-2026-002', issueDate: '2026-09-10', expiryDate: '2027-09-09', status: 'valid', auditDate: '2026-09-05', nextAuditDate: '2027-09-05', score: 95, scope: 'Product safety testing for harmful substances' },
      { name: 'Higg Index', standard: 'SAC Higg FEM 4.0', certifier: 'Sustainable Apparel Coalition', certNumber: 'HIGG-2026-003', issueDate: '2026-11-01', expiryDate: '2027-10-31', status: 'valid', auditDate: '2026-10-20', nextAuditDate: '2027-10-20', score: 78, scope: 'Environmental facility module' },
      { name: 'SA8000', standard: 'Social Accountability International', certifier: 'SGS', certNumber: 'SGS-SA8000-2026-045', issueDate: '2026-08-01', expiryDate: '2029-07-31', status: 'valid', auditDate: '2026-07-20', nextAuditDate: '2029-07-20', score: 85, scope: 'Social management system certification' },
      { name: 'ISO 14001', standard: 'Environmental Management System', certifier: 'TUV', certNumber: 'TUV-ISO14001-2026-078', issueDate: '2026-09-15', expiryDate: '2029-09-14', status: 'valid', auditDate: '2026-09-10', nextAuditDate: '2029-09-10', score: 82, scope: 'Environmental management system' },
    ],
    compliance: {
      overallScore: 92, laborScore: 88, environmentScore: 85, healthSafetyScore: 90, ethicsScore: 93, managementScore: 87,
      lastAuditDate: '2026-09-15', auditType: 'Full Social & Environmental Audit', auditor: 'SGS Bangladesh', nextAuditDate: '2027-09-15', auditFrequency: 'Annual',
      riskLevel: 'low', status: 'compliant',
      nonConformities: [
        { id: 'NC-2026-001', category: 'Working Hours', severity: 'minor', description: 'Overtime records incomplete for 2 weeks in December 2027', date: '2026-09-15', status: 'closed', evidence: 'Corrected timekeeping system implemented' },
        { id: 'NC-2026-002', category: 'Waste Management', severity: 'minor', description: 'Hazardous waste storage area not clearly labeled', date: '2026-09-15', status: 'closed', evidence: 'Labels installed and staff trained' },
      ],
      correctiveActions: [
        { id: 'CA-2026-001', description: 'Implement automated overtime tracking system', owner: 'HR Department', dueDate: '2026-10-15', status: 'completed', closureDate: '2026-10-10' },
        { id: 'CA-2026-002', description: 'Upgrade waste segregation system', owner: 'Facilities Manager', dueDate: '2026-12-30', status: 'completed', closureDate: '2026-12-15' },
      ],
      previousAuditScores: [
        { date: '2026-09-10', score: 84, type: 'full' },
        { date: '2026-09-15', score: 88, type: 'full' },
      ],
    },
    products: ['T-Shirts', 'Hoodies', 'Jeans', 'Activewear', 'Casual Wear'],
    productCategories: ['Knitwear', 'Woven Garments', 'Activewear'],
    productSubCategories: ['T-Shirts', 'Polo Shirts', 'Sweatshirts', 'Hoodies', 'Jeans', 'Chinos', 'Joggers', 'Leggings'],
    hsCodes: ['6109', '6110', '6203', '6204', '6205', '6114'],
    specialties: ['Organic Cotton', 'Recycled Polyester', 'Waterless Dyeing', 'Zero Waste Pattern'],
    moq: 500, leadTimeDays: 45, sampleLeadTimeDays: 7, sampleCost: 75, priceRange: '$2.50 - $8.50', paymentTerms: ['L/C at sight', 'T/T 30% advance, 70% against B/L', 'O/A 60 days'], incoterms: ['FOB', 'CIF', 'EXW'],
    customers: [
      { brandName: 'Global Brand Workspace', relationshipType: 'direct', productType: 'T-Shirts', volume: '500K units/year', years: 5, status: 'active' },
      { brandName: 'Mountain Gear Co', relationshipType: 'direct', productType: 'Hoodies', volume: '200K units/year', years: 3, status: 'active' },
      { brandName: 'Reformation', relationshipType: 'indirect', productType: 'Dresses', volume: '50K units/year', years: 2, status: 'active' },
      { brandName: 'COS', relationshipType: 'former', productType: 'Trousers', volume: '100K units/year', years: 4, status: 'inactive' },
    ],
    supplyChain: {
      tier1Suppliers: [],
      tier2Suppliers: [
        { name: 'Chittagong Weaving Mills', type: 'Woven Fabric', relationship: 'owned', share: 60 },
        { name: 'Narayanganj Dye House', type: 'Dyeing & Finishing', relationship: 'strategic', share: 100 },
      ],
      tier3Suppliers: [
        { name: 'Comilla Spinning Ltd', type: 'Yarn Spinning', relationship: 'owned', share: 45 },
        { name: 'Sylhet Thread Factory', type: 'Thread', relationship: 'contract', share: 80 },
      ],
      tier4Suppliers: [
        { name: 'Northern Cotton Gin', type: 'Ginning', relationship: 'contract', share: 70 },
        { name: 'Rajshahi Cotton Farms', type: 'Farming', relationship: 'contract', share: 50 },
      ],
      rawMaterialSources: [
        { material: 'Organic Cotton', country: 'India', supplier: 'Chetna Organic', traceable: true },
        { material: 'Recycled Polyester', country: 'Taiwan', supplier: 'Far Eastern New Century', traceable: true },
        { material: 'Elastane', country: 'South Korea', supplier: 'Hyosung', traceable: true },
      ],
      subContractors: [],
    },
    environmental: {
      waterUsagePerUnit: 65, recycledWaterPercent: 45, energyPerUnit: 2.8, renewableEnergyPercent: 35,
      carbonFootprint: { scope1: 0.45, scope2: 0.82, scope3: 1.85, total: 3.12 },
      wasteGenerated: 12, wasteRecycled: 9, wasteLandfill: 3,
      chemicalManagement: ['ZDHC MRSL', 'bluesign', 'GOTS approved chemicals'], restrictedSubstances: ['APEO', 'PFAS', 'Heavy metals', 'Formaldehyde'],
      airEmissions: { co2: 850, nox: 12, sox: 8, particulates: 3.5 }, noiseLevel: 72, effluentTreatment: 'ETP with tertiary treatment', effluentQuality: 'Meets Bangladesh DOE standards',
      environmentalCertifications: ['GOTS', 'Oeko-Tex', 'ISO 14001', 'Higg Index', 'Cradle to Cradle'],
      sustainabilityGoals: ['Net zero by 2035', '100% renewable energy by 2030', 'Zero waste to landfill by 2028', 'Water positive by 2030'],
      yearEnvironmentalTarget: 'Reduce water usage by 20% by 2027',
    },
    social: {
      livingWagePercent: 78, averageWage: 185, minimumAge: 18,
      demographics: [
        { age: '18-25', count: 850, percent: 35 },
        { age: '26-35', count: 1020, percent: 42 },
        { age: '36-45', count: 420, percent: 17 },
        { age: '46+', count: 160, percent: 6 },
      ],
      tenureDistribution: [
        { years: '<1', count: 320, percent: 13 },
        { years: '1-3', count: 850, percent: 35 },
        { years: '3-5', count: 720, percent: 29 },
        { years: '5-10', count: 410, percent: 17 },
        { years: '10+', count: 150, percent: 6 },
      ],
      educationLevel: [
        { level: 'Primary', count: 520, percent: 21 },
        { level: 'Secondary', count: 1350, percent: 55 },
        { level: 'Higher Secondary', count: 420, percent: 17 },
        { level: 'University', count: 160, percent: 7 },
      ],
      unionStatus: 'Factory level union, 45% membership', workerCommittee: true,
      grievanceMechanism: { count: 24, resolved: 22, avgResolutionDays: 5 },
      trainingHours: 48, trainingPrograms: ['Sewing skills', 'Quality control', 'Safety', 'Leadership', 'Digital literacy', 'English'],
      turnoverRate: 8.5, absenteeismRate: 2.3,
      benefits: { maternityLeave: true, paternityLeave: true, childcare: true, healthInsurance: true, accidentInsurance: true, pension: false, meals: true, transport: true, housing: false },
      fireDrills: 4, firstAidStations: 12, oshaCompliance: true,
      workerSatisfaction: 82,
      workerVoiceSurvey: { date: '2026-07-15', participation: 78, score: 7.2, topConcerns: ['Canteen food quality', 'Transport timing', 'Overtime frequency'] },
    },
    materials: {
      mainFabric: 'Organic Cotton Jersey', fabricSuppliers: [
        { name: 'Chittagong Weaving Mills', country: 'Bangladesh', type: 'Woven', certified: true },
        { name: 'Bengal Knit Fabrics', country: 'Bangladesh', type: 'Knit', certified: true },
      ],
      recycledPercent: 25, organicPercent: 60, traceablePercent: 85, traceabilitySystem: 'TextileGenesis blockchain',
      chemicalList: ['Reactive dyes', 'Natural dyes', 'Pigment dyes', 'Softeners', 'Anti-microbial treatments'], dyeTypes: ['Low-temperature', 'Waterless', 'Natural'], finishTypes: ['Bio-polish', 'Peach', 'Softener', 'Moisture-wicking'],
      packagingMaterials: ['Recycled cardboard', 'Biodegradable polybags', 'Recycled tissue paper'], packagingSuppliers: ['Green Packaging BD', 'Eco-Pack Ltd'],
    },
    dpp: {
      dppId: 'DPP-2026-BD-001', status: 'active', completeness: 94, dataPoints: 156, lastUpdated: '2026-10-15',
      eprRegistered: true, eprScheme: 'Bangladesh EPR Pilot', eprNumber: 'EPR-BD-2026-001', qrCode: 'textilegrid.id/dpp/dpp-2026-bd-001',
      blockchainVerified: true, dataSharing: ['EU DPP Registry', 'OpenSupplyHub', 'SAC Higg'], euTaxonomy: true, esprCompliant: true, dueDiligence: 'CSDDD Level 3',
    },
    trade: {
      exportMarkets: ['EU', 'UK', 'USA', 'Canada', 'Australia'], domesticPercent: 5,
      nearestPort: 'Chittagong', portDistance: 260, logisticsProvider: 'DHL Global Forwarding', customsBroker: 'Chittagong Customs Agency',
      incoterms: ['FOB', 'CIF', 'DAP'], containerType: '40ft HC', avgContainerLoad: 28000,
      shippingTimeEU: 18, shippingTimeUK: 20, shippingTimeUS: 22, shippingTimeOther: 25,
      tradeAgreements: ['GSP', 'EBA', 'SAFTA'], importDutyEU: 0, importDutyUK: 0, importDutyUS: 0,
    },
    financial: {
      revenue: 45000000, creditRating: 'A-', bankReferences: ['BRAC Bank', 'Standard Chartered Bangladesh'], insurance: ['Allianz', 'Bangladesh National Insurance'],
      paymentTermsAccepted: ['L/C at sight', 'T/T 30/70', 'O/A 60 days'], preferredPayment: 'L/C at sight', taxId: 'TIN-123456789', vatNumber: 'VAT-BD-987654321', registrationNumber: 'RJSC-987654',
    },
    machinery: [
      { brand: 'Juki', type: 'Lockstitch', model: 'DDL-9000C', year: 2026, count: 180, status: 'operational' },
      { brand: 'Brother', type: 'Overlock', model: 'S-7300A', year: 2027, count: 120, status: 'operational' },
      { brand: 'Juki', type: 'Coverstitch', model: 'MF-7900', year: 2026, count: 60, status: 'operational' },
      { brand: 'Kansai', type: 'Multi-needle', model: 'Kansai Special', year: 2027, count: 24, status: 'operational' },
      { brand: 'Juki', type: 'Automated pattern', model: 'APW-895', year: 2027, count: 12, status: 'operational' },
      { brand: 'Tajima', type: 'Embroidery', model: 'TFMX-IIC', year: 2026, count: 48, status: 'operational' },
      { brand: 'Mimaki', type: 'Digital printing', model: 'TS55-1800', year: 2027, count: 8, status: 'operational' },
      { brand: 'Gerber', type: 'Cutter', model: 'Z1', year: 2026, count: 6, status: 'operational' },
      { brand: 'Lectra', type: 'Marker making', model: 'Modaris', year: 2027, count: 4, status: 'operational' },
    ],
    rd: { designTeamSize: 8, patternMaking: true, sampleRoom: true, threeDSampling: true, digitalPrinting: true, laserCutting: false, automationLevel: 45, innovationAwards: ['Best Sustainable Factory 2026 - Bangladesh Garment Manufacturers Association', 'Higg Index Top Performer 2026'] },
    issues: [
      { id: 'ISS-2026-001', type: 'Minor Finding', severity: 'low', description: 'Secondary emergency exit signage needs replacement', date: '2026-10-15', status: 'resolved', resolution: 'New signage installed and illuminated', responsible: 'Safety Officer', dueDate: '2026-10-28' },
      { id: 'ISS-2026-002', type: 'Environmental', severity: 'medium', description: 'ETP discharge slightly above target during heavy rain season', date: '2026-08-10', status: 'in-progress', resolution: 'Installing additional rainwater harvesting capacity', responsible: 'Environmental Manager', dueDate: '2026-10-30' },
    ],
    importDutyEU: 0, importDutyUK: 0, importDutyUS: 0, workers: 2450, complianceScore: 92, status: 'green',
  },
};

export function getFactoryProfile(id: string): FactoryProfile | undefined {
  return factoryProfiles[id];
}

export function generateFactoryProfile(factory: any): FactoryProfile {
  const isTier1 = factory.tier === 1;
  const isTier2 = factory.tier === 2;
  const isTier3 = factory.tier === 3;
  const isTier4 = factory.tier === 4;
  const sewingMachines = isTier1 ? Math.floor(factory.workers * 0.18) : 0;
  const cuttingTables = isTier1 ? Math.floor(factory.workers * 0.01) : 0;
  const printingMachines = isTier1 ? Math.floor(factory.workers * 0.003) : 0;
  const embroideryHeads = isTier1 ? Math.floor(factory.workers * 0.02) : 0;
  const washingMachines = isTier1 ? Math.floor(factory.workers * 0.002) : 0;
  const finishingMachines = isTier1 ? Math.floor(factory.workers * 0.007) : 0;
  const monthlyCapacity = isTier1 ? Math.floor(factory.workers * 150) : isTier2 ? Math.floor(factory.workers * 400) : isTier3 ? Math.floor(factory.workers * 800) : Math.floor(factory.workers * 2000);
  const annualCapacity = monthlyCapacity * 12;
  const utilizationRate = 60 + Math.floor(Math.random() * 35);
  const complianceScore = factory.complianceScore;
  const riskLevel = complianceScore >= 85 ? 'low' : complianceScore >= 70 ? 'medium' : 'high';
  const status = complianceScore >= 85 ? 'compliant' : complianceScore >= 70 ? 'conditional' : 'non-compliant';
  const auditType = factory.issues && factory.issues.length > 0 ? 'Follow-up Audit' : 'Full Audit';
  const issues = (factory.issues || []).map((issue: string, i: number) => ({
    id: `ISS-2026-${String(i + 1).padStart(3, '0')}`, type: 'Environmental', severity: 'medium' as const, description: issue, date: '2026-08-15', status: 'in-progress' as const, resolution: 'Pending corrective action', responsible: 'Compliance Manager', dueDate: '2026-12-30',
  }));
  const countryNames: Record<string, string> = {
    BD: 'Bangladesh', VN: 'Vietnam', PK: 'Pakistan', TR: 'Turkey', PT: 'Portugal', IT: 'Italy', IN: 'India', ID: 'Indonesia', LK: 'Sri Lanka', ET: 'Ethiopia', MA: 'Morocco', BR: 'Brazil', AU: 'Australia', EG: 'Egypt', UZ: 'Uzbekistan', GR: 'Greece', CN: 'China', MX: 'Mexico', ES: 'Spain', TN: 'Tunisia', RO: 'Romania', CO: 'Colombia', TH: 'Thailand', KR: 'South Korea',
  };
  const countryName = countryNames[factory.countryCode] || factory.country;

  const profile: FactoryProfile = {
    id: factory.id, name: factory.name, legalName: factory.name + ' Ltd', dba: factory.name,
    ogsId: `${factory.countryCode}2026${factory.id.replace(/\D/g, '').padStart(6, '0')}`, slug: factory.name.toLowerCase().replace(/\s+/g, '-'), founded: 2000 + Math.floor(Math.random() * 20), website: `https://${factory.name.toLowerCase().replace(/\s+/g, '')}.com`, phone: `+1-000-000-0000`, email: `info@${factory.name.toLowerCase().replace(/\s+/g, '')}.com`,
    address: factory.address, city: factory.city, state: factory.city, postalCode: '00000', country: factory.country, countryCode: factory.countryCode, region: 'Global', lat: factory.lat, lng: factory.lng, timezone: 'UTC', nearestPort: 'Port', portDistance: 100 + Math.floor(Math.random() * 400),
    tier: factory.tier, facilityType: factory.type, parentId: factory.parentId, children: factory.children || [], ownership: 'Private', groupName: factory.name + ' Group', isOEM: isTier1, isODM: false, isCMT: isTier1, isSubcontractor: false, subcontractorTo: [],
    productionLines: isTier1 ? 8 + Math.floor(Math.random() * 8) : isTier2 ? 4 + Math.floor(Math.random() * 4) : 2, sewingMachines, cuttingTables, printingMachines, embroideryHeads, washingMachines, finishingMachines, monthlyCapacity, annualCapacity, utilizationRate, peakSeason: 'Aug-Dec', offPeakSeason: 'Jan-Mar', shiftCount: 2, workingHours: '8h/day', overtimePolicy: 'Voluntary, max 12h/week',
    contactPerson: { name: 'Contact Person', title: 'Manager', email: 'contact@example.com', phone: '+1-000-000-0000', mobile: '+1-000-000-0000', whatsapp: '+1-000-000-0000', wechat: 'contact', linkedIn: 'linkedin.com/in/contact', languages: ['English'] },
    secondaryContacts: [], certifications: factory.certifications.map((cert: string, i: number) => {
      const certifiers: Record<string, string> = { GOTS: 'Control Union', BSCI: 'SGS', WRAP: 'BV', 'Oeko-Tex': 'Hohenstein', 'ISO 14001': 'TUV', SA8000: 'SGS', Higg: 'SAC', 'Fair Trade': 'FLOCERT', GRS: 'Control Union', 'Cradle to Cradle': 'MBDC', 'ISO 9001': 'TUV', 'ISO 45001': 'TUV', 'ZDHC': 'ZDHC', 'B Corp': 'B Lab', 'Cradle to Cradle Certified': 'MBDC', 'EU Ecolabel': 'EU', ' bluesign': 'bluesign', ' Responsible Wool': 'RWS' };
      return { name: cert, standard: cert, certifier: certifiers[cert] || 'SGS', certNumber: `${['SGS','BV','TUV','CU','HT'][i % 5]}-${cert.replace(/\s/g, '')}-2026-${String(i + 1).padStart(3, '0')}`, issueDate: '2026-09-15', expiryDate: '2027-09-14', status: 'valid' as const, auditDate: '2026-09-10', nextAuditDate: '2027-09-10', score: 80 + Math.floor(Math.random() * 15), scope: `${cert} certification scope` };
    }),
    compliance: { overallScore: complianceScore, laborScore: complianceScore - 5 + Math.floor(Math.random() * 10), environmentScore: complianceScore - 5 + Math.floor(Math.random() * 10), healthSafetyScore: complianceScore - 5 + Math.floor(Math.random() * 10), ethicsScore: complianceScore - 5 + Math.floor(Math.random() * 10), managementScore: complianceScore - 5 + Math.floor(Math.random() * 10), lastAuditDate: '2026-09-15', auditType, auditor: 'SGS', nextAuditDate: '2027-09-15', auditFrequency: 'Annual', riskLevel, status, nonConformities: [], correctiveActions: [], previousAuditScores: [{ date: '2026-09-10', score: Math.max(60, factory.complianceScore - 5), type: 'full' }, { date: '2026-09-15', score: factory.complianceScore, type: 'full' }] },
    products: factory.products, productCategories: factory.products, productSubCategories: factory.products, hsCodes: factory.hsCodes, specialties: factory.products, moq: 300, leadTimeDays: 45, sampleLeadTimeDays: 7, sampleCost: 50, priceRange: '$2.50 - $8.50', paymentTerms: ['L/C at sight', 'T/T 30/70'], incoterms: ['FOB', 'CIF'],
    customers: [],
    supplyChain: { tier1Suppliers: [], tier2Suppliers: [], tier3Suppliers: [], tier4Suppliers: [], rawMaterialSources: [], subContractors: [] },
    environmental: { waterUsagePerUnit: 65, recycledWaterPercent: 30, energyPerUnit: 2.8, renewableEnergyPercent: 25, carbonFootprint: { scope1: 0.45, scope2: 0.82, scope3: 1.85, total: 3.12 }, wasteGenerated: 12, wasteRecycled: 7, wasteLandfill: 5, chemicalManagement: ['ZDHC MRSL'], restrictedSubstances: ['APEO', 'PFAS'], airEmissions: { co2: 850, nox: 12, sox: 8, particulates: 3.5 }, noiseLevel: 72, effluentTreatment: 'ETP', effluentQuality: 'Standard', environmentalCertifications: factory.certifications, sustainabilityGoals: ['Net zero by 2035'], yearEnvironmentalTarget: 'Reduce water usage by 20% by 2027' },
    social: { livingWagePercent: 70, averageWage: 150, minimumAge: 18, demographics: [], tenureDistribution: [], educationLevel: [], unionStatus: 'Factory committee', workerCommittee: true, grievanceMechanism: { count: 10, resolved: 8, avgResolutionDays: 7 }, trainingHours: 40, trainingPrograms: ['Safety'], turnoverRate: 10, absenteeismRate: 3, benefits: { maternityLeave: true, paternityLeave: true, childcare: false, healthInsurance: true, accidentInsurance: true, pension: false, meals: true, transport: true, housing: false }, fireDrills: 2, firstAidStations: 6, oshaCompliance: true, workerSatisfaction: 75, workerVoiceSurvey: { date: '2026-07-15', participation: 70, score: 7.0, topConcerns: ['Transport'] } },
    materials: { mainFabric: 'Cotton', fabricSuppliers: [], recycledPercent: 20, organicPercent: 40, traceablePercent: 60, traceabilitySystem: 'Basic', chemicalList: [], dyeTypes: [], finishTypes: [], packagingMaterials: [], packagingSuppliers: [] },
    dpp: { dppId: `DPP-2026-${factory.countryCode}-${factory.id.replace(/\D/g, '').padStart(3, '0')}`, status: 'active' as const, completeness: 75, dataPoints: 120, lastUpdated: '2026-09-15', eprRegistered: true, eprScheme: 'National EPR', eprNumber: `EPR-${factory.countryCode}-2026-${factory.id.replace(/\D/g, '').padStart(3, '0')}`, qrCode: `textilegrid.id/dpp/dpp-2026-${factory.countryCode.toLowerCase()}-${factory.id.replace(/\D/g, '').padStart(3, '0')}`, blockchainVerified: true, dataSharing: ['EU DPP Registry'], euTaxonomy: true, esprCompliant: true, dueDiligence: 'CSDDD Level 2' },
    trade: { exportMarkets: ['EU'], domesticPercent: 10, nearestPort: 'Port', portDistance: 200, logisticsProvider: 'DHL', customsBroker: 'Local Broker', incoterms: ['FOB'], containerType: '40ft', avgContainerLoad: 25000, shippingTimeEU: 20, shippingTimeUK: 22, shippingTimeUS: 25, shippingTimeOther: 30, tradeAgreements: [], importDutyEU: factory.importDutyEU, importDutyUK: factory.importDutyUK, importDutyUS: 0 },
    financial: { revenue: 25000000, creditRating: 'B+', bankReferences: ['Local Bank'], insurance: ['Local Insurance'], paymentTermsAccepted: ['L/C', 'T/T'], preferredPayment: 'L/C', taxId: 'TIN-123', vatNumber: 'VAT-123', registrationNumber: 'REG-123' },
    machinery: isTier1 ? [
      { brand: 'Juki', type: 'Lockstitch', model: 'DDL-9000C', year: 2026 + Math.floor(Math.random() * 4), count: Math.floor(sewingMachines * 0.4), status: 'operational' },
      { brand: 'Brother', type: 'Overlock', model: 'S-7300A', year: 2026 + Math.floor(Math.random() * 4), count: Math.floor(sewingMachines * 0.3), status: 'operational' },
      { brand: 'Juki', type: 'Coverstitch', model: 'MF-7900', year: 2026 + Math.floor(Math.random() * 4), count: Math.floor(sewingMachines * 0.15), status: 'operational' },
      { brand: 'Kansai', type: 'Multi-needle', model: 'Kansai Special', year: 2026 + Math.floor(Math.random() * 4), count: Math.floor(sewingMachines * 0.06), status: 'operational' },
      { brand: 'Tajima', type: 'Embroidery', model: 'TFMX-IIC', year: 2026 + Math.floor(Math.random() * 4), count: embroideryHeads, status: 'operational' },
      { brand: 'Mimaki', type: 'Digital printing', model: 'TS55-1800', year: 2026 + Math.floor(Math.random() * 4), count: printingMachines, status: 'operational' },
      { brand: 'Gerber', type: 'Cutter', model: 'Z1', year: 2026 + Math.floor(Math.random() * 4), count: cuttingTables, status: 'operational' },
    ] : [],
    rd: { designTeamSize: isTier1 ? 6 : 0, patternMaking: isTier1, sampleRoom: isTier1, threeDSampling: isTier1 && factory.complianceScore >= 85, digitalPrinting: printingMachines > 0, laserCutting: false, automationLevel: 20 + Math.floor(Math.random() * 40), innovationAwards: factory.complianceScore >= 90 ? ['Best Sustainable Factory 2026'] : [] },
    issues, importDutyEU: factory.importDutyEU, importDutyUK: factory.importDutyUK, importDutyUS: 0, products: factory.products, capabilities: factory.capabilities, lastAudit: factory.lastAudit, workers: factory.workers, complianceScore: factory.complianceScore, status: factory.status,
  };
  return profile;
}

export function getSupplyChainTree(rootId: string, allFactories: FactoryProfile[]): {
  factory: FactoryProfile; tier: number; children: any[];
}[] {
  const root = allFactories.find(f => f.id === rootId);
  if (!root) return [];
  const children = root.children || [];
  return children.map(childId => {
    const child = allFactories.find(f => f.id === childId);
    if (!child) return null;
    return { factory: child, tier: child.tier, children: getSupplyChainTree(childId, allFactories) };
  }).filter(Boolean) as any;
}

export function getParentChain(factoryId: string, allFactories: FactoryProfile[]): FactoryProfile[] {
  const chain: FactoryProfile[] = [];
  let current = allFactories.find(f => f.id === factoryId);
  while (current && current.parentId) {
    const parent = allFactories.find(f => f.id === current!.parentId);
    if (parent) { chain.unshift(parent); current = parent; } else { break; }
  }
  return chain;
}
