export type UserRole = 'factory' | 'buyer' | 'marketplace' | 'investor';
export type FactoryView = 'dashboard' | 'production' | 'orders' | 'dpp' | 'qc' | 'inventory' | 'analytics' | 'workers';
export type BuyerView = 'dashboard' | 'sourcing' | 'orders' | 'suppliers' | 'supply-chain' | 'sustainability' | 'dpp-vault' | 'deadstock';

export interface ProductionLine {
  id: string;
  name: string;
  status: 'running' | 'idle' | 'maintenance' | 'setup';
  oee: number;
  output: number;
  target: number;
  product: string;
  workers: number;
  uptime: number;
}

export interface Order {
  id: string;
  po: string;
  buyer: string;
  product: string;
  qty: number;
  status: 'rfq' | 'quoted' | 'confirmed' | 'cutting' | 'sewing' | 'qc' | 'packing' | 'shipped';
  dueDate: string;
  progress: number;
  value: number;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  factory?: string;
}

export interface DPP {
  id: string;
  product: string;
  sku: string;
  materials: { name: string; percent: number; origin: string }[];
  carbon: number;
  water: number;
  status: 'draft' | 'verified' | 'published';
  qrCode: string;
}

export interface DeadstockItem {
  id: string;
  fabric: string;
  composition: string;
  color: string;
  qty: number;
  unit: string;
  price: number;
  location: string;
  seller: string;
  image: string;
  certifications: string[];
  saved?: boolean;
}

export interface Factory {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  city: string;
  address: string;
  tier: 1 | 2 | 3 | 4;
  type: string;
  hsCodes: string[];
  workers: number;
  certifications: string[];
  complianceScore: number;
  status: 'green' | 'yellow' | 'red';
  lat: number;
  lng: number;
  parentId?: string;
  children?: string[];
  importDutyEU: number;
  importDutyUK: number;
  products: string[];
  capabilities: string[];
  lastAudit: string;
  issues?: string[];
}

export interface RFQ {
  id: string;
  title: string;
  buyer: string;
  product: string;
  category: string;
  qty: number;
  targetPrice: number;
  deliveryDate: string;
  hsCode: string;
  certifications: string[];
  materials: string[];
  status: 'draft' | 'sent' | 'quoting' | 'awarded' | 'expired';
  sentDate?: string;
  deadline?: string;
  quotes?: Quote[];
  invitedFactories?: string[];
  techPack?: string;
  colorStandards?: string[];
  sizeSet?: boolean;
  paymentTerms?: string;
  incoterm?: string;
}

export interface Quote {
  id: string;
  rfqId: string;
  factoryId: string;
  factoryName: string;
  factoryCountry: string;
  unitPrice: number;
  totalPrice: number;
  deliveryWeeks: number;
  sampleLeadTime: number;
  moq: number;
  status: 'submitted' | 'under_review' | 'accepted' | 'rejected' | 'expired';
  submittedAt: string;
  validUntil: string;
  notes: string;
  complianceDocs: string[];
  dppIncluded: boolean;
  subChain: {
    tier2: string[];
    tier3: string[];
    tier4: string[];
    dppCompleteness: number;
    eprRiskScore: 'low' | 'medium' | 'high' | 'critical';
    missingCerts: string[];
    chainComplianceAvg: number;
  };
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  buyer: string;
  supplierId: string;
  supplierName: string;
  product: string;
  qty: number;
  unitPrice: number;
  totalValue: number;
  currency: string;
  incoterm: string;
  paymentTerms: string;
  deliveryDate: string;
  orderDate: string;
  status: 'draft' | 'acknowledged' | 'in_production' | 'qc' | 'shipping' | 'delivered' | 'cancelled';
  dppStatus: 'draft' | 'verified' | 'published' | 'missing';
  complianceStatus: 'approved' | 'pending' | 'flagged' | 'rejected';
  subOrders?: SubOrder[];
  changes?: POChange[];
  notifications?: PONotification[];
}

export interface SubOrder {
  id: string;
  tier: 2 | 3 | 4;
  supplierName: string;
  supplierId: string;
  product: string;
  qty: number;
  status: 'pending' | 'confirmed' | 'in_production' | 'delivered';
  complianceScore: number;
  dppLinked: boolean;
}

export interface POChange {
  id: string;
  type: 'qty' | 'price' | 'delivery' | 'spec' | 'cancel';
  oldValue: string;
  newValue: string;
  requestedBy: 'buyer' | 'supplier';
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
}

export interface PONotification {
  id: string;
  poId: string;
  type: 'risk' | 'delay' | 'compliance' | 'change' | 'dpp' | 'audit';
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  createdAt: string;
  read: boolean;
  actionRequired: boolean;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  action?: { label: string; onClick: () => void };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  company: string;
  avatar: string;
}
