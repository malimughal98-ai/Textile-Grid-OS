import { useState, useEffect, useMemo, useCallback, useRef } from 'react'; // BUILD: 2026-08-14-11-20-FRESH
import { motion, AnimatePresence } from 'framer-motion';
import {
  Factory, ShoppingBag, Recycle, LayoutDashboard, Boxes, ClipboardList,
  QrCode, BarChart3, Users, Settings, Bell, Search, ChevronDown,
  Play, Pause, AlertTriangle, CheckCircle2, Clock, Truck, Sparkles,
  Plus, Filter, ArrowRight, Zap, Droplets, Leaf, Globe, Scan,
  MessageSquare, X, Send, Paperclip, Star, Heart, Eye, MapPin,
  TrendingUp, Package, Scissors, Shirt, Wrench, Gauge, Activity,
  FileText, Shield, Hexagon, Layers, Database, GitBranch, Cpu,
  Workflow, Target, Award, Flame, LogIn, LogOut, KeyRound, Upload,
  CreditCard, Receipt, FileCheck, Ban, Loader2, HelpCircle, Command, Info,
  ChevronLeft, ChevronRight, Sun, Moon
} from 'lucide-react';

import { mockUsers } from './data/mockData';
import { calculateLandingCost, compareSuppliers, formatCurrency, formatCurrencyCompact, tradeData, calculateTotalCost, calculateEPR, materialOptions, defaultCostConfig, type CostConfig } from './lib/costCalculator';
import FactoryProfileModal from './components/FactoryProfileModal';
// Hooks: useAuth and useToasts available in src/hooks/ for future backend integration

type UserRole = 'factory' | 'buyer' | 'marketplace';
type FactoryView = 'dashboard' | 'production' | 'orders' | 'dpp' | 'qc' | 'inventory' | 'analytics' | 'workers';
type BuyerView = 'dashboard' | 'sourcing' | 'orders' | 'suppliers' | 'supply-chain' | 'lab-samples' | 'finance' | 'sustainability' | 'dpp-vault' | 'deadstock';

interface ProductionLine {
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

interface Order {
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

interface DPP {
  id: string;
  product: string;
  sku: string;
  materials: { name: string; percent: number; origin: string }[];
  carbon: number;
  water: number;
  status: 'draft' | 'verified' | 'published';
  qrCode: string;
}

interface DeadstockItem {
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

interface Factory {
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

// RFQ → Quote → Purchase Order workflow
interface RFQ {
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
  status: 'draft' | 'sent' | 'quoting' | 'quoted' | 'awarded' | 'cancelled';
  sentDate?: string;
  deadline?: string;
  quotes: Quote[];
  awardedTo?: string;
  poGenerated?: boolean;
}

interface Quote {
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
  // Multi-tier supply chain disclosure (required for bidding)
  subChain: {
    tier2: string[]; // factory IDs
    tier3: string[];
    tier4: string[];
    dppCompleteness: number; // 0-100%
    eprRiskScore: 'low' | 'medium' | 'high' | 'critical';
    missingCerts: string[];
    chainComplianceAvg: number;
  };
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  rfqId: string;
  buyer: string;
  supplierId: string;
  supplierName: string;
  product: string;
  qty: number;
  unitPrice: number;
  totalValue: number;
  currency: string;
  status: 'draft' | 'sent' | 'acknowledged' | 'in_production' | 'qc' | 'shipped' | 'delivered' | 'cancelled';
  orderDate: string;
  deliveryDate: string;
  incoterm: string;
  paymentTerms: string;
  dppStatus: 'none' | 'draft' | 'verified' | 'published';
  complianceStatus: 'pending' | 'approved' | 'flagged';
  subOrders?: SubOrder[];
  changes?: POChange[];
  notifications: PONotification[];
}

interface SubOrder {
  id: string;
  poId: string;
  tier: number;
  supplierName: string;
  supplierCountry: string;
  product: string;
  qty: number;
  status: string;
  complianceScore: number;
  dppLinked: boolean;
}

interface POChange {
  id: string;
  poId: string;
  type: 'qty' | 'price' | 'delivery' | 'spec' | 'cancel';
  oldValue: string;
  newValue: string;
  requestedBy: 'buyer' | 'supplier';
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
}

interface PONotification {
  id: string;
  poId: string;
  type: 'risk' | 'delay' | 'compliance' | 'change' | 'dpp' | 'audit';
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  createdAt: string;
  read: boolean;
  actionRequired: boolean;
}

// Lab Dip & Sample Approval (Textile-specific workflow)
interface LabDip {
  id: string;
  poId: string;
  color: string;
  pantone: string;
  fabric: string;
  status: 'submitted' | 'under_review' | 'approved' | 'rejected' | 'revision';
  submittedBy: string;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  comments: string[];
  attachments: string[];
  batch: string;
  dyeLot: string;
}

interface SampleApproval {
  id: string;
  poId: string;
  type: 'fit' | 'pp' | 'top' | 'size_set' | 'pre_production';
  status: 'requested' | 'submitted' | 'approved' | 'rejected' | 'conditional';
  size?: string;
  qty: number;
  submittedBy: string;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  comments: string[];
  attachments: string[];
  dueDate: string;
}

// Financial Center
interface Invoice {
  id: string;
  poId: string;
  invoiceNumber: string;
  supplier: string;
  amount: number;
  currency: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'disputed';
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  items: { description: string; qty: number; unitPrice: number; total: number }[];
  milestones: { stage: string; percent: number; amount: number; status: string }[];
}

interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  method: 'wire' | 'lc' | 'escrow' | 'cad';
  status: 'pending' | 'completed' | 'failed';
  date: string;
  reference: string;
}

// Document Upload
interface UploadedDoc {
  id: string;
  name: string;
  type: 'cert' | 'audit' | 'invoice' | 'contract' | 'dpp' | 'tech_pack' | 'lab_dip' | 'sample';
  factoryId?: string;
  poId?: string;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
  status: 'valid' | 'expired' | 'pending' | 'rejected';
  expiryDate?: string;
}

// Notification System
interface AppNotification {
  id: string;
  type: 'order' | 'rfq' | 'quote' | 'dpp' | 'compliance' | 'payment' | 'sample' | 'lab_dip' | 'system';
  title: string;
  message: string;
  severity: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
  action?: string;
  link?: string;
  actor: string;
  actorAvatar?: string;
}

// Investor Metrics
interface InvestorMetrics {
  totalFactories: number;
  activePOs: number;
  totalGMV: number;
  dppGenerated: number;
  complianceRate: number;
  onboardingRate: number;
  monthlyGrowth: number[];
  countryBreakdown: { country: string; factories: number; orders: number }[];
  tierBreakdown: { tier: number; count: number; avgCompliance: number }[];
  monthlyGMV: { month: string; gmv: number; orders: number }[];
}

const mockLines: ProductionLine[] = [
  { id: 'L1', name: 'Line Alpha', status: 'running', oee: 87, output: 342, target: 400, product: 'Organic Tee - Black', workers: 12, uptime: 94 },
  { id: 'L2', name: 'Line Beta', status: 'running', oee: 92, output: 418, target: 450, product: 'Denim Jacket', workers: 15, uptime: 98 },
  { id: 'L3', name: 'Line Gamma', status: 'setup', oee: 0, output: 0, target: 380, product: 'Setup: Linen Dress', workers: 8, uptime: 0 },
  { id: 'L4', name: 'Line Delta', status: 'running', oee: 78, output: 298, target: 400, product: 'Hoodie - Heather', workers: 14, uptime: 89 },
  { id: 'L5', name: 'Line Epsilon', status: 'maintenance', oee: 0, output: 0, target: 0, product: 'Maintenance', workers: 2, uptime: 0 },
  { id: 'L6', name: 'Line Zeta', status: 'running', oee: 85, output: 365, target: 420, product: 'Chino Pants', workers: 13, uptime: 92 },
];

const mockOrders: Order[] = [
  { id: '1', po: 'PO-2026-8847', buyer: 'Global Brand Workspace', product: 'Organic Cotton Tee', qty: 5000, status: 'sewing', dueDate: '2026-09-15', progress: 64, value: 87500, priority: 'high', factory: 'Factory Floor - Main Plant' },
  { id: '2', po: 'PO-2026-8848', buyer: 'Mountain Gear Co', product: 'Recycled Fleece', qty: 3200, status: 'cutting', dueDate: '2026-09-20', progress: 28, value: 156800, priority: 'urgent', factory: 'Factory Floor - Main Plant' },
  { id: '3', po: 'PO-2026-8849', buyer: 'Reformation', product: 'Linen Dress', qty: 1800, status: 'qc', dueDate: '2026-09-12', progress: 91, value: 94500, priority: 'high', factory: 'Hanoi Unit 1' },
  { id: '4', po: 'PO-2026-8850', buyer: 'ASKET', product: 'Merino Sweater', qty: 2400, status: 'confirmed', dueDate: '2026-10-01', progress: 12, value: 168000, priority: 'medium', factory: 'Istanbul Unit 2' },
  { id: '5', po: 'RFQ-2026-192', buyer: 'COS', product: 'Wide Leg Trousers', qty: 4000, status: 'rfq', dueDate: '2026-10-10', progress: 0, value: 220000, priority: 'medium' },
  { id: '6', po: 'PO-2026-8851', buyer: 'Arket', product: 'Denim Jacket', qty: 1500, status: 'packing', dueDate: '2026-09-10', progress: 97, value: 112500, priority: 'urgent', factory: 'Izmir Unit 4' },
];

const mockDPPs: DPP[] = [
  { id: 'DPP-001', product: 'Organic Cotton Tee', sku: 'OCT-BLK-001', materials: [{ name: 'Organic Cotton', percent: 100, origin: 'Turkey' }], carbon: 2.1, water: 245, status: 'published', qrCode: 'textilegrid.id/dpp/oct001' },
  { id: 'DPP-002', product: 'Recycled Fleece', sku: 'RF-GRY-042', materials: [{ name: 'rPET', percent: 92, origin: 'Taiwan' }, { name: 'Elastane', percent: 8, origin: 'Korea' }], carbon: 3.4, water: 180, status: 'verified', qrCode: 'textilegrid.id/dpp/rf042' },
  { id: 'DPP-003', product: 'Linen Dress', sku: 'LD-NAT-018', materials: [{ name: 'European Linen', percent: 100, origin: 'France' }], carbon: 1.8, water: 95, status: 'draft', qrCode: 'textilegrid.id/dpp/ld018' },
];

const mockDeadstock: DeadstockItem[] = [
  { id: 'DS1', fabric: 'Japanese Selvedge Denim', composition: '100% Cotton', color: 'Indigo', qty: 340, unit: 'meters', price: 18.5, location: 'Portugal', seller: 'Sintra Mills', image: '/images/fabrics.jpg', certifications: ['GOTS', 'Oeko-Tex'], saved: true },
  { id: 'DS2', fabric: 'Organic Cotton Twill', composition: '100% Organic Cotton', color: 'Natural', qty: 1200, unit: 'meters', price: 6.2, location: 'Turkey', seller: 'Izmir Textiles', image: '/images/fabrics.jpg', certifications: ['GOTS'] },
  { id: 'DS3', fabric: 'Deadstock Silk Charmeuse', composition: '100% Silk', color: 'Blush Pink', qty: 85, unit: 'meters', price: 24.0, location: 'Italy', seller: 'Como Silks', image: '/images/fabrics.jpg', certifications: ['Oeko-Tex'], saved: true },
  { id: 'DS4', fabric: 'Recycled Wool Melton', composition: '80% Wool, 20% rPoly', color: 'Charcoal', qty: 560, unit: 'meters', price: 14.75, location: 'UK', seller: 'Huddersfield Wool', image: '/images/fabrics.jpg', certifications: ['GRS'] },
  { id: 'DS5', fabric: 'Linen-Cotton Blend', composition: '55% Linen, 45% Cotton', color: 'Oatmeal', qty: 420, unit: 'meters', price: 9.8, location: 'Lithuania', seller: 'Baltic Linen Co', image: '/images/fabrics.jpg', certifications: ['European Flax'] },
  { id: 'DS6', fabric: 'Tencel Lyocell Jersey', composition: '100% Tencel', color: 'Sage', qty: 680, unit: 'meters', price: 11.2, location: 'Austria', seller: 'Lenzing Partner', image: '/images/fabrics.jpg', certifications: ['FSC', 'Oeko-Tex'] },
];

const mockFactories: Factory[] = [
  // TIER 1 - Manufacturers
  {
    id: 'F-T1-001',
    name: 'Dhaka Apparel Ltd',
    country: 'Bangladesh',
    countryCode: 'BD',
    city: 'Dhaka',
    address: 'EPZ, Savar, Dhaka',
    tier: 1,
    type: 'Cut & Sew',
    hsCodes: ['6109', '6110', '6203', '6204'],
    workers: 2450,
    certifications: ['WRAP', 'BSCI', 'Oeko-Tex', 'GOTS'],
    complianceScore: 92,
    status: 'green',
    lat: 23.8103,
    lng: 90.4125,
    children: ['F-T2-001', 'F-T2-002'],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['T-Shirts', 'Hoodies', 'Jeans'],
    capabilities: ['Cutting', 'Sewing', 'Washing', 'Packing'],
    lastAudit: '2026-08-15',
  },
  {
    id: 'F-T1-002',
    name: 'Saigon Garments Co',
    country: 'Vietnam',
    countryCode: 'VN',
    city: 'Ho Chi Minh',
    address: 'Tan Thuan EPZ',
    tier: 1,
    type: 'Full Package',
    hsCodes: ['6104', '6105', '6205', '6206'],
    workers: 1800,
    certifications: ['SA8000', 'ISO 14001', 'Higg'],
    complianceScore: 88,
    status: 'green',
    lat: 10.8231,
    lng: 106.6297,
    children: ['F-T2-003', 'F-T3-001'],
    importDutyEU: 0,
    importDutyUK: 2.5,
    products: ['Dresses', 'Shirts', 'Jackets'],
    capabilities: ['Pattern', 'Sample', 'Production'],
    lastAudit: '2026-09-01',
  },
  {
    id: 'F-T1-003',
    name: 'Karachi Textiles',
    country: 'Pakistan',
    countryCode: 'PK',
    city: 'Karachi',
    address: 'Korangi Industrial Area',
    tier: 1,
    type: 'Vertical',
    hsCodes: ['5208', '5209', '6109', '6302'],
    workers: 3200,
    certifications: ['GOTS', 'Fair Trade'],
    complianceScore: 76,
    status: 'yellow',
    lat: 24.8607,
    lng: 67.0011,
    children: ['F-T2-004', 'F-T3-002', 'F-T4-001'],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Bed Linen', 'Towels', 'Knitwear'],
    capabilities: ['Spinning', 'Weaving', 'Dyeing', 'Sewing'],
    lastAudit: '2026-06-20',
    issues: ['Water treatment upgrade needed'],
  },
  // TIER 2 - Fabric Mills
  {
    id: 'F-T2-001',
    name: 'Jamuna Denim Mills',
    country: 'Bangladesh',
    countryCode: 'BD',
    city: 'Gazipur',
    address: 'Gazipur Sadar',
    tier: 2,
    type: 'Weaving Mill',
    hsCodes: ['5208', '5209', '5211', '5212'],
    workers: 850,
    certifications: ['Oeko-Tex', 'GOTS'],
    complianceScore: 85,
    status: 'green',
    lat: 23.9999,
    lng: 90.4203,
    parentId: 'F-T1-001',
    children: ['F-T3-003'],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Denim', 'Canvas', 'Twill'],
    capabilities: ['Weaving', 'Dyeing', 'Finishing'],
    lastAudit: '2026-08-10',
  },
  {
    id: 'F-T2-002',
    name: 'Bengal Knit Fabrics',
    country: 'Bangladesh',
    countryCode: 'BD',
    city: 'Narayanganj',
    address: 'Fatullah',
    tier: 2,
    type: 'Knitting Mill',
    hsCodes: ['6001', '6002', '6003', '6004'],
    workers: 620,
    certifications: ['Oeko-Tex'],
    complianceScore: 71,
    status: 'yellow',
    lat: 23.6238,
    lng: 90.5000,
    parentId: 'F-T1-001',
    children: ['F-T3-004'],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Jersey', 'Interlock', 'Rib'],
    capabilities: ['Knitting', 'Dyeing'],
    lastAudit: '2026-04-15',
    issues: ['Missing GOTS certification'],
  },
  {
    id: 'F-T2-003',
    name: 'Vietnam Textile Corp',
    country: 'Vietnam',
    countryCode: 'VN',
    city: 'Da Nang',
    address: 'Hoa Khanh IZ',
    tier: 2,
    type: 'Fabric Mill',
    hsCodes: ['5407', '5408', '5512', '5513'],
    workers: 1100,
    certifications: ['ISO 9001', 'Oeko-Tex', 'GRS'],
    complianceScore: 94,
    status: 'green',
    lat: 16.0544,
    lng: 108.2022,
    parentId: 'F-T1-002',
    children: ['F-T3-001'],
    importDutyEU: 0,
    importDutyUK: 2.5,
    products: ['Polyester', 'Viscose', 'Blends'],
    capabilities: ['Weaving', 'Knitting', 'Coating'],
    lastAudit: '2026-09-10',
  },
  {
    id: 'F-T2-004',
    name: 'Lahore Fabric Industries',
    country: 'Pakistan',
    countryCode: 'PK',
    city: 'Lahore',
    address: 'Sundar Industrial Estate',
    tier: 2,
    type: 'Integrated Mill',
    hsCodes: ['5205', '5206', '5208', '5210'],
    workers: 1450,
    certifications: ['GOTS', 'BCI'],
    complianceScore: 82,
    status: 'green',
    lat: 31.5204,
    lng: 74.3587,
    parentId: 'F-T1-003',
    children: ['F-T4-002'],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Cotton Fabric', 'Poplin', 'Voile'],
    capabilities: ['Spinning', 'Weaving', 'Processing'],
    lastAudit: '2026-07-05',
  },
  // TIER 3 - Yarn Spinners
  {
    id: 'F-T3-001',
    name: 'Saigon Yarn Co',
    country: 'Vietnam',
    countryCode: 'VN',
    city: 'Binh Duong',
    address: 'VSIP 1',
    tier: 3,
    type: 'Spinning Mill',
    hsCodes: ['5205', '5206', '5402', '5509'],
    workers: 480,
    certifications: ['Oeko-Tex', 'GRS'],
    complianceScore: 89,
    status: 'green',
    lat: 11.1780,
    lng: 106.7073,
    parentId: 'F-T2-003',
    children: ['F-T4-003'],
    importDutyEU: 0,
    importDutyUK: 2.5,
    products: ['Cotton Yarn', 'Polyester Yarn', 'Blended Yarn'],
    capabilities: ['Ring Spinning', 'Open End'],
    lastAudit: '2026-08-25',
  },
  {
    id: 'F-T3-002',
    name: 'Faisalabad Spinning',
    country: 'Pakistan',
    countryCode: 'PK',
    city: 'Faisalabad',
    address: 'M-3 Industrial City',
    tier: 3,
    type: 'Spinning',
    hsCodes: ['5205', '5206', '5207'],
    workers: 720,
    certifications: ['BCI'],
    complianceScore: 68,
    status: 'yellow',
    lat: 31.4504,
    lng: 73.1350,
    parentId: 'F-T1-003',
    children: ['F-T4-001'],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Carded Yarn', 'Combed Yarn'],
    capabilities: ['Spinning'],
    lastAudit: '2026-03-12',
    issues: ['No Oeko-Tex', 'Energy audit overdue'],
  },
  {
    id: 'F-T3-003',
    name: 'Gazipur Yarn Mills',
    country: 'Bangladesh',
    countryCode: 'BD',
    city: 'Gazipur',
    address: 'Kaliakair',
    tier: 3,
    type: 'Spinning',
    hsCodes: ['5205', '5206'],
    workers: 560,
    certifications: ['Oeko-Tex'],
    complianceScore: 79,
    status: 'yellow',
    lat: 24.0023,
    lng: 90.4290,
    parentId: 'F-T2-001',
    children: ['F-T4-004'],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Cotton Yarn Ne 20-40'],
    capabilities: ['Ring Spinning'],
    lastAudit: '2026-05-30',
  },
  {
    id: 'F-T3-004',
    name: 'Narayanganj Spinners',
    country: 'Bangladesh',
    countryCode: 'BD',
    city: 'Narayanganj',
    address: 'Rupganj',
    tier: 3,
    type: 'Spinning',
    hsCodes: ['5205', '5206', '5509'],
    workers: 390,
    certifications: [],
    complianceScore: 54,
    status: 'red',
    lat: 23.7147,
    lng: 90.5158,
    parentId: 'F-T2-002',
    children: [],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Low-count Yarn'],
    capabilities: ['Open End Spinning'],
    lastAudit: '2026-12-18',
    issues: ['No certifications', 'Child labor risk', 'No wastewater treatment'],
  },
  // TIER 4 - Raw Materials
  {
    id: 'F-T4-001',
    name: 'Punjab Cotton Ginners',
    country: 'Pakistan',
    countryCode: 'PK',
    city: 'Multan',
    address: 'Vehari Road',
    tier: 4,
    type: 'Ginning',
    hsCodes: ['5201', '5202', '5203'],
    workers: 180,
    certifications: ['BCI'],
    complianceScore: 72,
    status: 'yellow',
    lat: 30.1575,
    lng: 71.5249,
    parentId: 'F-T3-002',
    children: [],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Raw Cotton', 'Cotton Lint'],
    capabilities: ['Ginning', 'Baling'],
    lastAudit: '2026-02-22',
  },
  {
    id: 'F-T4-002',
    name: 'Sindh Cotton Farms',
    country: 'Pakistan',
    countryCode: 'PK',
    city: 'Hyderabad',
    address: 'Tando Jam',
    tier: 4,
    type: 'Farm',
    hsCodes: ['5201'],
    workers: 85,
    certifications: ['Organic', 'BCI'],
    complianceScore: 91,
    status: 'green',
    lat: 25.3960,
    lng: 68.3578,
    parentId: 'F-T2-004',
    children: [],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Organic Cotton'],
    capabilities: ['Farming', 'Harvesting'],
    lastAudit: '2026-08-05',
  },
  {
    id: 'F-T4-003',
    name: 'Mekong Cotton',
    country: 'Vietnam',
    countryCode: 'VN',
    city: 'Can Tho',
    address: 'Cai Rang',
    tier: 4,
    type: 'Fiber Supplier',
    hsCodes: ['5201', '5203'],
    workers: 120,
    certifications: ['USDA Organic'],
    complianceScore: 87,
    status: 'green',
    lat: 10.0452,
    lng: 105.7469,
    parentId: 'F-T3-001',
    children: [],
    importDutyEU: 0,
    importDutyUK: 2.5,
    products: ['Cotton Fiber'],
    capabilities: ['Ginning'],
    lastAudit: '2026-06-14',
  },
  {
    id: 'F-T4-004',
    name: 'Uzbek Cotton Import',
    country: 'Bangladesh',
    countryCode: 'BD',
    city: 'Chittagong',
    address: 'Port Area',
    tier: 4,
    type: 'Importer',
    hsCodes: ['5201', '5203'],
    workers: 45,
    certifications: [],
    complianceScore: 61,
    status: 'yellow',
    lat: 22.3569,
    lng: 91.7832,
    parentId: 'F-T3-003',
    children: [],
    importDutyEU: 0,
    importDutyUK: 0,
    products: ['Imported Cotton'],
    capabilities: ['Import', 'Trading'],
    lastAudit: '2026-01-10',
    issues: ['Uzbek cotton - forced labor concerns'],
  },
  // TIER 1 - Global Manufacturers
  {
    id: 'F-T1-004', name: 'Istanbul Apparel Works', country: 'Turkey', countryCode: 'TR', city: 'Istanbul', address: 'Zeytinburnu, Istanbul', tier: 1, type: 'Cut & Sew',
    hsCodes: ['6109', '6110', '6203', '6204'], workers: 1200, certifications: ['BSCI', 'Oeko-Tex', 'GOTS', 'Sedex'], complianceScore: 89, status: 'green',
    lat: 41.0082, lng: 28.9784, children: ['F-T2-005', 'F-T2-006'], importDutyEU: 0, importDutyUK: 0,
    products: ['T-Shirts', 'Jeans', 'Outerwear'], capabilities: ['Cutting', 'Sewing', 'Washing', 'Embroidery'], lastAudit: '2026-09-15',
  },
  {
    id: 'F-T1-005', name: 'Porto Textile Group', country: 'Portugal', countryCode: 'PT', city: 'Porto', address: 'Matosinhos', tier: 1, type: 'Full Package',
    hsCodes: ['6109', '6110', '6203'], workers: 450, certifications: ['GOTS', 'OEKO-TEX', 'BCI', 'EU Ecolabel'], complianceScore: 94, status: 'green',
    lat: 41.1579, lng: -8.6291, children: ['F-T2-007'], importDutyEU: 0, importDutyUK: 0,
    products: ['Premium Denim', 'Organic Cotton'], capabilities: ['Design', 'Sample', 'Production', 'Sustainable Dyeing'], lastAudit: '2026-10-01',
  },
  {
    id: 'F-T1-006', name: 'Milan Fashion House', country: 'Italy', countryCode: 'IT', city: 'Milan', address: 'Via Tortona', tier: 1, type: 'Luxury Manufacturing',
    hsCodes: ['6104', '6105', '6203'], workers: 280, certifications: ['GOTS', 'Fair Trade', 'Made in Italy'], complianceScore: 96, status: 'green',
    lat: 45.4642, lng: 9.1900, children: ['F-T2-008'], importDutyEU: 0, importDutyUK: 0,
    products: ['Luxury Shirts', 'Tailored Jackets'], capabilities: ['Pattern', 'Sample', 'Bespoke Production', 'Quality Control'], lastAudit: '2026-08-28',
  },
  {
    id: 'F-T1-007', name: 'Tirupur Knit Exports', country: 'India', countryCode: 'IN', city: 'Tirupur', address: 'Tirupur Export Zone', tier: 1, type: 'Knitwear',
    hsCodes: ['6109', '6110', '6115'], workers: 3500, certifications: ['WRAP', 'BSCI', 'GOTS', 'Fair Trade'], complianceScore: 82, status: 'yellow',
    lat: 11.1085, lng: 77.3411, children: ['F-T2-009', 'F-T3-005'], importDutyEU: 0, importDutyUK: 0,
    products: ['Knitwear', 'T-Shirts', 'Sweaters'], capabilities: ['Knitting', 'Dyeing', 'Sewing', 'Printing'], lastAudit: '2026-07-10',
    issues: ['Wastewater treatment capacity'],
  },
  {
    id: 'F-T1-008', name: 'Jakarta Garment Solutions', country: 'Indonesia', countryCode: 'ID', city: 'Jakarta', address: 'Cengkareng', tier: 1, type: 'Cut & Sew',
    hsCodes: ['6109', '6110', '6203'], workers: 1800, certifications: ['BSCI', 'Oeko-Tex'], complianceScore: 78, status: 'yellow',
    lat: -6.2088, lng: 106.8456, children: ['F-T2-010'], importDutyEU: 0, importDutyUK: 0,
    products: ['Casual Wear', 'Activewear'], capabilities: ['Cutting', 'Sewing', 'Packaging'], lastAudit: '2026-05-15',
  },
  {
    id: 'F-T1-009', name: 'Colombo Apparel Ltd', country: 'Sri Lanka', countryCode: 'LK', city: 'Colombo', address: 'Biyagama EPZ', tier: 1, type: 'Full Package',
    hsCodes: ['6104', '6105', '6203'], workers: 2200, certifications: ['WRAP', 'BSCI', 'Higg', 'ISO 14001'], complianceScore: 91, status: 'green',
    lat: 6.9271, lng: 79.8612, children: ['F-T2-011'], importDutyEU: 0, importDutyUK: 0,
    products: ['Branded Apparel', 'Underwear'], capabilities: ['Design', 'Sample', 'Production', 'Quality'], lastAudit: '2026-09-20',
  },
  {
    id: 'F-T1-010', name: 'Addis Ababa Textiles', country: 'Ethiopia', countryCode: 'ET', city: 'Addis Ababa', address: 'Bole Lemi Industrial Park', tier: 1, type: 'Cut & Sew',
    hsCodes: ['6109', '6110', '6203'], workers: 1500, certifications: ['BSCI', 'WRAP'], complianceScore: 75, status: 'yellow',
    lat: 9.0192, lng: 38.7525, children: ['F-T2-012'], importDutyEU: 0, importDutyUK: 0,
    products: ['Basic Apparel', 'Workwear'], capabilities: ['Cutting', 'Sewing', 'Finishing'], lastAudit: '2026-04-05',
    issues: ['Limited traceability systems'],
  },
  {
    id: 'F-T1-011', name: 'Casablanca Fashion Hub', country: 'Morocco', countryCode: 'MA', city: 'Casablanca', address: 'Zenata Free Zone', tier: 1, type: 'Cut & Sew',
    hsCodes: ['6104', '6105', '6203'], workers: 950, certifications: ['BSCI', 'Oeko-Tex', 'GOTS'], complianceScore: 84, status: 'green',
    lat: 33.5731, lng: -7.5898, children: ['F-T2-013'], importDutyEU: 0, importDutyUK: 0,
    products: ['Denim', 'Shirts', 'Trousers'], capabilities: ['Cutting', 'Sewing', 'Washing', 'Finishing'], lastAudit: '2026-08-20',
  },
  // TIER 2 - Global Fabric Mills
  {
    id: 'F-T2-005', name: 'Bursa Denim Mills', country: 'Turkey', countryCode: 'TR', city: 'Bursa', address: 'Osmangazi', tier: 2, type: 'Denim Mill',
    hsCodes: ['5208', '5209', '5211'], workers: 680, certifications: ['Oeko-Tex', 'BCI', 'GOTS'], complianceScore: 88, status: 'green',
    lat: 40.1828, lng: 29.0665, parentId: 'F-T1-004', children: ['F-T3-006'], importDutyEU: 0, importDutyUK: 0,
    products: ['Stretch Denim', 'Rigid Denim', 'Colored Denim'], capabilities: ['Weaving', 'Dyeing', 'Finishing'], lastAudit: '2026-09-10',
  },
  {
    id: 'F-T2-006', name: 'Adana Cotton Weavers', country: 'Turkey', countryCode: 'TR', city: 'Adana', address: 'Seyhan', tier: 2, type: 'Weaving Mill',
    hsCodes: ['5208', '5209', '5512'], workers: 520, certifications: ['Oeko-Tex', 'BCI'], complianceScore: 83, status: 'green',
    lat: 37.0012, lng: 35.3213, parentId: 'F-T1-004', children: ['F-T3-007'], importDutyEU: 0, importDutyUK: 0,
    products: ['Cotton Poplin', 'Oxford', 'Twill'], capabilities: ['Weaving', 'Dyeing'], lastAudit: '2026-08-15',
  },
  {
    id: 'F-T2-007', name: 'Lisbon Sustainable Textiles', country: 'Portugal', countryCode: 'PT', city: 'Lisbon', address: 'Alcochete', tier: 2, type: 'Sustainable Fabric',
    hsCodes: ['5208', '5209', '5309'], workers: 320, certifications: ['GOTS', 'OEKO-TEX', 'EU Ecolabel', 'Cradle to Cradle'], complianceScore: 95, status: 'green',
    lat: 38.7223, lng: -9.1393, parentId: 'F-T1-005', children: ['F-T3-008'], importDutyEU: 0, importDutyUK: 0,
    products: ['Organic Denim', 'Linen Blend', 'Recycled Cotton'], capabilities: ['Sustainable Weaving', 'Natural Dyeing', 'Water Recycling'], lastAudit: '2026-10-05',
  },
  {
    id: 'F-T2-008', name: 'Prato Wool & Silk', country: 'Italy', countryCode: 'IT', city: 'Prato', address: 'Via Pistoiese', tier: 2, type: 'Luxury Fabric',
    hsCodes: ['5007', '5112', '5208'], workers: 180, certifications: ['GOTS', 'Made in Italy', 'Oeko-Tex'], complianceScore: 93, status: 'green',
    lat: 43.8808, lng: 11.0964, parentId: 'F-T1-006', children: ['F-T3-009'], importDutyEU: 0, importDutyUK: 0,
    products: ['Cashmere Blend', 'Silk Cotton', 'Fine Wool'], capabilities: ['Carding', 'Spinning', 'Weaving', 'Finishing'], lastAudit: '2026-09-28',
  },
  {
    id: 'F-T2-009', name: 'Erode Fabric Park', country: 'India', countryCode: 'IN', city: 'Erode', address: 'Tiruppur Road', tier: 2, type: 'Knit Fabric',
    hsCodes: ['6006', '6101', '6110'], workers: 1100, certifications: ['GOTS', 'Oeko-Tex', 'BCI'], complianceScore: 81, status: 'yellow',
    lat: 11.3410, lng: 77.7172, parentId: 'F-T1-007', children: ['F-T3-005'], importDutyEU: 0, importDutyUK: 0,
    products: ['Cotton Jersey', 'Rib Knit', 'Fleece'], capabilities: ['Knitting', 'Dyeing', 'Finishing'], lastAudit: '2026-06-15',
  },
  {
    id: 'F-T2-010', name: 'Bandung Weaving Co', country: 'Indonesia', countryCode: 'ID', city: 'Bandung', address: 'Cimahi', tier: 2, type: 'Weaving Mill',
    hsCodes: ['5208', '5209', '5407'], workers: 750, certifications: ['Oeko-Tex'], complianceScore: 74, status: 'yellow',
    lat: -6.9175, lng: 107.6191, parentId: 'F-T1-008', children: ['F-T3-010'], importDutyEU: 0, importDutyUK: 0,
    products: ['Poly-Cotton', 'Viscose'], capabilities: ['Weaving', 'Dyeing'], lastAudit: '2026-03-20',
    issues: ['Limited chemical management'],
  },
  {
    id: 'F-T2-011', name: 'Negombo Fabric Mills', country: 'Sri Lanka', countryCode: 'LK', city: 'Negombo', address: 'Free Trade Zone', tier: 2, type: 'Knit Fabric',
    hsCodes: ['6006', '6101'], workers: 600, certifications: ['WRAP', 'BSCI', 'Oeko-Tex'], complianceScore: 87, status: 'green',
    lat: 7.2088, lng: 79.8389, parentId: 'F-T1-009', children: ['F-T3-011'], importDutyEU: 0, importDutyUK: 0,
    products: ['Cotton Jersey', 'Interlock', 'Pique'], capabilities: ['Knitting', 'Dyeing', 'Finishing'], lastAudit: '2026-08-30',
  },
  {
    id: 'F-T2-012', name: 'Hawassa Textile Park', country: 'Ethiopia', countryCode: 'ET', city: 'Hawassa', address: 'Hawassa Industrial Park', tier: 2, type: 'Woven Fabric',
    hsCodes: ['5208', '5209'], workers: 400, certifications: ['BSCI'], complianceScore: 71, status: 'yellow',
    lat: 7.0622, lng: 38.4762, parentId: 'F-T1-010', children: ['F-T3-012'], importDutyEU: 0, importDutyUK: 0,
    products: ['Cotton Woven', 'Poly-Cotton'], capabilities: ['Weaving', 'Dyeing'], lastAudit: '2026-02-10',
    issues: ['Energy supply reliability'],
  },
  {
    id: 'F-T2-013', name: 'Tangier Denim Works', country: 'Morocco', countryCode: 'MA', city: 'Tangier', address: 'Tangier Med Zone', tier: 2, type: 'Denim Mill',
    hsCodes: ['5208', '5209', '5211'], workers: 550, certifications: ['BSCI', 'Oeko-Tex', 'GOTS'], complianceScore: 86, status: 'green',
    lat: 35.7595, lng: -5.8340, parentId: 'F-T1-011', children: ['F-T3-013'], importDutyEU: 0, importDutyUK: 0,
    products: ['Denim', 'Canvas', 'Twill'], capabilities: ['Weaving', 'Dyeing', 'Finishing'], lastAudit: '2026-09-05',
  },
  // TIER 3 - Global Yarn Spinners
  {
    id: 'F-T3-005', name: 'Coimbatore Spinners', country: 'India', countryCode: 'IN', city: 'Coimbatore', address: 'SIDCO', tier: 3, type: 'Spinning',
    hsCodes: ['5205', '5206', '5509'], workers: 850, certifications: ['GOTS', 'BCI', 'Oeko-Tex'], complianceScore: 84, status: 'green',
    lat: 11.0168, lng: 76.9558, parentId: 'F-T2-009', children: ['F-T4-005'], importDutyEU: 0, importDutyUK: 0,
    products: ['Cotton Yarn Ne 20-60', 'Organic Yarn', 'Combed Yarn'], capabilities: ['Ring Spinning', 'Compact Spinning'], lastAudit: '2026-08-20',
  },
  {
    id: 'F-T3-006', name: 'Izmir Yarn Industries', country: 'Turkey', countryCode: 'TR', city: 'Izmir', address: 'Aliaga', tier: 3, type: 'Spinning',
    hsCodes: ['5205', '5206'], workers: 620, certifications: ['BCI', 'Oeko-Tex'], complianceScore: 86, status: 'green',
    lat: 38.4237, lng: 27.1428, parentId: 'F-T2-005', children: ['F-T4-006'], importDutyEU: 0, importDutyUK: 0,
    products: ['Open End Yarn', 'Ring Spun', 'Slub Yarn'], capabilities: ['Open End', 'Ring Spinning'], lastAudit: '2026-09-12',
  },
  {
    id: 'F-T3-007', name: 'Cairo Cotton Spinners', country: 'Egypt', countryCode: 'EG', city: 'Cairo', address: '10th of Ramadan City', tier: 3, type: 'Spinning',
    hsCodes: ['5205', '5206'], workers: 700, certifications: ['BCI', 'Oeko-Tex'], complianceScore: 79, status: 'yellow',
    lat: 30.0444, lng: 31.2357, parentId: 'F-T2-006', children: ['F-T4-007'], importDutyEU: 0, importDutyUK: 0,
    products: ['Egyptian Cotton Yarn', 'Long Staple Yarn'], capabilities: ['Ring Spinning', 'Gassing'], lastAudit: '2026-05-15',
  },
  {
    id: 'F-T3-008', name: 'Porto Organic Yarn', country: 'Portugal', countryCode: 'PT', city: 'Porto', address: 'Valongo', tier: 3, type: 'Organic Spinning',
    hsCodes: ['5205', '5206'], workers: 280, certifications: ['GOTS', 'OEKO-TEX', 'EU Ecolabel'], complianceScore: 92, status: 'green',
    lat: 41.1500, lng: -8.6000, parentId: 'F-T2-007', children: ['F-T4-008'], importDutyEU: 0, importDutyUK: 0,
    products: ['Organic Cotton Yarn', 'Recycled Cotton Yarn'], capabilities: ['Ring Spinning', 'Recycling'], lastAudit: '2026-10-10',
  },
  {
    id: 'F-T3-009', name: 'Biella Fine Yarns', country: 'Italy', countryCode: 'IT', city: 'Biella', address: 'Strada Provinciale', tier: 3, type: 'Luxury Spinning',
    hsCodes: ['5006', '5106', '5205'], workers: 150, certifications: ['GOTS', 'Made in Italy', 'Oeko-Tex'], complianceScore: 94, status: 'green',
    lat: 45.5665, lng: 8.0567, parentId: 'F-T2-008', children: ['F-T4-009'], importDutyEU: 0, importDutyUK: 0,
    products: ['Cashmere Yarn', 'Silk Blend', 'Merino Wool'], capabilities: ['Worsted Spinning', 'Woolen Spinning'], lastAudit: '2026-09-25',
  },
  {
    id: 'F-T3-010', name: 'Surakarta Viscose', country: 'Indonesia', countryCode: 'ID', city: 'Surakarta', address: 'Sukoharjo', tier: 3, type: 'Man-Made Fiber',
    hsCodes: ['5509', '5403'], workers: 900, certifications: ['Oeko-Tex'], complianceScore: 76, status: 'yellow',
    lat: -7.5565, lng: 110.8317, parentId: 'F-T2-010', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Viscose Yarn', 'Modal Yarn'], capabilities: ['Spinning', 'Texturizing'], lastAudit: '2026-04-20',
    issues: ['Chemical effluent management'],
  },
  {
    id: 'F-T3-011', name: 'Galle Cotton Spinners', country: 'Sri Lanka', countryCode: 'LK', city: 'Galle', address: 'Galle District', tier: 3, type: 'Spinning',
    hsCodes: ['5205', '5206'], workers: 350, certifications: ['BSCI', 'Oeko-Tex', 'GOTS'], complianceScore: 88, status: 'green',
    lat: 6.0329, lng: 80.2168, parentId: 'F-T2-011', children: ['F-T4-010'], importDutyEU: 0, importDutyUK: 0,
    products: ['Cotton Yarn', 'Organic Cotton Yarn'], capabilities: ['Ring Spinning', 'Compact Spinning'], lastAudit: '2026-08-25',
  },
  {
    id: 'F-T3-012', name: 'Arba Minch Cotton', country: 'Ethiopia', countryCode: 'ET', city: 'Arba Minch', address: 'SNNPR Region', tier: 3, type: 'Ginning & Spinning',
    hsCodes: ['5201', '5205'], workers: 220, certifications: ['BCI'], complianceScore: 68, status: 'yellow',
    lat: 6.0335, lng: 37.5500, parentId: 'F-T2-012', children: ['F-T4-011'], importDutyEU: 0, importDutyUK: 0,
    products: ['Raw Cotton', 'Carded Yarn'], capabilities: ['Ginning', 'Carding', 'Spinning'], lastAudit: '2026-01-15',
    issues: ['Limited certification coverage', 'Equipment aging'],
  },
  {
    id: 'F-T3-013', name: 'Fes Wool & Cotton', country: 'Morocco', countryCode: 'MA', city: 'Fes', address: 'Fes Industrial Zone', tier: 3, type: 'Spinning',
    hsCodes: ['5205', '5106'], workers: 480, certifications: ['BSCI', 'Oeko-Tex'], complianceScore: 82, status: 'green',
    lat: 34.0181, lng: -5.0078, parentId: 'F-T2-013', children: ['F-T4-012'], importDutyEU: 0, importDutyUK: 0,
    products: ['Cotton Yarn', 'Wool Blend'], capabilities: ['Ring Spinning', 'Twisting'], lastAudit: '2026-08-18',
  },
  // TIER 4 - Global Raw Materials
  {
    id: 'F-T4-005', name: 'Texas Cotton Growers', country: 'USA', countryCode: 'US', city: 'Lubbock', address: 'Texas High Plains', tier: 4, type: 'Cotton Farm',
    hsCodes: ['5201', '5203'], workers: 85, certifications: ['USDA Organic', 'BCI', 'Supima'], complianceScore: 90, status: 'green',
    lat: 33.5779, lng: -101.8552, parentId: 'F-T3-005', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Pima Cotton', 'Upland Cotton', 'Organic Cotton'], capabilities: ['Farming', 'Ginning'], lastAudit: '2026-10-15',
  },
  {
    id: 'F-T4-006', name: 'Aegean Cotton Farms', country: 'Turkey', countryCode: 'TR', city: 'Izmir', address: 'Aegean Region', tier: 4, type: 'Cotton Farm',
    hsCodes: ['5201', '5203'], workers: 120, certifications: ['BCI', 'ISO 14001'], complianceScore: 85, status: 'green',
    lat: 38.3000, lng: 27.1000, parentId: 'F-T3-006', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Aegean Cotton', 'Organic Cotton'], capabilities: ['Farming', 'Ginning'], lastAudit: '2026-09-20',
  },
  {
    id: 'F-T4-007', name: 'Nile Delta Cotton', country: 'Egypt', countryCode: 'EG', city: 'Alexandria', address: 'Kafr El Dawar', tier: 4, type: 'Cotton Farm',
    hsCodes: ['5201', '5203'], workers: 200, certifications: ['Cotton Egypt Association', 'BCI'], complianceScore: 88, status: 'green',
    lat: 31.1336, lng: 29.9500, parentId: 'F-T3-007', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Extra Long Staple Cotton', 'Giza Cotton'], capabilities: ['Farming', 'Ginning', 'Classing'], lastAudit: '2026-08-10',
  },
  {
    id: 'F-T4-008', name: 'Alentejo Organic Farms', country: 'Portugal', countryCode: 'PT', city: 'Evora', address: 'Alentejo Region', tier: 4, type: 'Organic Farm',
    hsCodes: ['5201', '5203'], workers: 45, certifications: ['GOTS', 'EU Organic', 'BCI'], complianceScore: 93, status: 'green',
    lat: 38.5667, lng: -7.9000, parentId: 'F-T3-008', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Organic Cotton', 'Regenerative Cotton'], capabilities: ['Organic Farming', 'Ginning'], lastAudit: '2026-10-20',
  },
  {
    id: 'F-T4-009', name: 'Australian Merino Station', country: 'Australia', countryCode: 'AU', city: 'Sydney', address: 'New South Wales', tier: 4, type: 'Wool Farm',
    hsCodes: ['5101', '5103'], workers: 60, certifications: ['Woolmark', 'RWS', 'GOTS'], complianceScore: 91, status: 'green',
    lat: -33.8688, lng: 151.2093, parentId: 'F-T3-009', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Merino Wool', 'Superfine Wool', 'Organic Wool'], capabilities: ['Shearing', 'Classing', 'Baling'], lastAudit: '2026-09-28',
  },
  {
    id: 'F-T4-010', name: 'Ceylon Cotton Estates', country: 'Sri Lanka', countryCode: 'LK', city: 'Jaffna', address: 'Northern Province', tier: 4, type: 'Cotton Farm',
    hsCodes: ['5201', '5203'], workers: 150, certifications: ['GOTS', 'BCI'], complianceScore: 86, status: 'green',
    lat: 9.6615, lng: 80.0255, parentId: 'F-T3-011', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Rain-Fed Cotton', 'Organic Cotton'], capabilities: ['Farming', 'Ginning'], lastAudit: '2026-08-15',
  },
  {
    id: 'F-T4-011', name: 'Omo Valley Cotton', country: 'Ethiopia', countryCode: 'ET', city: 'Jinka', address: 'SNNPR', tier: 4, type: 'Cotton Farm',
    hsCodes: ['5201', '5203'], workers: 80, certifications: ['BCI'], complianceScore: 65, status: 'yellow',
    lat: 5.7900, lng: 36.5500, parentId: 'F-T3-012', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Conventional Cotton'], capabilities: ['Farming', 'Ginning'], lastAudit: '2026-12-20',
    issues: ['Limited irrigation', 'Low certification coverage'],
  },
  {
    id: 'F-T4-012', name: 'Marrakech Wool Coop', country: 'Morocco', countryCode: 'MA', city: 'Marrakech', address: 'Atlas Mountains', tier: 4, type: 'Wool Farm',
    hsCodes: ['5101', '5103'], workers: 35, certifications: ['RWS'], complianceScore: 78, status: 'yellow',
    lat: 31.6295, lng: -7.9811, parentId: 'F-T3-013', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Atlas Wool', 'Sheep Wool'], capabilities: ['Shearing', 'Washing', 'Classing'], lastAudit: '2026-06-10',
  },
  {
    id: 'F-T4-013', name: 'Shandong Cotton Group', country: 'China', countryCode: 'CN', city: 'Jinan', address: 'Shandong Province', tier: 4, type: 'Cotton Farm & Processor',
    hsCodes: ['5201', '5203'], workers: 350, certifications: ['BCI', 'Oeko-Tex'], complianceScore: 73, status: 'yellow',
    lat: 36.6512, lng: 117.1201, parentId: 'F-T3-003', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Conventional Cotton', 'Organic Cotton'], capabilities: ['Farming', 'Ginning', 'Processing'], lastAudit: '2026-03-15',
    issues: ['Water usage concerns', 'Chemical management'],
  },
  {
    id: 'F-T4-014', name: 'Mato Grosso Cotton', country: 'Brazil', countryCode: 'BR', city: 'Sorriso', address: 'Mato Grosso State', tier: 4, type: 'Cotton Farm',
    hsCodes: ['5201', '5203'], workers: 120, certifications: ['BCI', 'ABRAPA'], complianceScore: 80, status: 'green',
    lat: -12.5560, lng: -55.7080, parentId: 'F-T3-002', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Brazilian Cotton', 'Organic Cotton'], capabilities: ['Farming', 'Ginning'], lastAudit: '2026-08-05',
  },
  {
    id: 'F-T4-015', name: 'New South Wales Merino', country: 'Australia', countryCode: 'AU', city: 'Canberra', address: 'NSW Tablelands', tier: 4, type: 'Wool Farm',
    hsCodes: ['5101', '5103'], workers: 45, certifications: ['Woolmark', 'RWS'], complianceScore: 89, status: 'green',
    lat: -35.2809, lng: 149.1300, parentId: 'F-T3-009', children: [], importDutyEU: 0, importDutyUK: 0,
    products: ['Fine Merino', 'Superfine Merino'], capabilities: ['Shearing', 'Classing'], lastAudit: '2026-09-15',
  },
];

// RFQ / Quote / Purchase Order mock data
const mockRFQs: RFQ[] = [
  {
    id: 'RFQ-2026-001',
    title: 'Q2 Organic Cotton T-Shirts',
    buyer: 'Global Brand Workspace',
    product: 'Organic Cotton T-Shirt',
    category: 'Apparel',
    qty: 5000,
    targetPrice: 17.50,
    deliveryDate: '2026-10-15',
    hsCode: '6109',
    certifications: ['GOTS', 'Oeko-Tex', 'Fair Trade'],
    materials: ['100% Organic Cotton'],
    status: 'quoted',
    sentDate: '2026-08-05',
    deadline: '2026-08-12',
    quotes: [],
    awardedTo: 'F-T1-001',
    poGenerated: true,
  },
  {
    id: 'RFQ-2026-002',
    title: 'Recycled Fleece Hoodies',
    buyer: 'Mountain Gear Co',
    product: 'Recycled Fleece Hoodie',
    category: 'Apparel',
    qty: 3200,
    targetPrice: 42.00,
    deliveryDate: '2026-11-01',
    hsCode: '6110',
    certifications: ['GRS', 'Oeko-Tex'],
    materials: ['92% rPET', '8% Elastane'],
    status: 'quoting',
    sentDate: '2026-08-10',
    deadline: '2026-08-17',
    quotes: [],
  },
  {
    id: 'RFQ-2026-003',
    title: 'Linen Summer Dresses',
    buyer: 'Reformation',
    product: 'Linen Dress',
    category: 'Apparel',
    qty: 1800,
    targetPrice: 38.50,
    deliveryDate: '2026-10-30',
    hsCode: '6204',
    certifications: ['European Flax', 'Oeko-Tex'],
    materials: ['100% European Linen'],
    status: 'sent',
    sentDate: '2026-08-12',
    deadline: '2026-08-19',
    quotes: [],
  },
];

const mockQuotes: Quote[] = [
  {
    id: 'Q-001',
    rfqId: 'RFQ-2026-001',
    factoryId: 'F-T1-001',
    factoryName: 'Dhaka Apparel Ltd',
    factoryCountry: 'Bangladesh',
    unitPrice: 16.80,
    totalPrice: 84000,
    deliveryWeeks: 6,
    sampleLeadTime: 2,
    moq: 3000,
    status: 'accepted',
    submittedAt: '2026-08-08',
    validUntil: '2026-08-15',
    notes: 'Includes GOTS certified organic cotton. Can provide full traceability.',
    complianceDocs: ['GOTS', 'BSCI', 'WRAP'],
    dppIncluded: true,
  },
  {
    id: 'Q-002',
    rfqId: 'RFQ-2026-001',
    factoryId: 'F-T1-002',
    factoryName: 'Saigon Garments Co',
    factoryCountry: 'Vietnam',
    unitPrice: 18.20,
    totalPrice: 91000,
    deliveryWeeks: 5,
    sampleLeadTime: 1,
    moq: 2000,
    status: 'rejected',
    submittedAt: '2026-08-09',
    validUntil: '2026-08-16',
    notes: 'Higher price but faster delivery. EVFTA duty free.',
    complianceDocs: ['SA8000', 'ISO 14001'],
    dppIncluded: true,
  },
  {
    id: 'Q-003',
    rfqId: 'RFQ-2026-001',
    factoryId: 'F-T1-003',
    factoryName: 'Karachi Textiles',
    factoryCountry: 'Pakistan',
    unitPrice: 15.50,
    totalPrice: 77500,
    deliveryWeeks: 7,
    sampleLeadTime: 3,
    moq: 4000,
    status: 'expired',
    submittedAt: '2026-08-07',
    validUntil: '2026-08-14',
    notes: 'Lowest price but longer lead time. GOTS certified.',
    complianceDocs: ['GOTS', 'Fair Trade'],
    dppIncluded: false,
  },
  {
    id: 'Q-004',
    rfqId: 'RFQ-2026-002',
    factoryId: 'F-T1-002',
    factoryName: 'Saigon Garments Co',
    factoryCountry: 'Vietnam',
    unitPrice: 39.50,
    totalPrice: 126400,
    deliveryWeeks: 5,
    sampleLeadTime: 2,
    moq: 1500,
    status: 'submitted',
    submittedAt: '2026-08-11',
    validUntil: '2026-08-18',
    notes: 'GRS certified recycled fleece. Full DPP available.',
    complianceDocs: ['GRS', 'Oeko-Tex', 'Higg'],
    dppIncluded: true,
  },
  {
    id: 'Q-005',
    rfqId: 'RFQ-2026-002',
    factoryId: 'F-T1-001',
    factoryName: 'Dhaka Apparel Ltd',
    factoryCountry: 'Bangladesh',
    unitPrice: 41.00,
    totalPrice: 131200,
    deliveryWeeks: 6,
    sampleLeadTime: 2,
    moq: 2000,
    status: 'submitted',
    submittedAt: '2026-08-12',
    validUntil: '2026-08-19',
    notes: 'Can source rPET locally. DPP in progress.',
    complianceDocs: ['WRAP', 'BSCI'],
    dppIncluded: false,
    subChain: {
      tier2: ['F-T2-001', 'F-T2-002'],
      tier3: ['F-T3-001', 'F-T3-002'],
      tier4: ['F-T4-001'],
      dppCompleteness: 62,
      eprRiskScore: 'medium',
      missingCerts: ['WRAP'],
      chainComplianceAvg: 79,
    },
  },
];

const mockPurchaseOrders: PurchaseOrder[] = [
  {
    id: 'PO-2026-001',
    poNumber: 'PO-2026-8847',
    rfqId: 'RFQ-2026-001',
    buyer: 'Global Brand Workspace',
    supplierId: 'F-T1-001',
    supplierName: 'Dhaka Apparel Ltd',
    product: 'Organic Cotton T-Shirt',
    qty: 5000,
    unitPrice: 16.80,
    totalValue: 84000,
    currency: 'USD',
    status: 'in_production',
    orderDate: '2026-08-15',
    deliveryDate: '2026-10-15',
    incoterm: 'FOB',
    paymentTerms: 'Net 60',
    dppStatus: 'verified',
    complianceStatus: 'approved',
    subOrders: [
      { id: 'SO-001', poId: 'PO-2026-001', tier: 2, supplierName: 'Jamuna Denim Mills', supplierCountry: 'Bangladesh', product: 'Organic Cotton Fabric', qty: 5200, status: 'delivered', complianceScore: 85, dppLinked: true },
      { id: 'SO-002', poId: 'PO-2026-001', tier: 3, supplierName: 'Gazipur Yarn Mills', supplierCountry: 'Bangladesh', product: 'Organic Cotton Yarn', qty: 1800, status: 'delivered', complianceScore: 79, dppLinked: true },
      { id: 'SO-003', poId: 'PO-2026-001', tier: 4, supplierName: 'Punjab Cotton Ginners', supplierCountry: 'Pakistan', product: 'Raw Cotton', qty: 2100, status: 'in_transit', complianceScore: 72, dppLinked: false },
    ],
    changes: [],
    notifications: [
      { id: 'N-001', poId: 'PO-2026-001', type: 'compliance', message: 'Tier 4 supplier missing DPP link - Punjab Cotton', severity: 'medium', createdAt: '2026-08-20', read: false, actionRequired: true },
      { id: 'N-002', poId: 'PO-2026-001', type: 'dpp', message: 'DPP verified for Tier 2 fabric mill', severity: 'low', createdAt: '2026-08-18', read: true, actionRequired: false },
    ],
  },
  {
    id: 'PO-2026-002',
    poNumber: 'PO-2026-8848',
    rfqId: 'RFQ-2026-002',
    buyer: 'Mountain Gear Co',
    supplierId: 'F-T1-002',
    supplierName: 'Saigon Garments Co',
    product: 'Recycled Fleece Hoodie',
    qty: 3200,
    unitPrice: 39.50,
    totalValue: 126400,
    currency: 'USD',
    status: 'acknowledged',
    orderDate: '2026-08-18',
    deliveryDate: '2026-11-01',
    incoterm: 'CIF',
    paymentTerms: 'Net 45',
    dppStatus: 'draft',
    complianceStatus: 'pending',
    subOrders: [
      { id: 'SO-004', poId: 'PO-2026-002', tier: 2, supplierName: 'Vietnam Textile Corp', supplierCountry: 'Vietnam', product: 'Recycled Fleece Fabric', qty: 3500, status: 'in_production', complianceScore: 94, dppLinked: true },
      { id: 'SO-005', poId: 'PO-2026-002', tier: 3, supplierName: 'Saigon Yarn Co', supplierCountry: 'Vietnam', product: 'rPET Yarn', qty: 1200, status: 'in_production', complianceScore: 89, dppLinked: true },
    ],
    changes: [],
    notifications: [
      { id: 'N-003', poId: 'PO-2026-002', type: 'risk', message: 'Tier 3 yarn supplier energy usage 15% above target', severity: 'medium', createdAt: '2026-08-22', read: false, actionRequired: false },
    ],
  },
  {
    id: 'PO-2026-003',
    poNumber: 'PO-2026-8849',
    rfqId: '',
    buyer: 'Reformation',
    supplierId: 'F-T1-001',
    supplierName: 'Dhaka Apparel Ltd',
    product: 'Linen Dress',
    qty: 1800,
    unitPrice: 52.50,
    totalValue: 94500,
    currency: 'USD',
    status: 'qc',
    orderDate: '2026-08-10',
    deliveryDate: '2026-09-12',
    incoterm: 'FOB',
    paymentTerms: 'Net 60',
    dppStatus: 'draft',
    complianceStatus: 'flagged',
    subOrders: [
      { id: 'SO-006', poId: 'PO-2026-003', tier: 2, supplierName: 'Bengal Knit Fabrics', supplierCountry: 'Bangladesh', product: 'Linen Blend Fabric', qty: 2000, status: 'delivered', complianceScore: 71, dppLinked: false },
    ],
    changes: [
      { id: 'C-001', poId: 'PO-2026-003', type: 'delivery', oldValue: '2026-09-10', newValue: '2026-09-12', requestedBy: 'supplier', requestedAt: '2026-08-25', status: 'approved', reason: 'Fabric delay from Tier 2' },
    ],
    notifications: [
      { id: 'N-004', poId: 'PO-2026-003', type: 'compliance', message: 'Tier 2 supplier missing GOTS certification', severity: 'high', createdAt: '2026-08-21', read: false, actionRequired: true },
      { id: 'N-005', poId: 'PO-2026-003', type: 'delay', message: 'Delivery delayed by 2 days - approved', severity: 'low', createdAt: '2026-08-25', read: true, actionRequired: false },
    ],
  },
];

// Lab Dip & Sample Mock Data
const mockLabDips: LabDip[] = [
  { id: 'LD-001', poId: 'PO-2026-001', color: 'Natural', pantone: '12-4302', fabric: 'Organic Cotton Jersey', status: 'approved', submittedBy: 'Dhaka Apparel Ltd', submittedAt: '2026-08-10', reviewedBy: 'Sarah Chen', reviewedAt: '2026-08-12', comments: ['Color slightly warm, approve with note', 'Approved for bulk production'], attachments: ['lab-dip-001.jpg', 'spectral-report.pdf'], batch: 'BD-2026-A', dyeLot: 'DL-2608-001' },
  { id: 'LD-002', poId: 'PO-2026-001', color: 'Heather Grey', pantone: '16-0000', fabric: 'Recycled Fleece', status: 'revision', submittedBy: 'Dhaka Apparel Ltd', submittedAt: '2026-08-15', comments: ['Too dark vs target', 'Please resubmit with 15% lighter shade'], attachments: ['lab-dip-002.jpg'], batch: 'BD-2026-B', dyeLot: 'DL-2608-002' },
  { id: 'LD-003', poId: 'PO-2026-002', color: 'Sage', pantone: '15-6316', fabric: 'Linen Blend', status: 'submitted', submittedBy: 'Saigon Garments', submittedAt: '2026-08-18', comments: [], attachments: ['lab-dip-003.jpg'], batch: 'SG-2026-A', dyeLot: 'DL-2608-003' },
];

const mockSamples: SampleApproval[] = [
  { id: 'SA-001', poId: 'PO-2026-001', type: 'fit', status: 'approved', size: 'M', qty: 3, submittedBy: 'Dhaka Apparel Ltd', submittedAt: '2026-08-14', reviewedBy: 'Marcus Johnson', reviewedAt: '2026-08-16', comments: ['Fit is good, approve for size set'], attachments: ['fit-sample-001.jpg'], dueDate: '2026-08-20' },
  { id: 'SA-002', poId: 'PO-2026-001', type: 'size_set', status: 'submitted', qty: 15, submittedBy: 'Dhaka Apparel Ltd', submittedAt: '2026-08-20', comments: [], attachments: ['size-set-001.jpg', 'measurement-sheet.xlsx'], dueDate: '2026-08-25' },
  { id: 'SA-003', poId: 'PO-2026-002', type: 'pp', status: 'conditional', qty: 50, submittedBy: 'Saigon Garments', submittedAt: '2026-08-22', reviewedBy: 'Sarah Chen', reviewedAt: '2026-08-24', comments: ['Seam tension issue on sleeve', 'Approve with corrective action: adjust stitch density'], attachments: ['pp-sample-001.jpg', 'qc-report.pdf'], dueDate: '2026-08-28' },
  { id: 'SA-004', poId: 'PO-2026-003', type: 'top', status: 'requested', qty: 5, submittedBy: 'Karachi Textiles', submittedAt: '2026-08-25', comments: [], attachments: [], dueDate: '2026-09-01' },
];

// Financial Mock Data
const mockInvoices: Invoice[] = [
  {
    id: 'INV-001', poId: 'PO-2026-001', invoiceNumber: 'INV-2026-001-BD', supplier: 'Dhaka Apparel Ltd', amount: 25200, currency: 'USD', status: 'paid', issueDate: '2026-08-15', dueDate: '2026-09-15', paidDate: '2026-08-20',
    items: [{ description: 'Organic Cotton Tee (Deposit 30%)', qty: 5000, unitPrice: 16.80, total: 25200 }],
    milestones: [{ stage: 'Deposit', percent: 30, amount: 25200, status: 'paid' }, { stage: 'Production', percent: 50, amount: 42000, status: 'pending' }, { stage: 'Shipment', percent: 20, amount: 16800, status: 'pending' }]
  },
  {
    id: 'INV-002', poId: 'PO-2026-002', invoiceNumber: 'INV-2026-002-VN', supplier: 'Saigon Garments Co', amount: 37920, currency: 'USD', status: 'sent', issueDate: '2026-08-20', dueDate: '2026-09-20',
    items: [{ description: 'Recycled Fleece Hoodie (Deposit 30%)', qty: 3200, unitPrice: 39.50, total: 37920 }],
    milestones: [{ stage: 'Deposit', percent: 30, amount: 37920, status: 'sent' }, { stage: 'Production', percent: 50, amount: 63200, status: 'pending' }, { stage: 'Shipment', percent: 20, amount: 25280, status: 'pending' }]
  },
  {
    id: 'INV-003', poId: 'PO-2026-003', invoiceNumber: 'INV-2026-003-PK', supplier: 'Karachi Textiles', amount: 28350, currency: 'USD', status: 'overdue', issueDate: '2026-08-10', dueDate: '2026-09-10',
    items: [{ description: 'Linen Dress (Deposit 30%)', qty: 1800, unitPrice: 52.50, total: 28350 }],
    milestones: [{ stage: 'Deposit', percent: 30, amount: 28350, status: 'overdue' }, { stage: 'Production', percent: 50, amount: 47250, status: 'pending' }, { stage: 'Shipment', percent: 20, amount: 18900, status: 'pending' }]
  },
];

const mockPayments: Payment[] = [
  { id: 'PAY-001', invoiceId: 'INV-001', amount: 25200, method: 'wire', status: 'completed', date: '2026-08-20', reference: 'WIRE-20260820-001' },
  { id: 'PAY-002', invoiceId: 'INV-002', amount: 37920, method: 'lc', status: 'pending', date: '2026-08-25', reference: 'LC-20260825-002' },
];

// Document Uploads Mock
const mockDocuments: UploadedDoc[] = [
  { id: 'DOC-001', name: 'GOTS_Certificate_2026.pdf', type: 'cert', factoryId: 'F-T1-001', url: '/docs/gots-001.pdf', uploadedAt: '2026-08-05', uploadedBy: 'Dhaka Admin', status: 'valid', expiryDate: '2026-08-05' },
  { id: 'DOC-002', name: 'BSCI_Audit_Report.pdf', type: 'audit', factoryId: 'F-T1-001', url: '/docs/bsci-001.pdf', uploadedAt: '2026-08-06', uploadedBy: 'Dhaka Admin', status: 'valid', expiryDate: '2026-02-06' },
  { id: 'DOC-003', name: 'Tech_Pack_Organic_Tee_v3.pdf', type: 'tech_pack', poId: 'PO-2026-001', url: '/docs/tp-001.pdf', uploadedAt: '2026-08-08', uploadedBy: 'Global Brand Design', status: 'valid' },
  { id: 'DOC-004', name: 'Lab_Dip_Heather_002.jpg', type: 'lab_dip', poId: 'PO-2026-001', url: '/docs/ld-002.jpg', uploadedAt: '2026-08-15', uploadedBy: 'Dhaka Lab', status: 'valid' },
  { id: 'DOC-005', name: 'Fit_Sample_M_001.jpg', type: 'sample', poId: 'PO-2026-001', url: '/docs/fs-001.jpg', uploadedAt: '2026-08-14', uploadedBy: 'Dhaka QC', status: 'valid' },
  { id: 'DOC-006', name: 'DPP_Organic_Tee_001.json', type: 'dpp', poId: 'PO-2026-001', url: '/docs/dpp-001.json', uploadedAt: '2026-08-22', uploadedBy: 'System', status: 'valid' },
  { id: 'DOC-007', name: 'SA8000_Certificate.pdf', type: 'cert', factoryId: 'F-T1-002', url: '/docs/sa8000-002.pdf', uploadedAt: '2026-08-10', uploadedBy: 'Saigon Admin', status: 'valid', expiryDate: '2026-08-10' },
  { id: 'DOC-008', name: 'Invoice_PO001_Deposit.pdf', type: 'invoice', poId: 'PO-2026-001', url: '/docs/inv-001.pdf', uploadedAt: '2026-08-15', uploadedBy: 'Dhaka Finance', status: 'valid' },
];

// Notifications
const mockNotifications: AppNotification[] = [
  { id: 'N-001', type: 'order', title: 'New PO Awarded', message: 'Dhaka Apparel Ltd accepted PO-2026-001 for 5000 Organic Cotton Tees', severity: 'success', read: false, createdAt: '2026-08-20 09:23', actor: 'Dhaka Apparel Ltd', link: '/orders/PO-2026-001' },
  { id: 'N-002', type: 'compliance', title: 'Certificate Expiring', message: 'BSCI audit for Dhaka Apparel Ltd expires in 14 days (2026-02-06)', severity: 'warning', read: false, createdAt: '2026-01-22 14:15', actor: 'System', link: '/compliance/F-T1-001' },
  { id: 'N-003', type: 'rfq', title: 'New Quote Received', message: 'Saigon Garments Co submitted quote for RFQ-2026-002: $39.50/unit', severity: 'info', read: true, createdAt: '2026-08-11 10:45', actor: 'Saigon Garments Co', link: '/quotes/Q-004' },
  { id: 'N-004', type: 'sample', title: 'Lab Dip Revision Required', message: 'Heather Grey lab dip (LD-002) rejected — too dark vs target. Resubmit 15% lighter.', severity: 'warning', read: false, createdAt: '2026-08-16 08:30', actor: 'Sarah Chen', link: '/lab-dips/LD-002' },
  { id: 'N-005', type: 'payment', title: 'Invoice Overdue', message: 'Invoice INV-2026-003-PK ($28,350) for Karachi Textiles is 5 days overdue', severity: 'error', read: false, createdAt: '2026-09-15 11:00', actor: 'System', link: '/invoices/INV-003' },
  { id: 'N-006', type: 'dpp', title: 'DPP Published', message: 'DPP for Organic Cotton Tee (PO-2026-001) has been published to blockchain', severity: 'success', read: true, createdAt: '2026-08-22 16:45', actor: 'System', link: '/dpp/DPP-001' },
  { id: 'N-007', type: 'compliance', title: 'Tier 3 Missing Cert', message: 'Narayanganj Spinners (F-T3-004) missing GOTS certification — flagged for review', severity: 'warning', read: false, createdAt: '2026-08-21 09:00', actor: 'System', link: '/supply-chain/F-T3-004' },
  { id: 'N-008', type: 'order', title: 'Production Milestone', message: 'Line Alpha hit 87% OEE — Organic Cotton Tee production ahead of schedule', severity: 'success', read: true, createdAt: '2026-08-25 13:20', actor: 'Dhaka Apparel Ltd', link: '/production/L1' },
  { id: 'N-009', type: 'system', title: 'Platform Update', message: 'New multi-tier supply chain disclosure feature now available', severity: 'info', read: true, createdAt: '2026-08-28 00:00', actor: 'System', link: '/changelog' },
  { id: 'N-010', type: 'rfq', title: 'Quote Expired', message: 'Quote from Karachi Textiles (Q-003) for RFQ-2026-001 has expired', severity: 'warning', read: true, createdAt: '2026-08-14 00:00', actor: 'System', link: '/quotes/Q-003' },
];

// Investor Metrics
const mockInvestorMetrics: InvestorMetrics = {
  totalFactories: 14,
  activePOs: 6,
  totalGMV: 847500,
  dppGenerated: 127,
  complianceRate: 78.5,
  onboardingRate: 92,
  monthlyGrowth: [12, 15, 18, 22, 28, 35, 42, 48, 55, 62, 68, 75],
  countryBreakdown: [
    { country: 'Bangladesh', factories: 4, orders: 18 },
    { country: 'Vietnam', factories: 3, orders: 12 },
    { country: 'Pakistan', factories: 4, orders: 8 },
    { country: 'India', factories: 1, orders: 4 },
    { country: 'Turkey', factories: 1, orders: 6 },
    { country: 'Italy', factories: 1, orders: 3 },
  ],
  tierBreakdown: [
    { tier: 1, count: 3, avgCompliance: 85.3 },
    { tier: 2, count: 4, avgCompliance: 78.5 },
    { tier: 3, count: 4, avgCompliance: 72.0 },
    { tier: 4, count: 3, avgCompliance: 68.3 },
  ],
  monthlyGMV: [
    { month: 'Jan', gmv: 42000, orders: 4 },
    { month: 'Feb', gmv: 65000, orders: 6 },
    { month: 'Mar', gmv: 78000, orders: 8 },
    { month: 'Apr', gmv: 92000, orders: 9 },
    { month: 'May', gmv: 110000, orders: 11 },
    { month: 'Jun', gmv: 125000, orders: 13 },
  ],
};

// localStorage hook
function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });
  const setValue = (value: T | ((prev: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.warn('Error saving to localStorage:', error);
    }
  };
  return [storedValue, setValue];
}

export default function App() {
  const [role, setRole] = useState<UserRole>('factory');
  useEffect(() => { console.log('TEXTILE GRID initialized'); }, []);
  const [factoryView, setFactoryView] = useState<FactoryView>('dashboard');
  const [buyerView, setBuyerView] = useState<BuyerView>('dashboard');
  const [targetMarket, setTargetMarket] = useState<'EU' | 'UK' | 'US' | 'Other'>('EU');
  const [targetCountry, setTargetCountry] = useState<string>('DE');
  const [showCostCalculator, setShowCostCalculator] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [showCopilot, setShowCopilot] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedDPP, setSelectedDPP] = useState<DPP | null>(null);
  const [showRFQ, setShowRFQ] = useState(false);
  const [liveOEE, setLiveOEE] = useState(85.3);
  const [copilotMessages, setCopilotMessages] = useState([
    { role: 'assistant', text: 'I\'m your TEXTILE GRID copilot. I can help with production scheduling, DPP compliance, and deadstock matching.' }
  ]);
  const [copilotInput, setCopilotInput] = useState('');
  const [showDPPWizard, setShowDPPWizard] = useState(false);
  const [dppStep, setDppStep] = useState(1);
  const [selectedCountry, setSelectedCountry] = useState<'EU' | 'FR' | 'DE' | 'IT' | 'UK'>('EU');
  const [dppForm, setDppForm] = useState({
    // Step 1: Product Identity — Pre-filled demo data
    productName: 'Organic Cotton Classic Tee',
    sku: 'OCT-BLK-001',
    gtin: '00880012345678',
    batch: 'BATCH-2026-Q2-0847',
    category: 'Apparel',
    brand: 'Global Brand Workspace',
    model: 'Classic Fit V1',
    // Step 2: Materials
    materials: [
      { name: 'Organic Cotton', percent: 96, origin: 'Turkey', recycled: false },
      { name: 'Elastane', percent: 4, origin: 'Germany', recycled: false },
    ],
    // Step 3: Manufacturing
    manufacturingCountry: 'Bangladesh',
    facilities: [
      { name: 'Dhaka Apparel Ltd', address: 'EPZ, Savar, Dhaka, Bangladesh', processes: 'Cutting, Sewing, Washing, Finishing' },
      { name: 'Jamuna Denim Mills', address: 'Gazipur Sadar, Bangladesh', processes: 'Weaving, Dyeing' },
    ],
    // Step 4: Environmental
    carbonFootprint: '2.1',
    waterUsage: '2450',
    energyUsage: '8.4',
    durability: '50',
    repairability: 'Good',
    // Step 5: Compliance
    certifications: ['GOTS', 'OEKO-TEX', 'BSCI', 'WRAP'] as string[],
    hazardousSubstances: 'none',
    microplastics: false,
    // Country specific
    trimanLogo: true,
    repairabilityIndex: '7.5',
    greenButton: true,
    madeInItaly: false,
  });
  const [factorySearch, setFactorySearch] = useState('');
  const [selectedFactory, setSelectedFactory] = useState<Factory | null>(null);
  const [supplyChainView, setSupplyChainView] = useState<Factory | null>(null);
  const [hsFilter, setHsFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [tierFilter, setTierFilter] = useState<number | null>(null);
  // Pagination state
  const [factoryPage, setFactoryPage] = useState(1);
  const FACTORIES_PER_PAGE = 9;
  const [chainTablePage, setChainTablePage] = useState(1);
  const CHAIN_TABLE_PER_PAGE = 10;

  // Light/Dark mode toggle
  const [lightMode, setLightMode] = useState(false);

  // RFQ / Quote / PO state management
  const [selectedRFQ, setSelectedRFQ] = useState<RFQ | null>(null);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [poView, setPoView] = useState<'list' | 'detail' | 'timeline'>('list');
  const [rfqTab, setRfqTab] = useState<'active' | 'quoted' | 'awarded' | 'all'>('active');
  const [showQuoteCompare, setShowQuoteCompare] = useState(false);
  const [compareRfqId, setCompareRfqId] = useState<string | null>(null);
  const [bidChainView, setBidChainView] = useState<Quote | null>(null);
  const [bidChainCompare, setBidChainCompare] = useState<Quote[] | null>(null);

  // Supply chain inline panel
  const [chainSelectedNode, setChainSelectedNode] = useState<Factory | null>(null);
  const [chainFilterTier, setChainFilterTier] = useState<number | null>(null);
  const [chainFilterStatus, setChainFilterStatus] = useState<string | null>(null);
  const [showChainHelp, setShowChainHelp] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // New: Lab Dip & Sample state
  const [selectedLabDip, setSelectedLabDip] = useState<LabDip | null>(null);
  const [selectedSample, setSelectedSample] = useState<SampleApproval | null>(null);
  const [labDipTab, setLabDipTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  // New: Financial Center state
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [financeTab, setFinanceTab] = useState<'invoices' | 'payments' | 'milestones'>('invoices');

  // New: Notification Center state
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');

  // New: Document Manager state
  const [showDocUploader, setShowDocUploader] = useState(false);
  const [docFilterType, setDocFilterType] = useState<string>('all');

  // New: RFQ Builder state (complete multi-step)
  const [rfqBuilderStep, setRfqBuilderStep] = useState(1);
  const [rfqCostConfig, setRfqCostConfig] = useState<CostConfig>({
    ...defaultCostConfig,
    materials: ['organic-cotton'],
    trims: ['zip-ykk', 'button-metal', 'patch-woven', 'tag-hang'],
    packaging: 'polybag-standard',
    includeRecycling: false,
  });
  const [rfqBuilderData, setRfqBuilderData] = useLocalStorage('tg-rfq-builder', {
    productName: 'Organic Cotton Classic Tee', category: 'Apparel', qty: 5000, targetPrice: 12.5, currency: 'USD',
    deliveryDate: '2026-01-15', certifications: ['GOTS', 'OEKO-TEX'] as string[], materials: ['Organic Cotton', 'Elastane'] as string[],
    colors: ['Black', 'White', 'Navy'] as string[], sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as string[], techPack: 'Tech_Pack_OCT_v3.pdf' as string | null,
    incoterm: 'FOB', paymentTerms: 'Net 60', selectedFactories: [] as string[],
    notes: 'Standard retail packaging. Hang tags and woven labels included. AQL 2.5 for major defects. GOTS and OEKO-TEX certification required. Sample approval required before production start.', dppRequired: true, sampleRequired: true, aqlLevel: '2.5',
  });

  // New: User Settings state
  const [userSettings, setUserSettings] = useLocalStorage('tg-settings', {
    companyName: 'Global Brand Workspace', email: 'buyer@globalbrand.com', timezone: 'America/Los_Angeles',
    currency: 'USD', language: 'en', notifications: true, emailAlerts: true,
    twoFactor: false, apiKey: 'tg_live_...',
  });
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Auth & User (simple mock)
  const [currentUser, setCurrentUser] = useState({ name: 'Alex Kim', avatar: 'AK', role: 'buyer' as const });
  const login = (user: { name: string; avatar: string; role: string }) => { setCurrentUser(user as any); setShowLoginModal(false); };
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState<{open: boolean; title: string; message: string; onConfirm: () => void} | null>(null);

  // Modal states for button actions
  const [showMessageModal, setShowMessageModal] = useState<{open: boolean; recipient: string; poId?: string} | null>(null);
  const [showRequestChangeModal, setShowRequestChangeModal] = useState<{open: boolean; poId: string} | null>(null);
  const [showDocumentModal, setShowDocumentModal] = useState<{open: boolean; poId: string} | null>(null);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [shiftActive, setShiftActive] = useState(false);

  // Toast notifications (inline state — preserves UI, no crashes)
  const [toasts, setToasts] = useState<{id: string; type: 'success'|'error'|'warning'|'info'; message: string; action?: {label: string; onClick: () => void}}[]>([]);
  const removeToast = useCallback((id: string) => setToasts(prev => prev.filter(t => t.id !== id)), []);
  const addToast = useCallback((type: 'success'|'error'|'warning'|'info', message: string, action?: {label: string; onClick: () => void}) => {
    const id = Math.random().toString(36).slice(2, 11);
    setToasts(prev => [...prev, { id, type, message, action }]);
    setTimeout(() => removeToast(id), 4000);
  }, [removeToast]);

  // Factory Profile Modal
  const [selectedFactoryProfile, setSelectedFactoryProfile] = useState<string | null>(null);

  // Search & Keyboard shortcuts
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Table sorting state
  const [poSort, setPoSort] = useState<{field: 'value'|'date'|'status'; dir: 'asc'|'desc'}>({field: 'date', dir: 'desc'});
  const [poFilter, setPoFilter] = useState<string>('all');

  // Simulate live data
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveOEE(prev => Math.max(75, Math.min(95, prev + (Math.random() - 0.5) * 2)));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey && e.key === 'k') {
        e.preventDefault();
        setShowSearchModal(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      if (e.key === 'Escape') {
        setShowSearchModal(false);
        setShowLoginModal(false);
        setShowConfirmDialog(null);
      }
      if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setShowOnboarding(true);
        setOnboardingStep(0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Helper: confirm dialog
  const confirmAction = useCallback((title: string, message: string, onConfirm: () => void) => {
    setShowConfirmDialog({ open: true, title, message, onConfirm });
  }, []);

  // Helper: validate RFQ step
  const getRfqStepError = useCallback((step: number): string | null => {
    switch (step) {
      case 1:
        if (!rfqBuilderData.productName.trim()) return 'Product name is required';
        if (!rfqBuilderData.qty || rfqBuilderData.qty < 1) return 'Quantity must be at least 1';
        if (!rfqBuilderData.targetPrice || rfqBuilderData.targetPrice <= 0) return 'Target price is required';
        if (!rfqBuilderData.deliveryDate) return 'Delivery date is required';
        return null;
      case 3:
        if (rfqBuilderData.selectedFactories.length === 0) return 'Select at least 1 supplier';
        return null;
      default:
        return null;
    }
  }, [rfqBuilderData]);

  // Helper: award PO from quote
  const awardPO = useCallback((quote: Quote) => {
    const rfq = mockRFQs.find(r => r.id === quote.rfqId);
    if (!rfq) return;
    const newPO: PurchaseOrder = {
      id: `PO-${Date.now()}`,
      poNumber: `PO-${new Date().getFullYear()}-${String(mockPurchaseOrders.length + 1).padStart(3, '0')}`,
      buyer: rfq.buyer,
      supplierId: quote.factoryId,
      supplierName: quote.factoryName,
      product: rfq.product,
      qty: rfq.qty,
      unitPrice: quote.unitPrice,
      totalValue: quote.totalPrice,
      currency: 'USD',
      incoterm: rfq.incoterm || 'FOB',
      paymentTerms: rfq.paymentTerms || 'Net 60',
      deliveryDate: rfq.deliveryDate,
      orderDate: new Date().toISOString().split('T')[0],
      status: 'acknowledged',
      dppStatus: quote.dppIncluded ? 'draft' : 'missing',
      complianceStatus: quote.subChain.eprRiskScore === 'low' ? 'approved' : 'pending',
      subOrders: quote.subChain.tier2.map((tid, i) => ({
        id: `SO-${Date.now()}-${i}`,
        tier: 2,
        supplierName: mockFactories.find(f => f.id === tid)?.name || 'Unknown',
        supplierId: tid,
        product: 'Materials',
        qty: Math.floor(rfq.qty * 1.05),
        status: 'pending',
        complianceScore: mockFactories.find(f => f.id === tid)?.complianceScore || 70,
        dppLinked: false,
      })),
      notifications: [{
        id: `N-${Date.now()}`,
        poId: `PO-${Date.now()}`,
        type: 'compliance',
        message: `PO awarded to ${quote.factoryName}. DPP completeness: ${quote.subChain.dppCompleteness}%`,
        severity: quote.subChain.dppCompleteness >= 85 ? 'low' : quote.subChain.dppCompleteness >= 70 ? 'medium' : 'high',
        createdAt: new Date().toISOString(),
        read: false,
        actionRequired: quote.subChain.dppCompleteness < 85,
      }]
    };
    mockPurchaseOrders.push(newPO);
    addToast('success', `PO awarded to ${quote.factoryName}. $${((quote.totalPrice / 1000) ?? 0).toFixed(0)}k value.`);
    setSelectedPO(newPO);
  }, []);

  const factoryNav = [
    { id: 'dashboard', label: 'Command', icon: LayoutDashboard },
    { id: 'production', label: 'Production Floor', icon: Factory },
    { id: 'orders', label: 'Orders', icon: ClipboardList, badge: '6' },
    { id: 'dpp', label: 'DPP Studio', icon: QrCode },
    { id: 'qc', label: 'Quality', icon: Shield },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'workers', label: 'Workforce', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  const buyerNav = [
    { id: 'dashboard', label: 'Sourcing Hub', icon: LayoutDashboard },
    { id: 'sourcing', label: 'Create RFQ', icon: Plus },
    { id: 'orders', label: 'Orders', icon: Truck, badge: '4' },
    { id: 'suppliers', label: 'Suppliers', icon: Factory },
    { id: 'supply-chain', label: 'Supply Chain', icon: GitBranch },
    { id: 'lab-samples', label: 'Lab & Samples', icon: Scan, badge: '3' },
    { id: 'finance', label: 'Finance', icon: BarChart3 },
    { id: 'sustainability', label: 'Impact', icon: Leaf },
    { id: 'dpp-vault', label: 'DPP Vault', icon: Database },
    { id: 'deadstock', label: 'Deadstock', icon: Recycle },
  ];

  const currentNav = role === 'factory' ? factoryNav : buyerNav;
  const currentView = role === 'factory' ? factoryView : buyerView;

  const totalOutput = useMemo(() => mockLines.reduce((sum, l) => sum + l.output, 0), []);
  const activeLines = mockLines.filter(l => l.status === 'running').length;

  const awardQuote = useCallback((quote: Quote) => {
    const newPO: PurchaseOrder = {
      id: `PO-${Date.now()}`,
      poNumber: `PO-2026-${String(mockPurchaseOrders.length + 1).padStart(3, '0')}`,
      rfqId: quote.rfqId,
      buyer: quote.buyer || 'Global Brand Workspace',
      supplierId: quote.factoryId,
      supplierName: quote.factoryName,
      product: quote.productName || 'Product',
      qty: quote.qty || 5000,
      unitPrice: quote.unitPrice,
      totalValue: quote.totalPrice,
      currency: 'USD',
      orderDate: new Date().toISOString().slice(0, 10),
      deliveryDate: quote.deliveryDate || '2026-07-31',
      incoterm: 'FOB',
      paymentTerms: 'Net 60',
      status: 'in_production',
      complianceStatus: 'approved',
      dppStatus: 'draft',
      dppId: '',
      notifications: [],
      subOrders: [],
      changes: [],
    };
    mockPurchaseOrders.push(newPO);
    addToast('success', `PO awarded to ${quote.factoryName}. $${((quote.totalPrice / 1000) ?? 0).toFixed(0)}k value.`);
    setSelectedPO(newPO);
  }, []);

  const handleCopilotSend = () => {
    if (!copilotInput.trim()) return;
    setCopilotMessages([...copilotMessages, { role: 'user', text: copilotInput }]);
    setTimeout(() => {
      setCopilotMessages(prev => [...prev, { 
        role: 'assistant', 
        text: role === 'factory' 
          ? 'I\'ve analyzed Line Delta. OEE drop is due to needle breakage pattern. Recommend replacing batch #NB-442. This could recover 8% efficiency.'
          : 'Found 3 deadstock matches for your upcoming linen collection. 1,240m available in Portugal, GOTS certified, 62% below market price.'
      }]);
    }, 800);
    setCopilotInput('');
  };

  if (showOnboarding) {
    const steps = [
      {
        title: 'Welcome to TEXTILE GRID',
        desc: 'The unified operating system for the textile industry',
        visual: <div className="relative w-full h-64"><div className="absolute inset-0 grid grid-cols-3 gap-3 opacity-20"><div className="bg-amber-500 rounded" /><div className="bg-emerald-500 rounded" /><div className="bg-sky-500 rounded" /><div className="bg-violet-500 rounded col-span-2" /><div className="bg-rose-500 rounded" /><div className="bg-amber-500 rounded" /><div className="bg-emerald-500 rounded" /><div className="bg-sky-500 rounded" /></div><div className="absolute inset-0 flex items-center justify-center"><Hexagon className="w-24 h-24 text-amber-500" strokeWidth={1} /></div></div>
      },
      {
        title: 'Factory OS',
        desc: 'Live production control, OEE tracking, and automated DPP generation',
        visual: <div className="w-full h-64 bg-slate-900 rounded-2xl p-6 border border-slate-800"><div className="flex gap-2 mb-4">{[1,2,3,4].map(i => <div key={i} className="h-2 flex-1 bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{width: `${60+i*10}%`}} /></div>)}</div><div className="grid grid-cols-2 gap-3">{mockLines.slice(0,4).map(l => <div key={l.id} className="bg-slate-950 rounded-xl p-3 border border-slate-800"><div className="text-[10px] text-slate-500">{l.name}</div><div className="text-lg font-mono text-white mt-1">{l.oee}%</div></div>)}</div></div>
      },
      {
        title: 'Buyer OS',
        desc: 'Source, track, and verify every garment with Digital Product Passports',
        visual: <div className="w-full h-64 bg-slate-900 rounded-2xl p-6 border border-slate-800"><div className="flex items-center gap-3 mb-4"><QrCode className="w-10 h-10 text-amber-500" /><div><div className="text-white font-medium">DPP Verified</div><div className="text-xs text-slate-500">Scan to view full traceability</div></div></div><div className="space-y-2">{['Organic Cotton • Turkey', 'Spun • Portugal', 'Dyed • GOTS Certified', 'Sewn • Living Wage'].map((s,i) => <div key={i} className="flex items-center gap-2 text-sm"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /><span className="text-slate-300">{s}</span></div>)}</div></div>
      },
      {
        title: 'Deadstock Hub',
        desc: 'Rescue premium fabrics. 4.2M meters available now.',
        visual: <div className="w-full h-64 rounded-2xl overflow-hidden relative"><img src="/images/fabrics.jpg" alt="" className="w-full h-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" /><div className="absolute bottom-4 left-4 right-4"><div className="flex gap-2 mb-2">{['GOTS', 'Save 62%', 'In Stock'].map(t => <span key={t} className="px-2 py-1 bg-white/10 backdrop-blur text-[10px] text-white rounded-full border border-white/20">{t}</span>)}</div><div className="text-white font-medium">Japanese Selvedge • 340m</div></div></div>
      },
    ];

    return (
      <div className="min-h-screen bg-[#050507] text-white flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0"><div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[120px]" /><div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-violet-500/10 rounded-full blur-[120px]" /></div>
        <div className="w-full max-w-5xl relative z-10">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs mb-6">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span className="text-slate-300">Textile Industry Operating System</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-[650] tracking-tight mb-4">TEXTILE <span className="text-amber-500">GRID</span></h1>
            <p className="text-slate-400 text-lg">Textile Industry Operating System</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="mb-8">{steps[onboardingStep].visual}</div>
              <div className="flex gap-1.5 justify-center">
                {steps.map((_, i) => (
                  <button key={i} onClick={() => setOnboardingStep(i)} className={`h-1 rounded-full transition-all ${i === onboardingStep ? 'w-8 bg-amber-500' : 'w-1.5 bg-white/20'}`} />
                ))}
              </div>
            </div>
            <div>
              <AnimatePresence mode="wait">
                <motion.div key={onboardingStep} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="min-h-[220px]">
                  <h2 className="text-3xl font-semibold mb-4">{steps[onboardingStep].title}</h2>
                  <p className="text-slate-400 text-lg leading-relaxed mb-8">{steps[onboardingStep].desc}</p>
                  <div className="space-y-3 mb-10">
                    {onboardingStep === 0 && [['Factories', '87 live'], ['Buyers', '243 active'], ['DPPs issued', '12,440']].map(([k,v]) => <div key={k} className="flex justify-between py-2 border-b border-white/5"><span className="text-slate-500">{k}</span><span className="font-mono text-white">{v}</span></div>)}
                    {onboardingStep === 1 && [['Avg OEE', '85.3%'], ['Downtime saved', '14.2 hrs/wk'], ['QC pass rate', '98.7%']].map(([k,v]) => <div key={k} className="flex justify-between py-2 border-b border-white/5"><span className="text-slate-500">{k}</span><span className="font-mono text-emerald-400">{v}</span></div>)}
                    {onboardingStep === 2 && [['Traceability', 'Farm to garment'], ['Compliance', 'EU ESPR ready'], ['Verification', 'Blockchain']].map(([k,v]) => <div key={k} className="flex justify-between py-2 border-b border-white/5"><span className="text-slate-500">{k}</span><span className="text-white">{v}</span></div>)}
                    {onboardingStep === 3 && [['Total rescued', '4.2M meters'], ['Avg savings', '58%'], ['CO₂ avoided', '2,840t']].map(([k,v]) => <div key={k} className="flex justify-between py-2 border-b border-white/5"><span className="text-slate-500">{k}</span><span className="font-mono text-emerald-400">{v}</span></div>)}
                  </div>
                </motion.div>
              </AnimatePresence>
              <div className="flex gap-3 items-center">
                <button onClick={() => setOnboardingStep(Math.max(0, onboardingStep - 1))} className={`px-5 py-2.5 rounded-xl border transition ${onboardingStep === 0 ? 'border-white/5 text-slate-600' : 'border-white/10 text-white hover:bg-white/5'}`} disabled={onboardingStep === 0}>Back</button>
                <button onClick={() => onboardingStep < 3 ? setOnboardingStep(onboardingStep + 1) : setShowOnboarding(false)} className="flex-1 px-5 py-2.5 rounded-xl bg-white text-black font-medium hover:bg-white/90 transition flex items-center justify-center gap-2">
                  {onboardingStep < 3 ? 'Next' : 'Launch OS'} <ArrowRight className="w-4 h-4" />
                </button>
                <button onClick={() => setShowOnboarding(false)} className="text-xs text-slate-500 hover:text-slate-300 transition px-2">Skip Tour</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-theme={lightMode ? 'light' : 'dark'} className="min-h-screen bg-[#050507] text-white flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="h-14 border-b border-white/5 bg-black/50 backdrop-blur-2xl sticky top-0 z-40 flex items-center px-4 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center"><Hexagon className="w-4 h-4 text-black" strokeWidth={2.5} /></div>
          <div className="hidden sm:block">
            <div className="font-[650] leading-none tracking-tight">TEXTILE <span className="text-amber-500">GRID</span></div>
            <div className="text-[10px] text-slate-500 leading-none -mt-0.5">Unified Platform</div>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white/5 rounded-xl border border-white/5">
          {(['factory', 'buyer', 'marketplace'] as const).map(r => (
            <button key={r} onClick={() => setRole(r)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition flex items-center gap-1.5 ${role === r ? 'bg-white text-black' : 'text-slate-400 hover:text-white'}`}>
              {r === 'factory' ? <Factory className="w-3.5 h-3.5" /> : r === 'buyer' ? <ShoppingBag className="w-3.5 h-3.5" /> : <Recycle className="w-3.5 h-3.5" />}
              {r === 'marketplace' ? 'Deadstock' : `${r} OS`}
            </button>
          ))}
        </div>

        <div className="flex-1 max-w-md hidden md:flex items-center gap-2 px-3 h-8 bg-white/5 border border-white/5 rounded-lg">
          <Search className="w-3.5 h-3.5 text-slate-500" />
          <input placeholder="Search orders, DPPs, fabrics…" className="bg-transparent outline-none text-sm w-full placeholder:text-slate-600" />
          <span className="text-[10px] text-slate-600 border border-white/10 px-1 rounded">⌘K</span>
        </div>

        <div className="ml-auto flex items-center gap-2">

          <button onClick={() => setShowSearchModal(true)} className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 border border-white/10 rounded-lg text-[11px] text-slate-400 hover:text-white transition">
            <Search className="w-3 h-3" /> ⌘K
          </button>
          <button onClick={() => setShowCopilot(!showCopilot)} className="relative p-2 hover:bg-white/5 rounded-lg transition group hidden sm:flex">
            <Sparkles className="w-4 h-4 text-amber-500 group-hover:rotate-12 transition" />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          </button>
          <button onClick={()=>setShowNotifications(!showNotifications)} className="relative p-2 hover:bg-white/5 rounded-lg transition hidden sm:flex">
            <Bell className={`w-4 h-4 ${showNotifications?'text-amber-500':'text-slate-400'}`} />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
          </button>
          <div className="w-px h-6 bg-white/10 mx-1 hidden sm:block" />
          <button onClick={() => setLightMode(!lightMode)} className="p-2 hover:bg-white/5 rounded-lg transition hidden sm:flex items-center justify-center" title={lightMode ? 'Switch to dark mode' : 'Switch to light mode'}>
            {lightMode ? <Moon className="w-4 h-4 text-slate-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
          </button>
          <button onClick={() => setShowLoginModal(true)} className="flex items-center gap-2 pl-2 hover:bg-white/5 rounded-lg transition p-1">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-black font-medium text-xs">{currentUser?.avatar || 'AK'}</div>
            <div className="hidden sm:block text-left">
              <div className="text-[11px] font-medium leading-none">{currentUser?.name || 'Guest'}</div>
              <div className="text-[9px] text-slate-500 capitalize leading-none mt-0.5">{currentUser?.role || 'buyer'}</div>
            </div>
            <ChevronDown className="w-3 h-3 text-slate-600 hidden sm:block" />
          </button>
          <button onClick={()=>setMobileMenuOpen(!mobileMenuOpen)} className="lg:hidden p-2 hover:bg-white/5 rounded-lg transition">
            <div className="w-4 h-3 flex flex-col justify-between"><span className="w-full h-0.5 bg-white rounded-full" /><span className="w-full h-0.5 bg-white rounded-full" /><span className="w-3/4 h-0.5 bg-white rounded-full" /></div>
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-30 bg-black/80 backdrop-blur-xl lg:hidden" onClick={()=>setMobileMenuOpen(false)}>
            <motion.div initial={{x:-280}} animate={{x:0}} exit={{x:-280}} transition={{type:'spring', damping:25}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-[280px] h-full bg-[#0B0B0F] border-r border-white/10 flex flex-col">
              <div className="p-4 border-b border-white/5 flex items-center justify-between">
                <div className="font-[650]">TEXTILE <span className="text-amber-500">GRID</span></div>
                <button onClick={()=>setMobileMenuOpen(false)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-4 h-4" /></button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {currentNav.map(item => {
                  const active = currentView === item.id;
                  return (
                    <button key={item.id} onClick={() => { role === 'factory' ? setFactoryView(item.id as FactoryView) : setBuyerView(item.id as BuyerView); setMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition ${active ? 'bg-white text-black' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
                      <item.icon className={`w-5 h-5 ${active ? 'text-black' : 'text-slate-500'}`} />
                      <span className="flex-1 text-left font-medium">{item.label}</span>
                      {item.badge && <span className={`text-xs px-2 py-0.5 rounded-md ${active ? 'bg-black/10 text-black' : 'bg-white/10 text-slate-300'}`}>{item.badge}</span>}
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-white/5">
                <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <Activity className="w-4 h-4 text-amber-500" />
                  <div>
                    <div className="text-[11px] text-amber-500/80">Live Status</div>
                    <div className="text-lg font-mono font-[650]">{role==='factory'?(liveOEE ?? 0).toFixed(1):'94.2'}%</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-[240px] shrink-0 border-r border-white/5 bg-black/30 backdrop-blur-xl hidden lg:flex flex-col">
          <div className="p-3">
            <div className="px-2.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-3">
              <div className="flex items-center gap-2 mb-1"><Activity className="w-3.5 h-3.5 text-amber-500" /><span className="text-[11px] font-medium text-amber-500/90 uppercase tracking-wide">Live Status</span></div>
              <div className="flex items-baseline gap-2"><span className="text-2xl font-[650] font-mono text-white">{role === 'factory' ?(liveOEE ?? 0).toFixed(1) : '94.2'}%</span><span className="text-xs text-slate-400">{role === 'factory' ? 'OEE' : 'OTIF'}</span></div>
            </div>
          </div>
          <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
            {currentNav.map(item => {
              const active = currentView === item.id;
              return (
                <button key={item.id} onClick={() => role === 'factory' ? setFactoryView(item.id as FactoryView) : setBuyerView(item.id as BuyerView)} className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13px] transition group ${active ? 'bg-white text-black' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
                  <item.icon className={`w-4 h-4 ${active ? 'text-black' : 'text-slate-500 group-hover:text-slate-300'}`} />
                  <span className="flex-1 text-left font-[450]">{item.label}</span>
                  {item.badge && <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${active ? 'bg-black/10 text-black' : 'bg-white/10 text-slate-300'}`}>{item.badge}</span>}
                </button>
              );
            })}
          </nav>
          <div className="p-3 border-t border-white/5">
            <div className="px-2.5 py-2.5 rounded-xl bg-white/5 border border-white/5 mb-2">
              <div className="flex items-center gap-2 mb-2"><Leaf className="w-3.5 h-3.5 text-emerald-500" /><span className="text-xs font-medium">Impact Today</span></div>
              <div className="grid grid-cols-2 gap-2 text-[11px]"><div><div className="text-slate-500">Water saved</div><div className="font-mono text-emerald-400">12.4k L</div></div><div><div className="text-slate-500">CO₂ avoided</div><div className="font-mono text-emerald-400">847 kg</div></div></div>
            </div>
            <div className="flex gap-1.5">
              <button onClick={()=>setShowSettingsModal(true)} className="flex-1 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg text-[10px] text-slate-400 hover:text-white transition flex items-center justify-center gap-1">
                <Settings className="w-3 h-3" /> Settings
              </button>
              <button onClick={()=>{setShowOnboarding(true); setOnboardingStep(0);}} className="flex-1 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg text-[10px] text-slate-400 hover:text-white transition flex items-center justify-center gap-1">
                <HelpCircle className="w-3 h-3" /> Help
              </button>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.05),_transparent_60%)]">
          {/* Mobile nav */}
          <div className="lg:hidden border-b border-white/5 bg-black/50 backdrop-blur p-2 flex gap-1.5 overflow-x-auto">
            {currentNav.slice(0,5).map(item => (
              <button key={item.id} onClick={() => role === 'factory' ? setFactoryView(item.id as FactoryView) : setBuyerView(item.id as BuyerView)} className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap ${currentView === item.id ? 'bg-white text-black' : 'bg-white/5 text-slate-400'}`}>{item.label}</button>
            ))}
          </div>

          <div className="p-4 md:p-6 lg:p-8 max-w-[1600px] mx-auto">
            {/* FACTORY DASHBOARD */}
            {role === 'factory' && factoryView === 'dashboard' && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h1 className="text-[28px] font-[650] tracking-tight leading-none">Command Center</h1>
                    <p className="text-slate-500 mt-1.5 text-[13px]">Factory Floor - Main Plant • 6 lines • 87 workers • Shift B • Updated {new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>{setMaintenanceMode(!maintenanceMode); addToast(maintenanceMode ? 'info' : 'warning', maintenanceMode ? 'Maintenance mode deactivated' : 'Maintenance mode activated - scheduled downtime logged');}} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs flex items-center gap-1.5 transition"><Wrench className="w-3.5 h-3.5" /> {maintenanceMode ? 'End Maintenance' : 'Maintenance'}</button>
                    <button onClick={()=>{setShiftActive(!shiftActive); addToast(shiftActive ? 'info' : 'success', shiftActive ? 'Shift ended - production logged' : 'Shift started - all lines active');}} className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-xs font-medium flex items-center gap-1.5 transition"><Play className="w-3.5 h-3.5" /> {shiftActive ? 'End Shift' : 'Start Shift'}</button>
                  </div>
                </div>

                {/* KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Overall OEE', value: `${(liveOEE ?? 0).toFixed(1)}%`, sub: '+2.4% vs target', icon: Gauge, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
                    { label: 'Output Today', value:(totalOutput ?? 0).toLocaleString(), sub: 'of 2,450 target', icon: Package, color: 'text-sky-400', bg: 'bg-sky-500/10' },
                    { label: 'Active Orders', value: '6', sub: '2 urgent', icon: ClipboardList, color: 'text-amber-400', bg: 'bg-amber-500/10' },
                    { label: 'QC Pass', value: '98.7%', sub: 'Last 1,000 pcs', icon: Shield, color: 'text-violet-400', bg: 'bg-violet-500/10' },
                  ].map(kpi => (
                    <div key={kpi.label} className="relative group">
                      <div className="absolute -inset-px bg-gradient-to-b from-white/10 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition" />
                      <div className="relative bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                        <div className="flex items-start justify-between mb-3"><div className={`w-8 h-8 rounded-lg ${kpi.bg} flex items-center justify-center`}><kpi.icon className={`w-4 h-4 ${kpi.color}`} /></div><span className="text-[10px] text-slate-500 uppercase tracking-wide">{kpi.label}</span></div>
                        <div className="text-[26px] font-[650] font-mono leading-none">{kpi.value}</div>
                        <div className="text-[11px] text-slate-500 mt-1">{kpi.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Production Lines */}
                <div className="grid xl:grid-cols-3 gap-4">
                  <div className="xl:col-span-2 bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                      <h2 className="font-[550] text-[14px] flex items-center gap-2"><Factory className="w-4 h-4 text-slate-500" /> Production Lines • Live</h2>
                      <div className="flex items-center gap-3 text-[11px]"><span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />{activeLines} Running</span><span className="text-slate-600">•</span><span className="text-slate-500">Updated just now</span></div>
                    </div>
                    <div className="divide-y divide-white/[0.03]">
                      {mockLines.map(line => (
                        <div key={line.id} className="px-4 py-3 hover:bg-white/[0.02] transition group cursor-pointer" onClick={() => setFactoryView('production')}>
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center group-hover:border-white/10 transition"><span className="font-mono text-xs">{line.id}</span></div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1"><span className="font-medium text-[13px]">{line.name}</span><span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${line.status === 'running' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : line.status === 'setup' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : line.status === 'maintenance' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-slate-500/10 text-slate-400 border-slate-500/20'}`}>{line.status}</span></div>
                              <div className="text-[12px] text-slate-500 truncate">{line.product}</div>
                            </div>
                            <div className="hidden md:flex items-center gap-6">
                              <div className="text-right"><div className="text-[11px] text-slate-500">OEE</div><div className={`font-mono text-[15px] font-medium ${line.oee > 85 ? 'text-emerald-400' : line.oee > 70 ? 'text-amber-400' : 'text-slate-400'}`}>{line.oee}%</div></div>
                              <div className="text-right"><div className="text-[11px] text-slate-500">Output</div><div className="font-mono text-[15px]">{line.output}<span className="text-slate-600">/{line.target}</span></div></div>
                              <div className="w-24"><div className="h-1.5 bg-white/5 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all" style={{ width: `${(line.output/line.target)*100}%` }} /></div></div>
                            </div>
                            <ChevronDown className="w-4 h-4 text-slate-600 -rotate-90 group-hover:text-slate-400 transition" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <h3 className="font-[550] text-[13px] mb-3 flex items-center gap-2"><AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Active Alerts</h3>
                      <div className="space-y-2.5">
                        {[{line:'L4', issue:'Needle breakage ↑', time:'4m ago', sev:'high'}, {line:'L2', issue:'Thread tension', time:'12m ago', sev:'med'}, {line:'L6', issue:'Scheduled maintenance', time:'1h', sev:'low'}].map(a => (
                          <div key={a.line} className="flex items-start gap-2.5 p-2.5 -mx-2.5 rounded-xl hover:bg-white/5 cursor-pointer transition" onClick={() => addToast('warning', `Alert: ${a.line} — ${a.issue}`)}>
                            <div className={`w-1.5 h-1.5 rounded-full mt-1.5 ${a.sev==='high'?'bg-red-500':a.sev==='med'?'bg-amber-500':'bg-sky-500'}`} />
                            <div className="flex-1 min-w-0"><div className="text-[12px] leading-snug"><span className="font-mono text-slate-400">{a.line}</span> • {a.issue}</div><div className="text-[11px] text-slate-600 mt-0.5">{a.time}</div></div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <h3 className="font-[550] text-[13px] mb-3 flex items-center gap-2"><TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> Today's Impact</h3>
                      <div className="grid grid-cols-3 gap-3">
                        {[{icon: Droplets, val:'12.4k', unit:'L', label:'Water'}, {icon: Zap, val:'847', unit:'kg', label:'CO₂'}, {icon: Recycle, val:'94%', unit:'', label:'Waste'}].map(m => (
                          <div key={m.label} className="text-center"><m.icon className="w-4 h-4 mx-auto mb-1 text-slate-500" /><div className="font-mono text-[15px] leading-none">{m.val}<span className="text-[10px] text-slate-600 ml-0.5">{m.unit}</span></div><div className="text-[10px] text-slate-600 mt-1">{m.label}</div></div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Orders */}
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                    <h2 className="font-[550] text-[14px]">Priority Orders</h2>
                    <button onClick={() => setFactoryView('orders')} className="text-xs text-slate-400 hover:text-white flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead><tr className="border-b border-white/5 text-[11px] text-slate-500 uppercase tracking-wide"><th className="text-left px-4 py-2.5 font-medium">PO</th><th className="text-left px-4 py-2.5 font-medium">Buyer</th><th className="text-left px-4 py-2.5 font-medium">Product</th><th className="text-left px-4 py-2.5 font-medium">Progress</th><th className="text-left px-4 py-2.5 font-medium">Due</th><th className="text-left px-4 py-2.5 font-medium">Status</th></tr></thead>
                      <tbody className="divide-y divide-white/[0.03]">
                        {mockOrders.slice(0,4).map(o => (
                          <tr key={o.id} className="hover:bg-white/[0.02] cursor-pointer transition" onClick={() => setSelectedOrder(o)}>
                            <td className="px-4 py-3"><span className="font-mono text-[12px] text-amber-400">{o.po}</span></td>
                            <td className="px-4 py-3 text-[13px]">{o.buyer}</td>
                            <td className="px-4 py-3 text-[13px] text-slate-300">{o.product}</td>
                            <td className="px-4 py-3"><div className="flex items-center gap-2.5 w-32"><div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden"><div className="h-full bg-white rounded-full" style={{width: `${o.progress}%`}} /></div><span className="text-[11px] font-mono w-8">{o.progress}%</span></div></td>
                            <td className="px-4 py-3 text-[12px] text-slate-400">{o.dueDate.slice(5)}</td>
                            <td className="px-4 py-3"><span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border ${o.status==='sewing'?'bg-sky-500/10 text-sky-400 border-sky-500/20':o.status==='qc'?'bg-violet-500/10 text-violet-400 border-violet-500/20':'bg-white/5 text-slate-300 border-white/10'}`}><span className="w-1 h-1 rounded-full bg-current animate-pulse" />{o.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* FACTORY PRODUCTION */}
            {role === 'factory' && factoryView === 'production' && (
              <div className="space-y-6">
                <div><h1 className="text-[28px] font-[650] tracking-tight">Production Floor</h1><p className="text-slate-500 text-[13px] mt-1">Real-time line monitoring • Factory Floor - Main Plant</p></div>
                <div className="grid lg:grid-cols-3 gap-4">
                  {mockLines.map(line => (
                    <div key={line.id} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5 hover:border-white/10 transition group">
                      <div className="flex items-start justify-between mb-4"><div><div className="flex items-center gap-2"><span className="text-[15px] font-[550]">{line.name}</span><span className={`w-2 h-2 rounded-full ${line.status==='running'?'bg-emerald-500 animate-pulse':line.status==='setup'?'bg-amber-500':'bg-slate-600'}`} /></div><div className="text-xs text-slate-500 mt-0.5">{line.product}</div></div><button onClick={()=>addToast('info', `Line settings: ${line.name} - adjusting parameters`)} className="p-1.5 hover:bg-white/5 rounded-lg opacity-0 group-hover:opacity-100 transition"><Settings className="w-3.5 h-3.5 text-slate-500" /></button></div>
                      <div className="grid grid-cols-3 gap-4 mb-4">
                        <div><div className="text-[10px] text-slate-500 uppercase tracking-wide mb-1">OEE</div><div className={`text-[22px] font-mono font-[600] leading-none ${line.oee>85?'text-emerald-400':'text-amber-400'}`}>{line.oee}%</div></div>
                        <div><div className="text-[10px] text-slate-500 uppercase tracking-wide mb-1">Output</div><div className="text-[22px] font-mono font-[600] leading-none">{line.output}</div></div>
                        <div><div className="text-[10px] text-slate-500 uppercase tracking-wide mb-1">Workers</div><div className="text-[22px] font-mono font-[600] leading-none">{line.workers}</div></div>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden mb-3"><div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500" style={{width: `${Math.min(100, (line.output/line.target)*100)}%`}} /></div>
                      <div className="flex items-center justify-between text-[11px]"><span className="text-slate-500">Target: {line.target}</span><span className="text-slate-600">Uptime {line.uptime}%</span></div>
                    </div>
                  ))}
                </div>
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-6">
                  <h3 className="font-[550] text-[14px] mb-4 flex items-center gap-2"><Workflow className="w-4 h-4 text-slate-500" /> Live Workflow</h3>
                  <div className="relative"><div className="absolute top-5 left-0 right-0 h-px bg-white/10" /><div className="relative grid grid-cols-6 gap-4">{['Cutting', 'Sewing', 'QC', 'Wash', 'Pack', 'Ship'].map((stage, i) => <div key={stage} className="text-center"><div className={`w-10 h-10 mx-auto rounded-full border-2 flex items-center justify-center mb-2 ${i<4?'bg-emerald-500 border-emerald-500 text-black':'bg-[#0B0B0F] border-white/20 text-slate-600'}`}>{i<4?<CheckCircle2 className="w-5 h-5" />:<span className="text-xs font-mono">{i+1}</span>}</div><div className="text-xs">{stage}</div><div className="text-[10px] text-slate-600 mt-0.5">{[1200, 3420, 890, 0,0,0][i]} pcs</div></div>)}</div></div>
                </div>
              </div>
            )}

            {/* FACTORY ORDERS */}
            {role === 'factory' && factoryView === 'orders' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between"><div><h1 className="text-[28px] font-[650] tracking-tight">Orders</h1><p className="text-slate-500 text-[13px] mt-1">Manage RFQs, POs, and production</p></div><div className="flex gap-2"><button onClick={()=>addToast('info', 'Filter panel opened')} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Filter</button></div></div>
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                  <div className="grid grid-cols-5 border-b border-white/5 bg-white/[0.02]"><button onClick={()=>addToast('info', 'Showing active orders (4)')} className="px-4 py-2.5 text-xs font-medium border-b-2 border-white">Active (4)</button><button onClick={()=>addToast('info', 'Showing RFQs (1)')} className="px-4 py-2.5 text-xs text-slate-500 hover:text-slate-300">RFQs (1)</button><button onClick={()=>addToast('info', 'Showing completed orders')} className="px-4 py-2.5 text-xs text-slate-500 hover:text-slate-300">Completed</button></div>
                  <div className="divide-y divide-white/[0.03]">{mockOrders.map(o => (
                    <div key={o.id} className="p-4 hover:bg-white/[0.02] cursor-pointer transition" onClick={() => setSelectedOrder(o)}>
                      <div className="flex items-start gap-4"><div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${o.priority==='urgent'?'bg-red-500/10 border-red-500/20 text-red-400':o.priority==='high'?'bg-amber-500/10 border-amber-500/20 text-amber-400':'bg-white/5 border-white/10 text-slate-400'}`}><Flame className="w-4 h-4" /></div><div className="flex-1 min-w-0"><div className="flex items-baseline gap-2 flex-wrap"><span className="font-mono text-[13px] text-amber-400">{o.po}</span><span className="text-[13px]">{o.buyer}</span><span className="text-slate-600">•</span><span className="text-[13px] text-slate-300">{o.product}</span></div><div className="flex items-center gap-4 mt-2"><div className="flex items-center gap-2"><div className="w-28 h-1.5 bg-white/5 rounded-full overflow-hidden"><div className="h-full bg-white rounded-full" style={{width: `${o.progress}%`}} /></div><span className="text-[11px] font-mono text-slate-500">{o.progress}%</span></div><span className="text-[11px] text-slate-600">•</span><span className="text-[11px] text-slate-500">{(o.qty ?? 0).toLocaleString()} pcs</span><span className="text-[11px] text-slate-600">•</span><span className="text-[11px] text-slate-500">Due {o.dueDate}</span><span className="text-[11px] text-slate-600">•</span><span className="text-[11px] font-mono text-emerald-400">${((o.value/1000) ?? 0).toFixed(0)}k</span></div></div><ChevronDown className="-rotate-90 w-4 h-4 text-slate-600" /></div>
                    </div>
                  ))}</div>
                </div>
              </div>
            )}

            {/* FACTORY DPP */}
            {role === 'factory' && factoryView === 'dpp' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between"><div><h1 className="text-[28px] font-[650] tracking-tight">DPP Studio</h1><p className="text-slate-500 text-[13px] mt-1">Create Digital Product Passports • EU ESPR Compliant</p></div><button onClick={() => setShowDPPWizard(true)} className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[13px] font-medium flex items-center gap-1.5"><Plus className="w-4 h-4" /> New DPP</button></div>
                <div className="grid md:grid-cols-3 gap-4">
                  {mockDPPs.map(dpp => (
                    <div key={dpp.id} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5 hover:border-white/10 transition cursor-pointer group" onClick={() => setSelectedDPP(dpp)}>
                      <div className="flex items-start justify-between mb-4"><div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10 transition"><QrCode className="w-6 h-6 text-slate-400 group-hover:text-white transition" /></div><span className={`px-2 py-1 rounded-md text-[10px] font-medium border ${dpp.status==='published'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':dpp.status==='verified'?'bg-sky-500/10 text-sky-400 border-sky-500/20':'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>{dpp.status}</span></div>
                      <h3 className="font-[550] mb-1">{dpp.product}</h3><div className="text-xs text-slate-500 font-mono mb-3">{dpp.sku}</div>
                      <div className="space-y-2 text-[12px]"><div className="flex justify-between"><span className="text-slate-500">Materials</span><span className="text-slate-300">{dpp.materials.map(m=>m.name).join(', ')}</span></div><div className="flex justify-between"><span className="text-slate-500">Carbon</span><span className="font-mono text-emerald-400">{dpp.carbon} kg</span></div><div className="flex justify-between"><span className="text-slate-500">Water</span><span className="font-mono text-sky-400">{dpp.water} L</span></div></div>
                      <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between"><span className="text-[11px] font-mono text-slate-600">{dpp.qrCode}</span><Scan className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400" /></div>
                    </div>
                  ))}
                </div>
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-6">
                  <h3 className="font-[550] text-[14px] mb-4">DPP Creation Flow</h3>
                  <div className="grid md:grid-cols-4 gap-3">{[{step:1, name:'Product Info', done:true}, {step:2, name:'Materials', done:true}, {step:3, name:'Supply Chain', done:false, active:true}, {step:4, name:'Publish', done:false}].map(s => <div key={s.step} className={`p-4 rounded-xl border ${s.active?'border-amber-500/50 bg-amber-500/5':'border-white/5 bg-white/[0.02]'}`}><div className="flex items-center gap-2 mb-2"><div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono ${s.done?'bg-emerald-500 text-black':s.active?'bg-amber-500 text-black':'bg-white/10 text-slate-500'}`}>{s.done?'✓':s.step}</div><span className="text-[13px] font-medium">{s.name}</span></div><div className="text-[11px] text-slate-500">{s.done?'Completed':s.active?'In progress':'Pending'}</div></div>)}</div>
                </div>
              </div>
            )}

            {/* BUYER DASHBOARD */}
            {role === 'buyer' && buyerView === 'dashboard' && (
              <div className="space-y-6">
                <div><h1 className="text-[28px] font-[650] tracking-tight">Sourcing Hub</h1><p className="text-slate-500 text-[13px] mt-1">Global Brand Workspace • 4 active orders • 12 suppliers • Updated {new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p></div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[{label:'Active Orders', value:'4', sub:'2 in production', icon: Truck, color:'text-sky-400'}, {label:'OTIF Rate', value:'94.2%', sub:'+3.1% this month', icon: Target, color:'text-emerald-400'}, {label:'DPPs Verified', value:'127', sub:'100% compliance', icon: Shield, color:'text-violet-400'}, {label:'Deadstock Saved', value:'2.4k', sub:'meters this quarter', icon: Recycle, color:'text-amber-400'}].map(k => <div key={k.label} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4"><div className="flex items-start justify-between mb-3"><k.icon className={`w-4 h-4 ${k.color}`} /><span className="text-[10px] text-slate-500 uppercase">{k.label}</span></div><div className="text-[26px] font-[650] font-mono leading-none">{k.value}</div><div className="text-[11px] text-slate-500 mt-1">{k.sub}</div></div>)}
                </div>

                {/* Quick Start Guide */}
                <div className="bg-amber-500/5 border border-amber-500/10 rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span className="text-[13px] font-medium">Quick Start Guide</span>
                    <span className="text-[10px] text-slate-500 ml-auto">Press ? for help anytime</span>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {[{step:1, action:'Create RFQ', desc:'Send to matched factories', icon: Plus, view:'sourcing'}, {step:2, action:'Track Orders', desc:'Full supply chain visibility', icon: ClipboardList, view:'orders'}, {step:3, action:'Verify DPP', desc:'EU ESPR compliance', icon: QrCode, view:'dpp-vault'}, {step:4, action:'Find Deadstock', desc:'Save costs & CO₂', icon: Recycle, view:'deadstock'}].map(g => (
                      <button key={g.step} onClick={()=>setBuyerView(g.view as BuyerView)} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-amber-500/20 hover:bg-amber-500/5 transition text-left">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/10 grid place-items-center text-[11px] font-mono text-amber-500">{g.step}</div>
                        <div><div className="text-[12px] font-medium">{g.action}</div><div className="text-[10px] text-slate-500">{g.desc}</div></div>
                        <g.icon className="w-3.5 h-3.5 text-slate-600 ml-auto" />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid xl:grid-cols-3 gap-4">
                  <div className="xl:col-span-2 bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                    <h3 className="font-[550] text-[14px] mb-4 flex items-center gap-2"><Globe className="w-4 h-4 text-slate-500" /> Supply Chain Map</h3>
                    <div className="relative h-[240px] rounded-xl bg-[#050507] border border-white/5 overflow-hidden">
                      <img src="/images/factory.jpg" alt="" className="w-full h-full object-cover opacity-20" />
                      <div className="absolute inset-0">
                        {[{x:'25%', y:'40%', city:'Istanbul', orders:1}, {x:'65%', y:'45%', city:'Dhaka', orders:2}, {x:'72%', y:'50%', city:'Hanoi', orders:1}].map(p => <div key={p.city} className="absolute" style={{left:p.x, top:p.y}}><div className="relative"><div className="w-3 h-3 bg-amber-500 rounded-full animate-ping absolute" /><div className="w-3 h-3 bg-amber-500 rounded-full relative" /><div className="absolute top-4 left-1/2 -translate-x-1/2 whitespace-nowrap"><div className="px-2 py-1 bg-black/80 backdrop-blur border border-white/10 rounded text-[10px]">{p.city} • {p.orders} orders</div></div></div></div>)}
                      </div>
                    </div>
                  </div>
                  <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                    <h3 className="font-[550] text-[14px] mb-4">Sustainability</h3>
                    <div className="space-y-4">
                      {[{label:'Carbon Footprint', value: '2.1', unit:'kg/pc', change:-12}, {label:'Water Usage', value:'245', unit:'L/pc', change:-8}, {label:'Recycled Content', value:'64', unit:'%', change:+15}].map(m => <div key={m.label}><div className="flex justify-between text-[12px] mb-1.5"><span className="text-slate-400">{m.label}</span><span className={`font-mono ${m.change<0?'text-emerald-400':'text-amber-400'}`}>{m.change>0?'+':''}{m.change}%</span></div><div className="flex items-baseline gap-1"><span className="text-[20px] font-mono font-[600]">{m.value}</span><span className="text-[11px] text-slate-500">{m.unit}</span></div><div className="h-1 bg-white/5 rounded-full mt-2 overflow-hidden"><div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400" style={{width: `${60 + m.change}%`}} /></div></div>)}
                    </div>
                  </div>
                </div>
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between"><h2 className="font-[550] text-[14px]">Orders in Production</h2><button onClick={() => setShowRFQ(true)} className="px-2.5 py-1.5 bg-white text-black rounded-lg text-xs font-medium flex items-center gap-1"><Plus className="w-3 h-3" /> New RFQ</button></div>
                  <div className="divide-y divide-white/[0.03]">{mockOrders.filter(o=>o.status!=='rfq').slice(0,3).map(o => <div key={o.id} className="px-4 py-3.5 hover:bg-white/[0.02] cursor-pointer" onClick={()=>setSelectedOrder(o)}><div className="flex items-center gap-4"><div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center"><Shirt className="w-4 h-4 text-slate-400" /></div><div className="flex-1 min-w-0"><div className="flex items-center gap-2"><span className="font-medium text-[13px]">{o.product}</span><span className="text-slate-600">•</span><span className="text-[12px] text-slate-500">{o.factory}</span></div><div className="flex items-center gap-3 mt-1.5"><div className="w-32 h-1.5 bg-white/5 rounded-full overflow-hidden"><div className="h-full bg-sky-500 rounded-full" style={{width:`${o.progress}%`}} /></div><span className="text-[11px] text-slate-500">{o.status} • {o.progress}%</span></div></div><div className="text-right"><div className="text-[11px] text-slate-500">Due</div><div className="text-[13px] font-mono">{o.dueDate.slice(5)}</div></div></div></div>)}</div>
                </div>

                {/* Complete Traceability & Live Tracking */}
                <div className="grid xl:grid-cols-3 gap-4">
                  <div className="xl:col-span-2 bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-[550] text-[14px] flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-500" />
                        Live Traceability Feed
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1 text-[11px] text-emerald-400"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />Live</span>
                        <span className="text-[11px] text-slate-600">•</span>
                        <span className="text-[11px] text-slate-500">Updated just now</span>
                      </div>
                    </div>
                    
                    <div className="space-y-3 max-h-[320px] overflow-y-auto pr-2 -mr-2">
                      {[
                        { time: '14:23', factory: 'Factory Floor - Main Plant', event: 'QC passed - Batch #8847-A', product: 'Organic Tee', status: 'ok', icon: CheckCircle2 },
                        { time: '14:18', factory: 'Saigon Garments', event: 'DPP generated - RF-GRY-042', product: 'Recycled Fleece', status: 'ok', icon: QrCode },
                        { time: '14:12', factory: 'Karachi Textiles', event: 'Material received - 1,200m GOTS cotton', product: 'Linen Dress', status: 'ok', icon: Package },
                        { time: '14:05', factory: 'Factory Floor - Main Plant', event: 'Line Beta - 418 pcs completed', product: 'Denim Jacket', status: 'ok', icon: TrendingUp },
                        { time: '13:58', factory: 'Hanoi Unit 1', event: 'Water usage alert - 12% above target', product: 'Linen Dress', status: 'warn', icon: Droplets },
                        { time: '13:52', factory: 'Izmir Unit 4', event: 'Shipment departed - PO-8849', product: 'Merino Sweater', status: 'ok', icon: Truck },
                        { time: '13:47', factory: 'Factory Floor - Main Plant', event: 'Worker attendance 94% - Shift B', product: 'Organic Tee', status: 'ok', icon: Users },
                        { time: '13:41', factory: 'Saigon Garments', event: 'Certificate expiring - Oeko-Tex in 23 days', product: 'Recycled Fleece', status: 'warn', icon: AlertTriangle },
                      ].map((log, i) => (
                        <div key={i} className="flex items-start gap-3 p-2.5 -mx-2.5 rounded-xl hover:bg-white/[0.02] transition group cursor-pointer" onClick={() => addToast('info', `${log.factory}: ${log.event}`)}>
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${log.status==='ok'?'bg-emerald-500/10 border border-emerald-500/20':'bg-amber-500/10 border border-amber-500/20'}`}>
                            <log.icon className={`w-3.5 h-3.5 ${log.status==='ok'?'text-emerald-400':'text-amber-400'}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <span className="text-[11px] font-mono text-slate-500">{log.time}</span>
                              <span className="text-[12px] text-slate-300">{log.factory}</span>
                              <span className="text-slate-700">•</span>
                              <span className="text-[12px] text-white">{log.event}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{log.product}</div>
                          </div>
                          <ChevronDown className="w-3.5 h-3.5 text-slate-600 -rotate-90 opacity-0 group-hover:opacity-100 transition" />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <h3 className="font-[550] text-[13px] mb-3 flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5 text-violet-400" />
                        DPP Compliance Status
                      </h3>
                      <div className="space-y-2.5">
                        {[
                          { order: 'PO-8847', product: 'Organic Tee', dpp: 'Published', score: 98, status: 'green' },
                          { order: 'PO-8848', product: 'Recycled Fleece', dpp: 'Verified', score: 94, status: 'green' },
                          { order: 'PO-8849', product: 'Linen Dress', dpp: 'Draft', score: 76, status: 'yellow' },
                          { order: 'PO-8850', product: 'Merino Sweater', dpp: 'Missing', score: 45, status: 'red' },
                        ].map(item => (
                          <div key={item.order} className="flex items-center justify-between p-2.5 -mx-2.5 rounded-lg hover:bg-white/5 cursor-pointer" onClick={() => { setBuyerView('dpp-vault'); addToast('info', `Viewing DPP for ${item.product} — ${item.dpp}`); }}>
                            <div className="flex items-center gap-2.5">
                              <div className={`w-1.5 h-7 rounded-full ${item.status==='green'?'bg-emerald-500':item.status==='yellow'?'bg-amber-500':'bg-red-500'}`} />
                              <div>
                                <div className="text-[12px] font-medium leading-tight">{item.product}</div>
                                <div className="text-[10px] text-slate-500 font-mono">{item.order}</div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className={`text-[11px] font-medium ${item.status==='green'?'text-emerald-400':item.status==='yellow'?'text-amber-400':'text-red-400'}`}>{item.dpp}</div>
                              <div className="text-[10px] text-slate-600 font-mono">{item.score}%</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <h3 className="font-[550] text-[13px] mb-3 flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        Supply Chain Risks
                      </h3>
                      <div className="space-y-2.5">
                        {[
                          { risk: 'Certificate Expiry', count: 2, severity: 'medium', factories: ['Saigon', 'Karachi'] },
                          { risk: 'Water Usage High', count: 1, severity: 'low', factories: ['Hanoi'] },
                          { risk: 'Missing Tier 3 Data', count: 3, severity: 'high', factories: ['Dhaka', 'Izmir'] },
                        ].map((risk, i) => (
                          <div key={i} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                            <div className="flex items-start justify-between mb-1">
                              <span className="text-[12px]">{risk.risk}</span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${risk.severity==='high'?'bg-red-500/15 text-red-400 border border-red-500/20':risk.severity==='medium'?'bg-amber-500/15 text-amber-400 border border-amber-500/20':'bg-sky-500/15 text-sky-400 border border-sky-500/20'}`}>{risk.severity}</span>
                            </div>
                            <div className="text-[11px] text-slate-500">{risk.count} factories • {risk.factories.join(', ')}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Full Order Visibility */}
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                    <h2 className="font-[550] text-[14px] flex items-center gap-2">
                      <Eye className="w-4 h-4 text-slate-500" />
                      Complete Order Visibility
                    </h2>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="text-slate-500">Showing</span>
                      <select className="bg-black/50 border border-white/10 rounded px-2 py-1 outline-none">
                        <option>All Orders (6)</option>
                        <option>In Production (4)</option>
                        <option>At Risk (2)</option>
                      </select>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/[0.01]">
                          <th className="text-left px-4 py-2.5 text-[11px] font-medium text-slate-500 uppercase tracking-wide">Order</th>
                          <th className="text-left px-4 py-2.5 text-[11px] font-medium text-slate-500 uppercase tracking-wide">Product</th>
                          <th className="text-left px-4 py-2.5 text-[11px] font-medium text-slate-500 uppercase tracking-wide">Factory & Tier</th>
                          <th className="text-left px-4 py-2.5 text-[11px] font-medium text-slate-500 uppercase tracking-wide">Traceability</th>
                          <th className="text-left px-4 py-2.5 text-[11px] font-medium text-slate-500 uppercase tracking-wide">DPP</th>
                          <th className="text-left px-4 py-2.5 text-[11px] font-medium text-slate-500 uppercase tracking-wide">Risk</th>
                          <th className="text-left px-4 py-2.5 text-[11px] font-medium text-slate-500 uppercase tracking-wide">Progress</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.03]">
                        {mockOrders.map(o => {
                          const factory = mockFactories.find(f => f.name.includes(o.factory?.split(' ')[0] || ''));
                          const traceScore = o.id === '1' ? 94 : o.id === '2' ? 88 : o.id === '3' ? 76 : o.id === '4' ? 91 : 82;
                          const dppStatus = o.id === '1' ? 'published' : o.id === '2' ? 'verified' : o.id === '3' ? 'draft' : 'missing';
                          const risk = traceScore >= 90 ? 'low' : traceScore >= 75 ? 'medium' : 'high';
                          return (
                            <tr key={o.id} className="hover:bg-white/[0.02] cursor-pointer transition" onClick={()=>setSelectedOrder(o)}>
                              <td className="px-4 py-3">
                                <div className="font-mono text-[12px] text-amber-400">{o.po}</div>
                                <div className="text-[10px] text-slate-600">{o.buyer}</div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-[13px]">{o.product}</div>
                                <div className="text-[11px] text-slate-500">{(o.qty ?? 0).toLocaleString()} pcs • ${((o.value/1000) ?? 0).toFixed(0)}k</div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[12px]">{o.factory || 'TBD'}</span>
                                  {factory && <span className="px-1 py-0.5 bg-white/5 border border-white/10 rounded text-[9px] font-mono">T{factory.tier}</span>}
                                </div>
                                <div className="flex items-center gap-1 mt-1">
                                  <div className={`w-1 h-1 rounded-full ${factory?.status==='green'?'bg-emerald-500':factory?.status==='yellow'?'bg-amber-500':'bg-slate-600'}`} />
                                  <span className="text-[10px] text-slate-500">{factory?.country || '—'}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-16 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${traceScore>=90?'bg-emerald-500':traceScore>=75?'bg-amber-500':'bg-red-500'}`} style={{width: `${traceScore}%`}} />
                                  </div>
                                  <span className={`text-[11px] font-mono ${traceScore>=90?'text-emerald-400':traceScore>=75?'text-amber-400':'text-red-400'}`}>{traceScore}%</span>
                                </div>
                                <div className="text-[10px] text-slate-600 mt-0.5">4 tiers mapped</div>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] border ${dppStatus==='published'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':dppStatus==='verified'?'bg-sky-500/10 text-sky-400 border-sky-500/20':dppStatus==='draft'?'bg-amber-500/10 text-amber-400 border-amber-500/20':'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                                  {dppStatus==='published' && <CheckCircle2 className="w-3 h-3" />}
                                  {dppStatus==='verified' && <Shield className="w-3 h-3" />}
                                  {dppStatus==='draft' && <Clock className="w-3 h-3" />}
                                  {dppStatus==='missing' && <X className="w-3 h-3" />}
                                  {dppStatus}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`text-[11px] px-2 py-0.5 rounded-full border ${risk==='low'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':risk==='medium'?'bg-amber-500/10 text-amber-400 border-amber-500/20':'bg-red-500/10 text-red-400 border-red-500/20'}`}>{risk}</span>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-20 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                    <div className="h-full bg-white rounded-full transition-all" style={{width: `${o.progress}%`}} />
                                  </div>
                                  <span className="text-[11px] font-mono w-8">{o.progress}%</span>
                                </div>
                                <div className="text-[10px] text-slate-600 mt-0.5">Due {o.dueDate.slice(5)}</div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* BUYER SOURCING */}
            {role === 'buyer' && buyerView === 'sourcing' && (
              <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                  <h1 className="text-[28px] font-[650] tracking-tight mb-2">Create RFQ</h1>
                  <p className="text-slate-500 text-[13px]">Multi-step builder • Supplier disclosure required • DPP & EPR compliance upfront</p>
                  <div className="flex items-center justify-center gap-2 mt-3">
                    <span className="text-[11px] text-slate-500">Target Market:</span>
                    <select value={targetMarket} onChange={e => setTargetMarket(e.target.value as any)} className="h-7 px-2 bg-white/5 border border-white/10 rounded-lg text-[11px] outline-none">
                      <option value="EU">🇪🇺 European Union</option>
                      <option value="UK">🇬🇧 United Kingdom</option>
                      <option value="US">🇺🇸 United States</option>
                      <option value="Other">🌍 Other</option>
                    </select>
                    {targetMarket === 'EU' && (
                      <select value={targetCountry} onChange={e => setTargetCountry(e.target.value)} className="h-7 px-2 bg-white/5 border border-white/10 rounded-lg text-[11px] outline-none">
                        <option value="DE">🇩🇪 Germany</option>
                        <option value="FR">🇫🇷 France</option>
                        <option value="IT">🇮🇹 Italy</option>
                        <option value="NL">🇳🇱 Netherlands</option>
                        <option value="ES">🇪🇸 Spain</option>
                        <option value="PL">🇵🇱 Poland</option>
                      </select>
                    )}
                  </div>
                </div>

                {/* Step Progress */}
                <div className="flex items-center gap-2 mb-6">
                  {[
                    { n: 1, label: 'Product' },
                    { n: 2, label: 'Materials' },
                    { n: 3, label: 'Suppliers' },
                    { n: 4, label: 'Compliance' },
                    { n: 5, label: 'Review' },
                  ].map((s, i) => (
                    <div key={s.n} className="flex items-center gap-2 flex-1">
                      <button onClick={()=>setRfqBuilderStep(s.n)} className={`w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-medium transition ${rfqBuilderStep>=s.n?'bg-amber-500 text-black':'bg-white/5 border border-white/10 text-slate-500'}`}>
                        {rfqBuilderStep>s.n ? <CheckCircle2 className="w-4 h-4" /> : s.n}
                      </button>
                      <span className={`text-[11px] ${rfqBuilderStep>=s.n?'text-white':'text-slate-600'}`}>{s.label}</span>
                      {i < 4 && <div className={`flex-1 h-0.5 rounded-full ${rfqBuilderStep>s.n?'bg-amber-500':'bg-white/10'}`} />}
                    </div>
                  ))}
                </div>

                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-6 md:p-8">
                  {/* Step 1: Product Details */}
                  {rfqBuilderStep === 1 && (
                    <div className="space-y-5">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[12px] text-slate-400 mb-1.5 block">Product Name</label>
                          <input value={rfqBuilderData.productName} onChange={e=>setRfqBuilderData({...rfqBuilderData, productName: e.target.value})} placeholder="e.g. Organic Cotton Tee" className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50 focus:bg-white/[0.07] transition" />
                        </div>
                        <div>
                          <label className="text-[12px] text-slate-400 mb-1.5 block">Category</label>
                          <select value={rfqBuilderData.category} onChange={e=>setRfqBuilderData({...rfqBuilderData, category: e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50">
                            <option>Apparel</option><option>Knitwear</option><option>Denim</option><option>Outerwear</option><option>Activewear</option><option>Accessories</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid md:grid-cols-3 gap-4">
                        <div>
                          <label className="text-[12px] text-slate-400 mb-1.5 block">Quantity</label>
                          <input type="number" value={rfqBuilderData.qty} onChange={e=>setRfqBuilderData({...rfqBuilderData, qty: parseInt(e.target.value)||0})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] font-mono outline-none focus:border-amber-500/50" />
                        </div>
                        <div>
                          <label className="text-[12px] text-slate-400 mb-1.5 block">Target Price (USD)</label>
                          <input type="number" step="0.01" value={rfqBuilderData.targetPrice} onChange={e=>setRfqBuilderData({...rfqBuilderData, targetPrice: parseFloat(e.target.value)||0})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] font-mono outline-none focus:border-amber-500/50" />
                        </div>
                        <div>
                          <label className="text-[12px] text-slate-400 mb-1.5 block">Delivery Date</label>
                          <input type="date" value={rfqBuilderData.deliveryDate} onChange={e=>setRfqBuilderData({...rfqBuilderData, deliveryDate: e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50" />
                        </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[12px] text-slate-400 mb-1.5 block">Incoterm</label>
                          <select value={rfqBuilderData.incoterm} onChange={e=>setRfqBuilderData({...rfqBuilderData, incoterm: e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50">
                            <option>FOB</option><option>CIF</option><option>DDP</option><option>EXW</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[12px] text-slate-400 mb-1.5 block">Payment Terms</label>
                          <select value={rfqBuilderData.paymentTerms} onChange={e=>setRfqBuilderData({...rfqBuilderData, paymentTerms: e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50">
                            <option>Net 30</option><option>Net 60</option><option>L/C at sight</option><option>30/60/10</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="text-[12px] text-slate-400 mb-1.5 block">Size Breakdown</label>
                        <div className="flex flex-wrap gap-2">
                          {['XS','S','M','L','XL','XXL'].map(size => (
                            <button key={size} onClick={()=>{
                              const sizes = rfqBuilderData.sizes.includes(size) ? rfqBuilderData.sizes.filter(s=>s!==size) : [...rfqBuilderData.sizes, size];
                              setRfqBuilderData({...rfqBuilderData, sizes});
                            }} className={`px-3 py-1.5 rounded-lg text-xs border transition ${rfqBuilderData.sizes.includes(size)?'bg-amber-500 text-black border-amber-500':'bg-white/5 border-white/10 text-slate-400'}`}>
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Materials & Cost Configuration */}
                  {rfqBuilderStep === 2 && (
                    <div className="space-y-5">
                      {/* Live Cost Dashboard */}
                      {(() => {
                        const cost = calculateTotalCost({
                          ...rfqCostConfig,
                          quantity: rfqBuilderData.qty || 5000,
                          unitPrice: rfqBuilderData.targetPrice || 12.5,
                          countryCode: rfqBuilderData.selectedFactories[0] ? mockFactories.find(f=>f.id===rfqBuilderData.selectedFactories[0])?.countryCode || 'BD' : 'BD',
                          hsCode: '6109',
                          targetMarket,
                          targetCountry,
                        });
                        return (
                          <div className="p-4 rounded-xl bg-sky-500/5 border border-sky-500/10">
                            <div className="flex items-center justify-between mb-3">
                              <div className="text-[13px] font-medium text-sky-400 flex items-center gap-2">
                                <BarChart3 className="w-4 h-4" /> Live Cost Breakdown
                              </div>
                              <div className="text-[11px] text-slate-500">{rfqBuilderData.qty || 5000} units • {targetMarket} market</div>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
                              <div className="p-2 rounded-lg bg-white/[0.02]">
                                <div className="text-[10px] text-slate-500">Product</div>
                                <div className="text-[13px] font-mono">{formatCurrencyCompact(cost.landingCost.productCost)}</div>
                              </div>
                              <div className="p-2 rounded-lg bg-white/[0.02]">
                                <div className="text-[10px] text-slate-500">Shipping</div>
                                <div className="text-[13px] font-mono">{formatCurrencyCompact(cost.landingCost.shippingCost)}</div>
                              </div>
                              <div className="p-2 rounded-lg bg-white/[0.02]">
                                <div className="text-[10px] text-slate-500">Duty ({cost.landingCost.importDuty}%)</div>
                                <div className="text-[13px] font-mono">{formatCurrencyCompact(cost.landingCost.importDutyAmount)}</div>
                              </div>
                              <div className="p-2 rounded-lg bg-white/[0.02]">
                                <div className="text-[10px] text-slate-500">VAT</div>
                                <div className="text-[13px] font-mono">{formatCurrencyCompact(cost.landingCost.vat)}</div>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
                              <div className="p-2 rounded-lg bg-white/[0.02]">
                                <div className="text-[10px] text-slate-500">EPR Packaging</div>
                                <div className="text-[13px] font-mono">{formatCurrencyCompact(cost.eprBreakdown.packagingCost)}</div>
                              </div>
                              <div className="p-2 rounded-lg bg-white/[0.02]">
                                <div className="text-[10px] text-slate-500">EPR Textile</div>
                                <div className="text-[13px] font-mono">{formatCurrencyCompact(cost.eprBreakdown.textileCost)}</div>
                              </div>
                              <div className="p-2 rounded-lg bg-white/[0.02]">
                                <div className="text-[10px] text-slate-500">EPR Trims</div>
                                <div className="text-[13px] font-mono">{formatCurrencyCompact(cost.eprBreakdown.trimCost)}</div>
                              </div>
                              <div className="p-2 rounded-lg bg-white/[0.02]">
                                <div className="text-[10px] text-slate-500">End of Life</div>
                                <div className="text-[13px] font-mono">{formatCurrencyCompact(cost.eprBreakdown.endOfLifeCost)}</div>
                              </div>
                            </div>
                            {cost.eprBreakdown.recyclingCredit > 0 && (
                              <div className="p-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10 mb-2">
                                <div className="text-[10px] text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Recycling Credit</div>
                                <div className="text-[13px] font-mono text-emerald-400">-{formatCurrencyCompact(cost.eprBreakdown.recyclingCredit)}</div>
                              </div>
                            )}
                            <div className="pt-2 border-t border-white/5">
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="text-[12px] font-medium">Total Landed + EPR + Materials</div>
                                  <div className="text-[10px] text-slate-500">Per unit: {formatCurrency(cost.grandTotalPerUnit)}</div>
                                </div>
                                <div className="text-[20px] font-mono font-[600] text-amber-400">{formatCurrencyCompact(cost.grandTotal)}</div>
                              </div>
                            </div>
                            {cost.eprBreakdown.savingsTips.length > 0 && (
                              <div className="mt-3 space-y-1">
                                {cost.eprBreakdown.savingsTips.slice(0, 3).map((tip, i) => (
                                  <div key={i} className="flex items-start gap-2 text-[11px] text-amber-300">
                                    <Zap className="w-3 h-3 mt-0.5 shrink-0 text-amber-500" />
                                    {tip}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      <div className="grid md:grid-cols-2 gap-5">
                        {/* Fabric Selection */}
                        <div>
                          <label className="text-[12px] text-slate-400 mb-2 block flex items-center gap-2">
                            <Layers className="w-3.5 h-3.5" /> Fabric Material
                            <span className="text-[10px] text-slate-600">(select 1)</span>
                          </label>
                          <div className="space-y-1.5">
                            {materialOptions.filter(m => m.category === 'fabric').map(mat => (
                              <button
                                key={mat.id}
                                onClick={() => setRfqCostConfig(prev => ({ ...prev, materials: [mat.id] }))}
                                className={`w-full flex items-center justify-between p-2.5 rounded-lg border transition text-left ${rfqCostConfig.materials.includes(mat.id) ? 'bg-sky-500/5 border-sky-500/20' : 'bg-white/[0.02] border-white/5 hover:border-white/10'}`}
                              >
                                <div className="flex items-center gap-2">
                                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition ${rfqCostConfig.materials.includes(mat.id) ? 'bg-sky-500 border-sky-500' : 'border-white/20'}`}>
                                    {rfqCostConfig.materials.includes(mat.id) && <CheckCircle2 className="w-3 h-3 text-black" />}
                                  </div>
                                  <div>
                                    <div className="text-[12px]">{mat.name}</div>
                                    <div className="text-[10px] text-slate-500">{mat.weightG}g/unit • EPR {mat.eprMultiplier}x</div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-[11px] font-mono">{mat.costPerUnit >= 0 ? '+' : ''}{formatCurrency(mat.costPerUnit)}/u</div>
                                  {mat.recyclable && <div className="text-[9px] text-emerald-400">Recyclable</div>}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Trims Selection */}
                        <div>
                          <label className="text-[12px] text-slate-400 mb-2 block flex items-center gap-2">
                            <Scissors className="w-3.5 h-3.5" /> Trims & Components
                            <span className="text-[10px] text-slate-600">(toggle to adjust EPR)</span>
                          </label>
                          <div className="space-y-1.5">
                            {materialOptions.filter(m => m.category === 'trim').map(trim => (
                              <button
                                key={trim.id}
                                onClick={() => setRfqCostConfig(prev => ({
                                  ...prev,
                                  trims: prev.trims.includes(trim.id) ? prev.trims.filter(t => t !== trim.id) : [...prev.trims, trim.id]
                                }))}
                                className={`w-full flex items-center justify-between p-2.5 rounded-lg border transition text-left ${rfqCostConfig.trims.includes(trim.id) ? 'bg-amber-500/5 border-amber-500/20' : 'bg-white/[0.02] border-white/5 hover:border-white/10'}`}
                              >
                                <div className="flex items-center gap-2">
                                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition ${rfqCostConfig.trims.includes(trim.id) ? 'bg-amber-500 border-amber-500' : 'border-white/20'}`}>
                                    {rfqCostConfig.trims.includes(trim.id) && <CheckCircle2 className="w-3 h-3 text-black" />}
                                  </div>
                                  <div>
                                    <div className="text-[12px]">{trim.name}</div>
                                    <div className="text-[10px] text-slate-500">{trim.weightG}g • EPR {trim.eprMultiplier}x</div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-[11px] font-mono">{trim.costPerUnit >= 0 ? '+' : ''}{formatCurrency(trim.costPerUnit)}/u</div>
                                  {trim.eprMultiplier > 1.2 && <div className="text-[9px] text-red-400">High EPR</div>}
                                  {trim.eprMultiplier < 0.8 && <div className="text-[9px] text-emerald-400">Low EPR</div>}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Packaging & Recycling */}
                      <div className="grid md:grid-cols-2 gap-5">
                        <div>
                          <label className="text-[12px] text-slate-400 mb-2 block flex items-center gap-2">
                            <Package className="w-3.5 h-3.5" /> Packaging
                          </label>
                          <div className="space-y-1.5">
                            {materialOptions.filter(m => m.category === 'packaging').map(pack => (
                              <button
                                key={pack.id}
                                onClick={() => setRfqCostConfig(prev => ({ ...prev, packaging: pack.id }))}
                                className={`w-full flex items-center justify-between p-2.5 rounded-lg border transition text-left ${rfqCostConfig.packaging === pack.id ? 'bg-violet-500/5 border-violet-500/20' : 'bg-white/[0.02] border-white/5 hover:border-white/10'}`}
                              >
                                <div className="flex items-center gap-2">
                                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition ${rfqCostConfig.packaging === pack.id ? 'bg-violet-500 border-violet-500' : 'border-white/20'}`}>
                                    {rfqCostConfig.packaging === pack.id && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                                  </div>
                                  <div>
                                    <div className="text-[12px]">{pack.name}</div>
                                    <div className="text-[10px] text-slate-500">{pack.weightG}g • EPR {pack.eprMultiplier}x</div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-[11px] font-mono">{pack.costPerUnit >= 0 ? '+' : ''}{formatCurrency(pack.costPerUnit)}/u</div>
                                  {pack.recyclable && <div className="text-[9px] text-emerald-400">Recyclable</div>}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="text-[12px] text-slate-400 mb-2 block flex items-center gap-2">
                            <Recycle className="w-3.5 h-3.5" /> End-of-Life Program
                          </label>
                          <button
                            onClick={() => setRfqCostConfig(prev => ({ ...prev, includeRecycling: !prev.includeRecycling }))}
                            className={`w-full p-3 rounded-lg border transition text-left ${rfqCostConfig.includeRecycling ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-white/[0.02] border-white/5 hover:border-white/10'}`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-5 h-5 rounded border flex items-center justify-center transition ${rfqCostConfig.includeRecycling ? 'bg-emerald-500 border-emerald-500' : 'border-white/20'}`}>
                                {rfqCostConfig.includeRecycling && <CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                              </div>
                              <div>
                                <div className="text-[13px] font-medium">Enable Take-Back & Recycling</div>
                                <div className="text-[11px] text-slate-500">Reduces disposal costs by 78% and earns recycling credits</div>
                                {rfqCostConfig.includeRecycling && (
                                  <div className="text-[11px] text-emerald-400 mt-1">Saves ~$0.30/unit on end-of-life fees</div>
                                )}
                              </div>
                            </div>
                          </button>

                          <label className="text-[12px] text-slate-400 mb-2 block mt-4">Required Certifications</label>
                          <div className="flex flex-wrap gap-2">
                            {['GOTS','Oeko-Tex','Fair Trade','GRS','BSCI','WRAP'].map(cert => (
                              <button key={cert} onClick={()=>{
                                const certs = rfqBuilderData.certifications.includes(cert) ? rfqBuilderData.certifications.filter(c=>c!==cert) : [...rfqBuilderData.certifications, cert];
                                setRfqBuilderData({...rfqBuilderData, certifications: certs});
                              }} className={`px-3 py-1.5 rounded-lg text-xs border transition ${rfqBuilderData.certifications.includes(cert)?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':'bg-white/5 border-white/10 text-slate-400'}`}>
                                {cert}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="text-[12px] text-slate-400 mb-1.5 block">Color Options</label>
                        <div className="flex flex-wrap gap-2">
                          {['Natural','Black','White','Navy','Heather Grey','Sage','Ochre','Indigo'].map(col => (
                            <button key={col} onClick={()=>{
                              const cols = rfqBuilderData.colors.includes(col) ? rfqBuilderData.colors.filter(c=>c!==col) : [...rfqBuilderData.colors, col];
                              setRfqBuilderData({...rfqBuilderData, colors: cols});
                            }} className={`px-3 py-1.5 rounded-lg text-xs border transition ${rfqBuilderData.colors.includes(col)?'bg-violet-500/10 text-violet-400 border-violet-500/20':'bg-white/5 border-white/10 text-slate-400'}`}>
                              {col}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Supplier Selection */}
                  {rfqBuilderStep === 3 && (
                    <div className="space-y-5">
                      <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/10">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                          <div className="text-[12px] text-slate-400">
                            <span className="text-amber-400 font-medium">Multi-Tier Disclosure Required:</span> Selected suppliers must disclose their full Tier 2-4 supply chain on TEXTILE GRID to submit bids. Buyers will see compliance scores, DPP completeness, and EPR risk before awarding.
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="text-[12px] text-slate-400 mb-2">Select up to 3 Tier-1 factories to receive this RFQ:</div>
                        {mockFactories.filter(f=>f.tier===1).map(factory => (
                          <div key={factory.id} onClick={()=>{
                            const selected = rfqBuilderData.selectedFactories.includes(factory.id) ? rfqBuilderData.selectedFactories.filter(fid=>fid!==factory.id) : rfqBuilderData.selectedFactories.length<3 ? [...rfqBuilderData.selectedFactories, factory.id] : rfqBuilderData.selectedFactories;
                            setRfqBuilderData({...rfqBuilderData, selectedFactories: selected});
                          }} className={`p-4 rounded-xl border cursor-pointer transition flex items-start gap-3 ${rfqBuilderData.selectedFactories.includes(factory.id)?'bg-amber-500/5 border-amber-500/20':'bg-white/[0.02] border-white/5 hover:border-white/10'}`}>
                            <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${rfqBuilderData.selectedFactories.includes(factory.id)?'bg-amber-500 border-amber-500':'border-white/20'}`}>
                              {rfqBuilderData.selectedFactories.includes(factory.id) && <CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-1">
                                <div className="font-medium text-[13px]">{factory.name}</div>
                                <div className="flex items-center gap-2">
                                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${factory.complianceScore>=85?'bg-emerald-500/10 text-emerald-400':'bg-amber-500/10 text-amber-400'}`}>{factory.complianceScore}/100</span>
                                  <span className="text-[11px] text-slate-500">{factory.country}</span>
                                </div>
                              </div>
                              <div className="text-[11px] text-slate-500">{factory.type} • {(factory.workers ?? 0).toLocaleString()} workers • {factory.certifications.join(', ')}</div>
                              {/* Total Cost Estimate with Materials & EPR */}
                              {(() => {
                                const totalCost = calculateTotalCost({
                                  ...rfqCostConfig,
                                  quantity: rfqBuilderData.qty || 5000,
                                  unitPrice: rfqBuilderData.targetPrice || 12.5,
                                  countryCode: factory.countryCode,
                                  hsCode: factory.hsCodes[0] || '6109',
                                  targetMarket,
                                  targetCountry,
                                });
                                return (
                                  <div className="mt-2 space-y-1.5">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="px-2 py-0.5 rounded bg-sky-500/5 border border-sky-500/10 text-[10px] text-sky-400">
                                        Total: {formatCurrencyCompact(totalCost.grandTotal)} ({formatCurrency(totalCost.grandTotalPerUnit)}/unit)
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-emerald-500/5 border border-emerald-500/10 text-[10px] text-emerald-400">
                                        Duty: {totalCost.landingCost.importDuty}% • {totalCost.landingCost.tradeAgreement.code}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-violet-500/5 border border-violet-500/10 text-[10px] text-violet-400">
                                        EPR: {formatCurrencyCompact(totalCost.eprBreakdown.totalEpr)}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-[10px] text-slate-500">Breakdown:</span>
                                      <span className="text-[10px] text-slate-400">Product {formatCurrencyCompact(totalCost.landingCost.productCost)}</span>
                                      <span className="text-[10px] text-slate-600">•</span>
                                      <span className="text-[10px] text-slate-400">Ship {formatCurrencyCompact(totalCost.landingCost.shippingCost)}</span>
                                      <span className="text-[10px] text-slate-600">•</span>
                                      <span className="text-[10px] text-slate-400">Duty {formatCurrencyCompact(totalCost.landingCost.importDutyAmount)}</span>
                                      <span className="text-[10px] text-slate-600">•</span>
                                      <span className="text-[10px] text-slate-400">VAT {formatCurrencyCompact(totalCost.landingCost.vat)}</span>
                                      <span className="text-[10px] text-slate-600">•</span>
                                      <span className="text-[10px] text-slate-400">Materials {formatCurrencyCompact(totalCost.materialCost)}</span>
                                      <span className="text-[10px] text-slate-600">•</span>
                                      <span className="text-[10px] text-slate-400">EPR {formatCurrencyCompact(totalCost.eprBreakdown.totalEpr)}</span>
                                    </div>
                                    {totalCost.savings > 0 && (
                                      <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                                        <Zap className="w-3 h-3" /> Saving ${((totalCost.savings / (rfqBuilderData.qty || 5000)) ?? 0).toFixed(2)}/unit vs default config
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                              <div className="mt-2 flex gap-1.5">
                                {factory.children?.map(childId => {
                                  const child = mockFactories.find(f=>f.id===childId);
                                  return child ? (
                                    <span key={childId} className={`px-1.5 py-0.5 rounded text-[9px] border ${child.complianceScore>=85?'bg-emerald-500/5 text-emerald-400 border-emerald-500/10':'bg-amber-500/5 text-amber-400 border-amber-500/10'}`}>
                                      T{child.tier}: {child.name.split(' ')[0]}
                                    </span>
                                  ) : null;
                                })}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Selected: {rfqBuilderData.selectedFactories.length}/3 factories
                      </div>

                      {/* Selected Suppliers Cost Comparison */}
                      {rfqBuilderData.selectedFactories.length > 0 && (
                        <div className="mt-4 p-4 rounded-xl bg-sky-500/5 border border-sky-500/10">
                          <div className="text-[12px] font-medium text-sky-400 mb-3 flex items-center gap-2">
                            <BarChart3 className="w-4 h-4" /> Cost Comparison — Selected Suppliers (Full Total)
                          </div>
                          {(() => {
                            const selectedFactoryData = rfqBuilderData.selectedFactories.map(fid => mockFactories.find(f => f.id === fid)).filter(Boolean);
                            const costs = selectedFactoryData.map(f => {
                              const total = calculateTotalCost({
                                ...rfqCostConfig,
                                quantity: rfqBuilderData.qty || 5000,
                                unitPrice: rfqBuilderData.targetPrice || 12.5,
                                countryCode: f!.countryCode,
                                hsCode: f!.hsCodes[0] || '6109',
                                targetMarket,
                                targetCountry,
                              });
                              return { factory: f!, total };
                            }).sort((a, b) => a.total.grandTotal - b.total.grandTotal);
                            const cheapest = costs[0];
                            return (
                              <div className="space-y-2">
                                {costs.map(({ factory, total }, i) => (
                                  <div key={factory.id} className={`flex items-center gap-3 p-2 rounded-lg ${i === 0 ? 'bg-emerald-500/5 border border-emerald-500/10' : 'bg-white/[0.02]'}`}>
                                    <div className="w-6 h-6 rounded bg-white/5 grid place-items-center text-[10px] font-mono">{i + 1}</div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[12px] font-medium truncate">{factory.name}</span>
                                        {i === 0 && <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 rounded text-[9px] font-medium">BEST TOTAL</span>}
                                      </div>
                                      <div className="text-[10px] text-slate-500">{factory.country} • {total.landingCost.tradeAgreement.code} • {total.landingCost.shippingDays} days</div>
                                      <div className="text-[10px] text-slate-600 mt-0.5">
                                        Landed {formatCurrencyCompact(total.landingCost.totalLanded)} + EPR {formatCurrencyCompact(total.eprBreakdown.totalEpr)} + Materials {formatCurrencyCompact(total.materialCost)}
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className={`text-[13px] font-mono font-[600] ${i === 0 ? 'text-emerald-400' : 'text-slate-300'}`}>{formatCurrency(total.grandTotalPerUnit)}/u</div>
                                      <div className="text-[10px] text-slate-500">{formatCurrencyCompact(total.grandTotal)} total</div>
                                      {i > 0 && (
                                        <div className="text-[10px] text-amber-400">+{formatCurrencyCompact(total.grandTotal - cheapest.total.grandTotal)} vs best</div>
                                      )}
                                      {total.savings > 0 && (
                                        <div className="text-[10px] text-emerald-400">Saved {formatCurrencyCompact(total.savings)} via config</div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Step 4: Compliance Requirements */}
                  {rfqBuilderStep === 4 && (
                    <div className="space-y-5">
                      <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                        <div className="flex items-start gap-2">
                          <Shield className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                          <div className="text-[12px] text-slate-400">
                            <span className="text-emerald-400 font-medium">DPP & Compliance Pre-Check:</span> All selected suppliers must provide: (1) Full Tier 2-4 supply chain disclosure, (2) Environmental data (carbon, water, energy), (3) Certification verification, (4) DPP draft before bid submission. Suppliers with incomplete data will be flagged with EPR risk scores.
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        {[
                          { label: 'DPP Required', desc: 'Suppliers must submit DPP draft with bid', checked: rfqBuilderData.dppRequired, onChange: ()=>setRfqBuilderData({...rfqBuilderData, dppRequired: !rfqBuilderData.dppRequired}) },
                          { label: 'Sample Required', desc: 'Lab dip + fit sample + PP sample before production', checked: rfqBuilderData.sampleRequired, onChange: ()=>setRfqBuilderData({...rfqBuilderData, sampleRequired: !rfqBuilderData.sampleRequired}) },
                          { label: 'Full Chain Disclosure', desc: 'Tier 2 (fabric), Tier 3 (yarn), Tier 4 (raw material) suppliers must be onboarded', checked: true, disabled: true },
                          { label: 'Certificate Verification', desc: 'All certificates must be uploaded and verified on platform', checked: true, disabled: true },
                          { label: 'EPR Compliance Check', desc: 'Automatic EPR risk scoring for EU/FR/DE/IT/UK markets', checked: true, disabled: true },
                        ].map((item, i) => (
                          <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5">
                            <button onClick={item.onChange} disabled={item.disabled} className={`w-5 h-5 rounded-md border flex items-center justify-center transition mt-0.5 ${item.checked?'bg-emerald-500 border-emerald-500':'border-white/20'}`}>
                              {item.checked && <CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                            </button>
                            <div>
                              <div className="text-[13px] font-medium">{item.label}</div>
                              <div className="text-[11px] text-slate-500">{item.desc}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div>
                        <label className="text-[12px] text-slate-400 mb-1.5 block">Additional Notes</label>
                        <textarea value={rfqBuilderData.notes} onChange={e=>setRfqBuilderData({...rfqBuilderData, notes: e.target.value})} rows={4} placeholder="Special requirements, packaging details, shipping instructions..." className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50 resize-none" />
                      </div>
                    </div>
                  )}

                  {/* Step 5: Review & Send */}
                  {rfqBuilderStep === 5 && (
                    <div className="space-y-5">
                      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                        <h3 className="text-[14px] font-medium mb-3">RFQ Summary</h3>
                        <div className="grid grid-cols-2 gap-3 text-[12px]">
                          <div><div className="text-slate-500">Product</div><div className="text-white">{rfqBuilderData.productName || '—'}</div></div>
                          <div><div className="text-slate-500">Category</div><div className="text-white">{rfqBuilderData.category}</div></div>
                          <div><div className="text-slate-500">Quantity</div><div className="text-white font-mono">{(rfqBuilderData.qty ?? 0).toLocaleString()}</div></div>
                          <div><div className="text-slate-500">Target Price</div><div className="text-white font-mono">${rfqBuilderData.targetPrice}</div></div>
                          <div><div className="text-slate-500">Delivery</div><div className="text-white">{rfqBuilderData.deliveryDate || '—'}</div></div>
                          <div><div className="text-slate-500">Incoterm</div><div className="text-white">{rfqBuilderData.incoterm} / {rfqBuilderData.paymentTerms}</div></div>
                          <div><div className="text-slate-500">Certifications</div><div className="text-white">{rfqBuilderData.certifications.join(', ') || 'None selected'}</div></div>
                          <div><div className="text-slate-500">Materials</div><div className="text-white">{rfqBuilderData.materials.join(', ') || 'None selected'}</div></div>
                          <div><div className="text-slate-500">Colors</div><div className="text-white">{rfqBuilderData.colors.join(', ') || 'None selected'}</div></div>
                          <div><div className="text-slate-500">Sizes</div><div className="text-white">{rfqBuilderData.sizes.join(', ') || 'None selected'}</div></div>
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/10">
                        <h3 className="text-[14px] font-medium mb-2">Selected Suppliers ({rfqBuilderData.selectedFactories.length})</h3>
                        {rfqBuilderData.selectedFactories.length === 0 ? (
                          <div className="text-[12px] text-slate-500">No suppliers selected. Go back to Step 3.</div>
                        ) : (
                          <div className="space-y-2">
                            {rfqBuilderData.selectedFactories.map(fid => {
                              const f = mockFactories.find(fac=>fac.id===fid);
                              return f ? (
                                <div key={fid} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                                  <div className="flex items-center gap-2">
                                    <Factory className="w-4 h-4 text-slate-500" />
                                    <span className="text-[12px]">{f.name}</span>
                                  </div>
                                  <span className={`text-[11px] ${f.complianceScore>=85?'text-emerald-400':'text-amber-400'}`}>{f.complianceScore}/100</span>
                                </div>
                              ) : null;
                            })}
                          </div>
                        )}
                      </div>
                      <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                          <div className="text-[12px] text-slate-400">
                            <span className="text-emerald-400 font-medium">All bids will include:</span> Full Tier 2-4 supply chain disclosure, DPP completeness score, EPR risk assessment, certificate verification, and environmental impact data. Suppliers without complete disclosure will be flagged automatically.
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Navigation */}
                  <div className="flex gap-3 mt-8 pt-6 border-t border-white/5">
                    <button onClick={()=>setRfqBuilderStep(Math.max(1, rfqBuilderStep-1))} disabled={rfqBuilderStep===1} className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[13px] disabled:opacity-30">Previous</button>
                    {rfqBuilderStep < 5 ? (
                      <button onClick={()=>{
                        const err = getRfqStepError(rfqBuilderStep);
                        if (err) { addToast('warning', err); return; }
                        setRfqBuilderStep(rfqBuilderStep+1);
                      }} className="flex-1 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[13px] font-medium flex items-center justify-center gap-2">Next Step <ArrowRight className="w-4 h-4" /></button>
                    ) : (
                      <button onClick={()=>{
                        const err = getRfqStepError(1) || getRfqStepError(3);
                        if (err) { addToast('warning', err); return; }
                        if (rfqBuilderData.selectedFactories.length === 0) { addToast('warning', 'Please select at least 1 supplier'); return; }
                        const newRFQ: RFQ = {
                          id: `RFQ-2026-${String(mockRFQs.length+1).padStart(3,'0')}`,
                          title: rfqBuilderData.productName,
                          buyer: 'Global Brand Workspace',
                          product: rfqBuilderData.productName,
                          category: rfqBuilderData.category,
                          qty: rfqBuilderData.qty,
                          targetPrice: rfqBuilderData.targetPrice,
                          deliveryDate: rfqBuilderData.deliveryDate,
                          hsCode: '6109',
                          certifications: rfqBuilderData.certifications,
                          materials: rfqBuilderData.materials,
                          status: 'sent',
                          sentDate: new Date().toISOString().split('T')[0],
                          deadline: new Date(Date.now()+7*24*60*60*1000).toISOString().split('T')[0],
                          quotes: [],
                        };
                        mockRFQs.push(newRFQ);
                        setRfqBuilderStep(1);
                        setRfqBuilderData({
                          productName: '', category: 'Apparel', qty: 1000, targetPrice: 0, currency: 'USD',
                          deliveryDate: '', certifications: [], materials: [], colors: [], sizes: [],
                          techPack: null, incoterm: 'FOB', paymentTerms: 'Net 60', selectedFactories: [],
                          notes: '', dppRequired: true, sampleRequired: true, aqlLevel: '2.5',
                        });
                        setBuyerView('orders');
                        addToast('success', `RFQ ${newRFQ.id} sent to ${rfqBuilderData.selectedFactories.length} factory(s) with full disclosure requirements!`);
                      }} className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-[13px] font-medium flex items-center justify-center gap-2">
                        <Send className="w-4 h-4" /> Send RFQ with Chain Disclosure
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* DEADSTOCK - Marketplace */}
            {(role === 'marketplace' || (role === 'buyer' && buyerView === 'deadstock')) && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 flex-wrap"><div><h1 className="text-[28px] font-[650] tracking-tight">Deadstock Hub</h1><p className="text-slate-500 text-[13px] mt-1">4,247 fabrics • 2.8M meters • Save up to 73%</p></div><div className="flex gap-2"><button onClick={()=>addToast('info', 'Filters panel opened')} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Filters</button><button onClick={()=>addToast('success', 'New fabric listing form opened')} className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs flex items-center gap-1.5"><Recycle className="w-3.5 h-3.5" /> List Fabric</button></div></div>
                <div className="flex gap-2 overflow-x-auto pb-1">{['All', 'Cotton', 'Linen', 'Silk', 'Wool', 'Denim', 'Deadstock', 'GOTS', 'Under €10/m'].map(f => <button key={f} onClick={()=>addToast('info', `Filter: ${f}`)} className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap border transition ${f==='All'?'bg-white text-black border-white':'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'}`}>{f}</button>)}</div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {mockDeadstock.map(item => (
                    <div key={item.id} className="group relative bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden hover:border-white/15 transition">
                      <div className="aspect-[4/3] relative overflow-hidden bg-[#050507]"><img src={item.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" /><div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" /><div className="absolute top-2.5 left-2.5 flex gap-1.5">{item.certifications.map(c => <span key={c} className="px-1.5 py-0.5 bg-black/70 backdrop-blur-md border border-white/20 rounded text-[10px] font-medium">{c}</span>)}</div><button onClick={()=>addToast(item.saved ? 'info' : 'success', item.saved ? 'Removed from saved fabrics' : 'Saved to favorites')} className="absolute top-2.5 right-2.5 w-7 h-7 bg-black/70 backdrop-blur-md border border-white/20 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition"><Heart className={`w-3.5 h-3.5 ${item.saved?'fill-red-500 text-red-500':'text-white'}`} /></button><div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between"><div><div className="text-[11px] text-white/70">{item.seller}</div><div className="flex items-center gap-1 text-[11px] text-white/50"><MapPin className="w-3 h-3" />{item.location}</div></div><div className="text-right"><div className="text-[18px] font-[650] leading-none text-white">€{item.price}</div><div className="text-[10px] text-white/60">per meter</div></div></div></div>
                      <div className="p-3.5"><h3 className="font-[550] text-[14px] leading-snug mb-1">{item.fabric}</h3><div className="text-[12px] text-slate-500 mb-2.5">{item.composition} • {item.color}</div><div className="flex items-center justify-between"><div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /><span className="text-[12px] font-mono">{item.qty} {item.unit}</span></div><div className="flex gap-1"><button onClick={()=>addToast('info', `Viewing: ${item.fabric} - ${item.qty} ${item.unit} available`)} className="w-7 h-7 grid place-items-center bg-white/5 hover:bg-white/10 rounded-lg transition"><Eye className="w-3.5 h-3.5 text-slate-400" /></button><button onClick={()=>addToast('success', `Purchase request sent for ${item.fabric}`)} className="px-2.5 h-7 bg-white text-black hover:bg-white/90 rounded-lg text-[12px] font-medium transition">Buy</button></div></div></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Other views - simplified */}
            {/* FACTORY ANALYTICS */}
            {role === 'factory' && factoryView === 'analytics' && (
              <div className="space-y-6">
                <div><h1 className="text-[28px] font-[650] tracking-tight">Analytics</h1><p className="text-slate-500 text-[13px] mt-1">Production metrics, OEE trends, quality analysis</p></div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Avg OEE', value: '84.2%', sub: '+3.1% vs last month', icon: Gauge, color: 'text-emerald-400' },
                    { label: 'Defect Rate', value: '1.3%', sub: '-0.4% vs target', icon: AlertTriangle, color: 'text-amber-400' },
                    { label: 'On-Time', value: '96.7%', sub: '+1.2% this quarter', icon: Target, color: 'text-sky-400' },
                    { label: 'Energy/Unit', value: '2.1', sub: 'kWh per garment', icon: Zap, color: 'text-violet-400' },
                  ].map(k => (
                    <div key={k.label} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <div className="flex items-start justify-between mb-3"><k.icon className={`w-4 h-4 ${k.color}`} /><span className="text-[10px] text-slate-500 uppercase">{k.label}</span></div>
                      <div className={`text-[26px] font-[650] font-mono leading-none ${k.color}`}>{k.value}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{k.sub}</div>
                    </div>
                  ))}
                </div>
                <div className="grid xl:grid-cols-2 gap-4">
                  <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                    <h3 className="font-[550] text-[14px] mb-4">OEE Trend (Last 30 Days)</h3>
                    <div className="flex items-end gap-1 h-40">
                      {[78,82,80,85,83,87,84,88,86,89,85,91,87,88,90,86,89,92,88,85,90,87,89,91,86,88,90,87,89,92].map((v,i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <div className="w-full bg-emerald-500/20 rounded-t" style={{height: `${v}%`}}><div className="w-full h-full bg-emerald-500 rounded-t" style={{opacity: 0.4}} /></div>
                          {i%5===0 && <div className="text-[9px] text-slate-600">D{i+1}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                    <h3 className="font-[550] text-[14px] mb-4">Defects by Type</h3>
                    <div className="space-y-3">
                      {[{type:'Stitching',count:12,pct:32},{type:'Measurement',count:9,pct:24},{type:'Color',count:7,pct:18},{type:'Fabric',count:5,pct:13},{type:'Packaging',count:5,pct:13}].map(d => (
                        <div key={d.type} className="flex items-center gap-3">
                          <div className="w-24 text-[12px] text-slate-400">{d.type}</div>
                          <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden"><div className="h-full bg-red-500 rounded-full" style={{width: `${d.pct}%`}} /></div>
                          <div className="w-8 text-right text-[12px] font-mono">{d.count}</div>
                          <div className="w-8 text-right text-[11px] text-slate-500">{d.pct}%</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* FACTORY QC */}
            {role === 'factory' && factoryView === 'qc' && (
              <div className="space-y-6">
                <div><h1 className="text-[28px] font-[650] tracking-tight">Quality Control</h1><p className="text-slate-500 text-[13px] mt-1">AQL inspections, defect tracking, corrective actions</p></div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Pass Rate', value: '98.7%', sub: 'Last 500 units', icon: CheckCircle2, color: 'text-emerald-400' },
                    { label: 'AQL 2.5', value: 'Pass', sub: 'Batch BD-2401', icon: Shield, color: 'text-sky-400' },
                    { label: 'Defects', value: '7', sub: '3 critical', icon: AlertTriangle, color: 'text-amber-400' },
                    { label: 'Rework', value: '12', sub: '2.4% of batch', icon: Wrench, color: 'text-red-400' },
                  ].map(k => (
                    <div key={k.label} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <div className="flex items-start justify-between mb-3"><k.icon className={`w-4 h-4 ${k.color}`} /><span className="text-[10px] text-slate-500 uppercase">{k.label}</span></div>
                      <div className={`text-[26px] font-[650] font-mono leading-none ${k.color}`}>{k.value}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{k.sub}</div>
                    </div>
                  ))}
                </div>
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                  <h3 className="font-[550] text-[14px] mb-4">Recent Inspections</h3>
                  <div className="space-y-3">
                    {[
                      { batch: 'BD-2401-001', product: 'Organic Cotton Tee', qty: 500, inspected: 125, defects: 2, status: 'pass', date: '2026-08-22' },
                      { batch: 'BD-2401-002', product: 'Organic Cotton Tee', qty: 500, inspected: 125, defects: 4, status: 'pass', date: '2026-08-23' },
                      { batch: 'BD-2401-003', product: 'Denim Jacket', qty: 400, inspected: 100, defects: 1, status: 'pass', date: '2026-08-24' },
                      { batch: 'BD-2401-004', product: 'Hoodie - Heather', qty: 350, inspected: 88, defects: 8, status: 'conditional', date: '2026-08-25' },
                    ].map(ins => (
                      <div key={ins.batch} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${ins.status==='pass'?'bg-emerald-500/10':'bg-amber-500/10'}`}>
                            {ins.status==='pass'?<CheckCircle2 className="w-4 h-4 text-emerald-500" />:<AlertTriangle className="w-4 h-4 text-amber-500" />}
                          </div>
                          <div>
                            <div className="text-[13px] font-medium">{ins.batch}</div>
                            <div className="text-[11px] text-slate-500">{ins.product} • {ins.date}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-right">
                          <div><div className="text-[10px] text-slate-500">Inspected</div><div className="text-[12px] font-mono">{ins.inspected}</div></div>
                          <div><div className="text-[10px] text-slate-500">Defects</div><div className="text-[12px] font-mono text-red-400">{ins.defects}</div></div>
                          <div><div className="text-[10px] text-slate-500">Rate</div><div className="text-[12px] font-mono">{((ins.defects/ins.inspected*100) ?? 0).toFixed(1)}%</div></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* FACTORY INVENTORY */}
            {role === 'factory' && factoryView === 'inventory' && (
              <div className="space-y-6">
                <div><h1 className="text-[28px] font-[650] tracking-tight">Inventory</h1><p className="text-slate-500 text-[13px] mt-1">Raw materials, WIP, finished goods</p></div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Raw Materials', value: '12.5', sub: 'tons in stock', icon: Leaf, color: 'text-emerald-400' },
                    { label: 'WIP', value: '3,420', sub: 'garments in process', icon: Package, color: 'text-sky-400' },
                    { label: 'Finished', value: '8,900', sub: 'ready to ship', icon: Truck, color: 'text-amber-400' },
                    { label: 'Reorder', value: '3', sub: 'items below MOQ', icon: AlertTriangle, color: 'text-red-400' },
                  ].map(k => (
                    <div key={k.label} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <div className="flex items-start justify-between mb-3"><k.icon className={`w-4 h-4 ${k.color}`} /><span className="text-[10px] text-slate-500 uppercase">{k.label}</span></div>
                      <div className={`text-[26px] font-[650] font-mono leading-none ${k.color}`}>{k.value}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{k.sub}</div>
                    </div>
                  ))}
                </div>
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                  <h3 className="font-[550] text-[14px] mb-4">Material Stock Levels</h3>
                  <div className="space-y-3">
                    {[
                      { mat: 'Organic Cotton Jersey', qty: 5200, unit: 'kg', target: 8000, status: 'ok' },
                      { mat: 'Recycled Fleece', qty: 1800, unit: 'kg', target: 3000, status: 'ok' },
                      { mat: 'Linen Blend', qty: 450, unit: 'kg', target: 2000, status: 'low' },
                      { mat: 'Denim 12oz', qty: 3200, unit: 'm', target: 5000, status: 'ok' },
                      { mat: 'Recycled Thread', qty: 85, unit: 'kg', target: 500, status: 'reorder' },
                    ].map(m => (
                      <div key={m.mat} className="flex items-center gap-3">
                        <div className="w-32 text-[12px] text-slate-400">{m.mat}</div>
                        <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${m.status==='reorder'?'bg-red-500':m.status==='low'?'bg-amber-500':'bg-emerald-500'}`} style={{width: `${Math.min(100, (m.qty/m.target)*100)}%`}} />
                        </div>
                        <div className="w-20 text-right text-[12px] font-mono">{m.qty} {m.unit}</div>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] ${m.status==='reorder'?'bg-red-500/10 text-red-400':m.status==='low'?'bg-amber-500/10 text-amber-400':'bg-emerald-500/10 text-emerald-400'}`}>{m.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* FACTORY WORKERS */}
            {role === 'factory' && factoryView === 'workers' && (
              <div className="space-y-6">
                <div><h1 className="text-[28px] font-[650] tracking-tight">Workforce</h1><p className="text-slate-500 text-[13px] mt-1">87 workers • Shift B • 94% attendance</p></div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Present', value: '82', sub: 'on floor now', icon: Users, color: 'text-emerald-400' },
                    { label: 'Absent', value: '5', sub: '3 sick, 2 leave', icon: AlertTriangle, color: 'text-amber-400' },
                    { label: 'Skill Level', value: '4.2', sub: 'avg / 5.0', icon: Star, color: 'text-sky-400' },
                    { label: 'Productivity', value: '94%', sub: 'vs target', icon: TrendingUp, color: 'text-violet-400' },
                  ].map(k => (
                    <div key={k.label} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <div className="flex items-start justify-between mb-3"><k.icon className={`w-4 h-4 ${k.color}`} /><span className="text-[10px] text-slate-500 uppercase">{k.label}</span></div>
                      <div className={`text-[26px] font-[650] font-mono leading-none ${k.color}`}>{k.value}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{k.sub}</div>
                    </div>
                  ))}
                </div>
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                  <h3 className="font-[550] text-[14px] mb-4">Shift Schedule</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { shift: 'Shift A', time: '06:00 - 14:00', workers: 42, present: 40, status: 'active' },
                      { shift: 'Shift B', time: '14:00 - 22:00', workers: 45, present: 42, status: 'active' },
                      { shift: 'Night', time: '22:00 - 06:00', workers: 0, present: 0, status: 'off' },
                    ].map(s => (
                      <div key={s.shift} className={`p-4 rounded-xl border ${s.status==='active'?'bg-white/[0.02] border-white/5':'bg-white/[0.01] border-white/[0.03]'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[13px] font-medium">{s.shift}</span>
                          <span className={`w-2 h-2 rounded-full ${s.status==='active'?'bg-emerald-500 animate-pulse':'bg-slate-600'}`} />
                        </div>
                        <div className="text-[11px] text-slate-500 mb-2">{s.time}</div>
                        <div className="text-[22px] font-mono font-[600] leading-none">{s.present}<span className="text-[11px] text-slate-500">/{s.workers}</span></div>
                        <div className="text-[10px] text-slate-500 mt-1">{((s.present/s.workers*100||0) ?? 0).toFixed(0)}% attendance</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {/* BUYER ORDERS - Purchase Order Management */}
            {role === 'buyer' && buyerView === 'orders' && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="text-[28px] font-[650] tracking-tight">Purchase Orders</h1>
                    <p className="text-slate-500 text-[13px] mt-1">{mockPurchaseOrders.length} active POs • Full supply chain visibility • Multi-tier tracking</p>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <select value={poFilter} onChange={e=>setPoFilter(e.target.value)} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs text-slate-400 outline-none">
                      <option value="all">All Status</option>
                      <option value="in_production">In Production</option>
                      <option value="qc">QC</option>
                      <option value="acknowledged">Acknowledged</option>
                      <option value="draft">Draft</option>
                    </select>
                    <select value={`${poSort.field}-${poSort.dir}`} onChange={e=>{const [f,d]=e.target.value.split('-'); setPoSort({field:f as any, dir:d as any});}} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs text-slate-400 outline-none">
                      <option value="date-desc">Newest First</option>
                      <option value="date-asc">Oldest First</option>
                      <option value="value-desc">Highest Value</option>
                      <option value="value-asc">Lowest Value</option>
                    </select>
                    <button onClick={()=>setShowNotifications(true)} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5 hover:bg-white/10 transition">
                      <Bell className="w-3.5 h-3.5" />
                      Alerts ({mockPurchaseOrders.reduce((sum, po) => sum + po.notifications.filter(n => !n.read).length, 0)})
                    </button>
                    <button onClick={() => setBuyerView('sourcing')} className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-xs font-medium flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5" /> New RFQ
                    </button>
                  </div>
                </div>

                {/* PO Cards */}
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {(() => {
                    let filtered = poFilter === 'all' ? mockPurchaseOrders : mockPurchaseOrders.filter(po => po.status === poFilter);
                    filtered = [...filtered].sort((a, b) => {
                      if (poSort.field === 'value') return poSort.dir === 'desc' ? b.totalValue - a.totalValue : a.totalValue - b.totalValue;
                      if (poSort.field === 'date') return poSort.dir === 'desc' ? new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime() : new Date(a.orderDate).getTime() - new Date(b.orderDate).getTime();
                      return 0;
                    });
                    return filtered.map(po => (
                    <div key={po.id} className="group bg-[#0B0B0F] border border-white/5 rounded-2xl p-5 hover:border-white/15 transition cursor-pointer" onClick={()=>setSelectedPO(po)}>
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[13px] text-amber-400">{po.poNumber}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${po.status==='in_production'?'bg-sky-500/10 text-sky-400 border-sky-500/20':po.status==='qc'?'bg-violet-500/10 text-violet-400 border-violet-500/20':po.status==='acknowledged'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':'bg-white/5 text-slate-400 border-white/10'}`}>{po.status.replace('_', ' ')}</span>
                          </div>
                          <div className="text-[12px] text-slate-500 mt-0.5">{po.buyer} • {po.product}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[15px] font-mono font-[600]">${((po.totalValue/1000) ?? 0).toFixed(0)}k</div>
                          <div className="text-[10px] text-slate-600">{(po.qty ?? 0).toLocaleString()} pcs</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 grid place-items-center">
                          <Factory className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                        <div>
                          <div className="text-[12px]">{po.supplierName}</div>
                          <div className="text-[10px] text-slate-500">{mockFactories.find(f=>f.id===po.supplierId)?.country || '—'} • {po.incoterm}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mb-3">
                        <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
                          <div className="text-[10px] text-slate-500">DPP Status</div>
                          <div className={`text-[12px] font-medium ${po.dppStatus==='published'||po.dppStatus==='verified'?'text-emerald-400':po.dppStatus==='draft'?'text-amber-400':'text-red-400'}`}>{po.dppStatus}</div>
                        </div>
                        <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
                          <div className="text-[10px] text-slate-500">Compliance</div>
                          <div className={`text-[12px] font-medium ${po.complianceStatus==='approved'?'text-emerald-400':po.complianceStatus==='pending'?'text-amber-400':'text-red-400'}`}>{po.complianceStatus}</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-white/5">
                        <div className="flex items-center gap-1.5">
                          {po.subOrders?.map((so, i) => (
                            <div key={so.id} className={`w-5 h-5 rounded-full grid place-items-center text-[9px] font-mono border ${so.complianceScore>=85?'bg-emerald-500/10 border-emerald-500/20 text-emerald-400':so.complianceScore>=70?'bg-amber-500/10 border-amber-500/20 text-amber-400':'bg-red-500/10 border-red-500/20 text-red-400'}`} title={`Tier ${so.tier}: ${so.supplierName}`}>
                              T{so.tier}
                            </div>
                          ))}
                          <span className="text-[10px] text-slate-600">{po.subOrders?.length || 0} tiers</span>
                        </div>
                        {po.notifications.filter(n=>!n.read).length > 0 && (
                          <div className="flex items-center gap-1 text-[11px] text-amber-400">
                            <AlertTriangle className="w-3 h-3" />
                            {po.notifications.filter(n=>!n.read).length} alert{po.notifications.filter(n=>!n.read).length>1?'s':''}
                          </div>
                        )}
                      </div>
                    </div>
                  ));
                  })()}
                  {(() => {
                    const filtered = poFilter === 'all' ? mockPurchaseOrders : mockPurchaseOrders.filter(po => po.status === poFilter);
                    if (filtered.length === 0) return (
                      <div className="text-center py-12">
                        <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-white/5 border border-white/10 grid place-items-center"><ClipboardList className="w-5 h-5 text-slate-600" /></div>
                        <div className="text-sm text-slate-500">No orders match the selected filter</div>
                        <button onClick={()=>setPoFilter('all')} className="mt-2 text-xs text-amber-400 hover:text-amber-300 transition">Clear filter</button>
                      </div>
                    );
                    return null;
                  })()}
                </div>

                {/* RFQ Section */}
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                    <h2 className="font-[550] text-[14px]">RFQs & Quotes</h2>
                    <div className="flex items-center gap-1 bg-white/5 rounded-lg p-0.5">
                      {(['active','quoted','awarded','all'] as const).map(tab => (
                        <button key={tab} onClick={()=>setRfqTab(tab)} className={`px-2.5 py-1 rounded-md text-[11px] capitalize transition ${rfqTab===tab?'bg-white text-black font-medium':'text-slate-400 hover:text-white'}`}>{tab}</button>
                      ))}
                    </div>
                  </div>
                  <div className="divide-y divide-white/[0.03]">
                    {mockRFQs.filter(rfq => {
                      if (rfqTab === 'all') return true;
                      if (rfqTab === 'active') return ['draft','sent','quoting'].includes(rfq.status);
                      if (rfqTab === 'quoted') return rfq.status === 'quoted';
                      if (rfqTab === 'awarded') return rfq.status === 'awarded';
                      return true;
                    }).map(rfq => {
                      const quotes = mockQuotes.filter(q => q.rfqId === rfq.id);
                      const bestQuote = quotes.length > 0 ? quotes.reduce((best, q) => q.unitPrice < best.unitPrice ? q : best, quotes[0]) : null;
                      return (
                        <div key={rfq.id} className="px-4 py-3.5 hover:bg-white/[0.02] cursor-pointer transition" onClick={()=>{setSelectedRFQ(rfq); setCompareRfqId(rfq.id); setShowQuoteCompare(true);}}>
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                              <ClipboardList className="w-4 h-4 text-slate-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[12px] text-amber-400">{rfq.id}</span>
                                <span className="font-medium text-[13px]">{rfq.title}</span>
                                <span className={`px-1.5 py-0.5 rounded text-[10px] border ${rfq.status==='awarded'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':rfq.status==='quoted'?'bg-sky-500/10 text-sky-400 border-sky-500/20':'bg-white/5 text-slate-400 border-white/10'}`}>{rfq.status}</span>
                              </div>
                              <div className="flex items-center gap-3 mt-1">
                                <span className="text-[11px] text-slate-500">{rfq.product} • {(rfq.qty ?? 0).toLocaleString()} pcs</span>
                                <span className="text-[11px] text-slate-600">•</span>
                                <span className="text-[11px] text-slate-500">Target: ${rfq.targetPrice}/pc</span>
                                <span className="text-[11px] text-slate-600">•</span>
                                <span className="text-[11px] text-slate-500">HS {rfq.hsCode}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              {bestQuote ? (
                                <>
                                  <div className="text-[13px] font-mono text-emerald-400">${(bestQuote.unitPrice ?? 0).toFixed(2)}</div>
                                  <div className="text-[10px] text-slate-500">Best quote • {quotes.length} received</div>
                                </>
                              ) : (
                                <>
                                  <div className="text-[13px] text-slate-500">No quotes</div>
                                  <div className="text-[10px] text-slate-600">Deadline {rfq.deadline?.slice(5)}</div>
                                </>
                              )}
                            </div>
                            <ChevronDown className="w-4 h-4 text-slate-600 -rotate-90" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* BUYER SUPPLIERS */}
            {role === 'buyer' && buyerView === 'suppliers' && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="text-[28px] font-[650] tracking-tight">Supplier Network</h1>
                    <p className="text-slate-500 text-[13px] mt-1">OpenSupplyHub • {mockFactories.length} factories • HS 50-64</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>addToast('success', 'Importing factories from OpenSupplyHub...')} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5 hover:bg-white/10 transition">
                      <Database className="w-3.5 h-3.5" /> Import from OS Hub
                    </button>
                  </div>
                </div>

                {/* Search & Filters */}
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                  <div className="grid md:grid-cols-12 gap-3">
                    <div className="md:col-span-5">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input
                          value={factorySearch}
                          onChange={e=>setFactorySearch(e.target.value)}
                          placeholder="Search factory name, city, or product..."
                          className="w-full h-10 pl-9 pr-3 bg-black/50 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50"
                        />
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <select value={countryFilter} onChange={e=>setCountryFilter(e.target.value)} className="w-full h-10 px-3 bg-black/50 border border-white/10 rounded-xl text-[14px] outline-none">
                        <option value="">All Countries</option>
                        <option value="BD">Bangladesh</option>
                        <option value="VN">Vietnam</option>
                        <option value="PK">Pakistan</option>
                        <option value="IN">India</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <select value={hsFilter} onChange={e=>setHsFilter(e.target.value)} className="w-full h-10 px-3 bg-black/50 border border-white/10 rounded-xl text-[14px] outline-none">
                        <option value="">All HS Codes</option>
                        <option value="50">50 - Silk</option>
                        <option value="51">51 - Wool</option>
                        <option value="52">52 - Cotton</option>
                        <option value="54">54 - Man-made filaments</option>
                        <option value="55">55 - Man-made staple</option>
                        <option value="60">60 - Knitted fabrics</option>
                        <option value="61">61 - Knit apparel</option>
                        <option value="62">62 - Woven apparel</option>
                        <option value="63">63 - Other textiles</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <select value={tierFilter || ''} onChange={e=>setTierFilter(e.target.value ? Number(e.target.value) : null)} className="w-full h-10 px-3 bg-black/50 border border-white/10 rounded-xl text-[14px] outline-none">
                        <option value="">All Tiers</option>
                        <option value="1">Tier 1 - Mfg</option>
                        <option value="2">Tier 2 - Fabric</option>
                        <option value="3">Tier 3 - Yarn</option>
                        <option value="4">Tier 4 - Raw</option>
                      </select>
                    </div>
                    <div className="md:col-span-1">
                      <button onClick={()=>addToast('info', 'Advanced filters opened')} className="w-full h-10 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl flex items-center justify-center">
                        <Filter className="w-4 h-4 text-slate-400" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Factory Grid */}
                {(() => {
                  const filteredFactories = mockFactories.filter(f => {
                    if (factorySearch && !f.name.toLowerCase().includes(factorySearch.toLowerCase()) && !f.city.toLowerCase().includes(factorySearch.toLowerCase())) return false;
                    if (countryFilter && f.countryCode !== countryFilter) return false;
                    if (hsFilter && !f.hsCodes.some(h => h.startsWith(hsFilter))) return false;
                    if (tierFilter && f.tier !== tierFilter) return false;
                    return true;
                  });
                  const totalFactoryPages = Math.max(1, Math.ceil(filteredFactories.length / FACTORIES_PER_PAGE));
                  const safeFactoryPage = Math.min(factoryPage, totalFactoryPages);
                  const paginatedFactories = filteredFactories.slice((safeFactoryPage - 1) * FACTORIES_PER_PAGE, safeFactoryPage * FACTORIES_PER_PAGE);
                  return (
                    <>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {paginatedFactories.map(factory => (
                    <div key={factory.id} className="group relative bg-[#0B0B0F] border border-white/5 rounded-2xl p-5 hover:border-white/15 transition cursor-pointer" onClick={()=>setSelectedFactoryProfile(factory.id)}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${factory.tier===1?'bg-amber-500/10 border-amber-500/20':factory.tier===2?'bg-sky-500/10 border-sky-500/20':factory.tier===3?'bg-violet-500/10 border-violet-500/20':'bg-emerald-500/10 border-emerald-500/20'}`}>
                            <Factory className={`w-5 h-5 ${factory.tier===1?'text-amber-500':factory.tier===2?'text-sky-500':factory.tier===3?'text-violet-500':'text-emerald-500'}`} />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-mono px-1.5 py-0.5 bg-white/5 border border-white/10 rounded">T{factory.tier}</span>
                              <span className={`w-2 h-2 rounded-full ${factory.status==='green'?'bg-emerald-500':factory.status==='yellow'?'bg-amber-500':'bg-red-500'}`} />
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{factory.type}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-[18px] font-mono font-[600] leading-none ${factory.complianceScore>=85?'text-emerald-400':factory.complianceScore>=70?'text-amber-400':'text-red-400'}`}>{factory.complianceScore}</div>
                          <div className="text-[10px] text-slate-600">score</div>
                        </div>
                      </div>

                      <h3 className="font-[550] text-[15px] leading-snug mb-1 group-hover:text-amber-400 transition">{factory.name}</h3>
                      <div className="flex items-center gap-1.5 text-[12px] text-slate-500 mb-3">
                        <MapPin className="w-3 h-3" />
                        {factory.city}, {factory.country}
                      </div>

                      <div className="flex flex-wrap gap-1 mb-3">
                        {factory.hsCodes.slice(0,4).map(hs => (
                          <span key={hs} className="px-1.5 py-0.5 bg-white/5 border border-white/5 rounded text-[10px] font-mono text-slate-400">{hs}</span>
                        ))}
                        {factory.hsCodes.length > 4 && <span className="px-1.5 py-0.5 text-[10px] text-slate-600">+{factory.hsCodes.length-4}</span>}
                      </div>

                      {/* Trade Agreement Badge */}
                      {(() => {
                        const cost = calculateLandingCost({
                          countryCode: factory.countryCode,
                          hsCode: factory.hsCodes[0] || '6109',
                          unitPrice: 12.5, quantity: 5000, targetMarket: 'EU',
                        });
                        return (
                          <div className="flex items-center gap-1.5 mb-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${cost.importDuty === 0 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                              {cost.tradeAgreement.code}
                            </span>
                            <span className="text-[10px] text-slate-500">{cost.tradeAgreement.name}</span>
                            {cost.importDuty === 0 && <span className="text-[10px] text-emerald-400">Duty-free</span>}
                          </div>
                        );
                      })()}

                      <div className="grid grid-cols-3 gap-2 py-3 border-y border-white/5 mb-3">
                        <div>
                          <div className="text-[10px] text-slate-500">Workers</div>
                          <div className="text-[13px] font-mono">{(factory.workers ?? 0).toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">EU Duty</div>
                          <div className={`text-[13px] font-mono ${factory.importDutyEU===0?'text-emerald-400':'text-amber-400'}`}>{factory.importDutyEU}%</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Landed Cost</div>
                          {(() => {
                            const cost = calculateLandingCost({
                              countryCode: factory.countryCode,
                              hsCode: factory.hsCodes[0] || '6109',
                              unitPrice: 12.5,
                              quantity: 5000,
                              targetMarket: 'EU',
                            });
                            return <div className="text-[12px] font-mono text-sky-400">{formatCurrency(cost.perUnit)}/u</div>;
                          })()}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex -space-x-1">
                          {factory.certifications.slice(0,3).map(cert => (
                            <div key={cert} className="w-6 h-6 rounded-full bg-[#050507] border border-white/10 grid place-items-center" title={cert}>
                              <Shield className="w-3 h-3 text-emerald-400" />
                            </div>
                          ))}
                          {factory.certifications.length > 3 && (
                            <div className="w-6 h-6 rounded-full bg-[#050507] border border-white/10 grid place-items-center text-[9px] text-slate-500">+{factory.certifications.length-3}</div>
                          )}
                        </div>
                        <button onClick={(e)=>{e.stopPropagation(); setSupplyChainView(factory);}} className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1">
                          View chain <GitBranch className="w-3 h-3" />
                        </button>
                      </div>

                      {factory.issues && factory.issues.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-amber-500/10">
                          <div className="flex items-start gap-1.5">
                            <AlertTriangle className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
                            <span className="text-[11px] text-amber-400/80 leading-snug">{factory.issues[0]}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {/* Pagination */}
                {filteredFactories.length > FACTORIES_PER_PAGE && (
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <button onClick={() => setFactoryPage(Math.max(1, safeFactoryPage - 1))} disabled={safeFactoryPage <= 1} className="w-8 h-8 grid place-items-center rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalFactoryPages }, (_, i) => i + 1).map(p => (
                        <button key={p} onClick={() => setFactoryPage(p)} className={`w-8 h-8 grid place-items-center rounded-lg text-[12px] font-mono transition ${p === safeFactoryPage ? 'bg-amber-500 text-black' : 'bg-white/5 border border-white/10 hover:bg-white/10'}`}>
                          {p}
                        </button>
                      ))}
                    </div>
                    <button onClick={() => setFactoryPage(Math.min(totalFactoryPages, safeFactoryPage + 1))} disabled={safeFactoryPage >= totalFactoryPages} className="w-8 h-8 grid place-items-center rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <span className="text-[11px] text-slate-500 ml-2">{filteredFactories.length} factories</span>
                  </div>
                )}
                    </>
                  );
                })()}
              </div>
            )}
            {/* BUYER SUPPLY CHAIN - ENHANCED */}
            {role === 'buyer' && buyerView === 'supply-chain' && (
              <div className="space-y-5 h-[calc(100vh-120px)] flex flex-col">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="text-[28px] font-[650] tracking-tight">Supply Chain Visibility</h1>
                    <p className="text-slate-500 text-[13px] mt-1">Multi-tier supply chain map • Tier 1→4 • Click any node for details • Secure buyer-only</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>setShowChainHelp(!showChainHelp)}
                      className={`px-3 py-1.5 border rounded-lg text-xs flex items-center gap-1.5 transition ${showChainHelp?'bg-amber-500/20 border-amber-500/30 text-amber-400':'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20'}`}>
                      <Play className="w-3.5 h-3.5" /> How It Works
                    </button>
                    <button onClick={()=>window.print()} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5 hover:bg-white/10 transition">
                      <ArrowRight className="w-3.5 h-3.5" /> Export
                    </button>
                  </div>
                </div>

                {showChainHelp && (
                  <div className="p-4 rounded-xl bg-amber-500/[0.03] border border-amber-500/20 shrink-0">
                    <div className="flex items-center gap-2 mb-2">
                      <Info className="w-4 h-4 text-amber-400" />
                      <span className="text-[12px] font-medium text-amber-400">How Supply Chain Visibility Works</span>
                    </div>
                    <div className="grid md:grid-cols-3 gap-3 text-[11px] text-slate-400 leading-relaxed">
                      <div><span className="text-white font-medium">1. Full Tier 1-4 Disclosure</span><br/>Every factory in your supply chain is mapped from final assembly (Tier 1) through raw material (Tier 4). Click any node to see compliance scores, certifications, and risk alerts.</div>
                      <div><span className="text-white font-medium">2. EPR Risk Assessment</span><br/>Color-coded by compliance score: Green (85-100), Yellow (70-84), Red (&lt;70). Issues are flagged for immediate action.</div>
                      <div><span className="text-white font-medium">3. Navigate the Chain</span><br/>Click any factory card to see its full profile. Use "Go to Parent" to trace upstream. Filter by tier or status to focus on specific areas.</div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 shrink-0">
                  {[
                    { label: 'Tier 1 Mfg', count: mockFactories.filter(f=>f.tier===1).length, color: 'text-amber-400', bg: 'bg-amber-500/10', icon: Factory },
                    { label: 'Tier 2 Fabric', count: mockFactories.filter(f=>f.tier===2).length, color: 'text-sky-400', bg: 'bg-sky-500/10', icon: Layers },
                    { label: 'Tier 3 Yarn', count: mockFactories.filter(f=>f.tier===3).length, color: 'text-violet-400', bg: 'bg-violet-500/10', icon: Scissors },
                    { label: 'Tier 4 Raw', count: mockFactories.filter(f=>f.tier===4).length, color: 'text-emerald-400', bg: 'bg-emerald-500/10', icon: Leaf },
                    { label: 'Avg Compliance', count: Math.round(mockFactories.reduce((s,f)=>s+f.complianceScore,0)/mockFactories.length), color: 'text-white', bg: 'bg-white/10', icon: Shield },
                  ].map(k => (
                    <div key={k.label} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className={`w-8 h-8 rounded-lg ${k.bg} flex items-center justify-center`}><k.icon className={`w-4 h-4 ${k.color}`} /></div>
                        <span className="text-[10px] text-slate-500 uppercase tracking-wide">{k.label}</span>
                      </div>
                      <div className="text-[26px] font-[650] font-mono leading-none">{k.count}{k.label.includes('Compliance')?'%':''}</div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 shrink-0 overflow-x-auto pb-1">
                  <button onClick={()=>{setChainFilterTier(null); setChainFilterStatus(null);}} className={`px-3 py-1.5 rounded-lg text-[11px] border transition whitespace-nowrap ${!chainFilterTier && !chainFilterStatus ? 'bg-white text-black border-white' : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}>All</button>
                  {[1,2,3,4].map(t => (
                    <button key={t} onClick={()=>setChainFilterTier(chainFilterTier===t?null:t)} className={`px-3 py-1.5 rounded-lg text-[11px] border transition whitespace-nowrap ${chainFilterTier===t?'bg-amber-500 text-black border-amber-500':'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}>Tier {t}</button>
                  ))}
                  {['green','yellow','red'].map(s => (
                    <button key={s} onClick={()=>setChainFilterStatus(chainFilterStatus===s?null:s)} className={`px-3 py-1.5 rounded-lg text-[11px] border transition whitespace-nowrap capitalize ${chainFilterStatus===s?(s==='green'?'bg-emerald-500 text-black border-emerald-500':s==='yellow'?'bg-amber-500 text-black border-amber-500':'bg-red-500 text-black border-red-500'):'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}>{s}</button>
                  ))}
                </div>

                <div className="flex-1 bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden flex flex-col min-h-[400px]">
                  <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between shrink-0">
                    <h3 className="font-[550] text-[14px] flex items-center gap-2"><GitBranch className="w-4 h-4 text-amber-500" /> Interactive Chain Map <span className="text-[11px] text-slate-500 font-normal">Click any node for details</span></h3>
                    <div className="flex items-center gap-3 px-3 h-7 bg-white/5 border border-white/5 rounded-lg text-[11px]">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />85-100</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />70-84</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />&lt;70</span>
                    </div>
                  </div>
                  <div className="flex-1 flex overflow-hidden">
                    <div className="flex-1 relative overflow-auto bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.02)_1px,_transparent_1px)] bg-[length:24px_24px]">
                      <div className="min-w-[1200px] min-h-[500px] p-8">
                        <div className="absolute left-0 top-0 bottom-0 w-16 pointer-events-none">
                          {[1,2,3,4].map(tier => (
                            <div key={tier} className="absolute w-full" style={{top: `${60 + (tier-1)*120}px`}}>
                              <div className="text-[10px] font-mono text-slate-600 uppercase tracking-wider px-2">Tier {tier}</div>
                            </div>
                          ))}
                        </div>
                        {(() => {
                          const tier1Factories = mockFactories.filter(f => f.tier === 1);
                          const allNodes: any[] = [];
                          const allConnections: {from: any, to: any}[] = [];
                          tier1Factories.forEach((t1, t1Idx) => {
                            const t1X = 180;
                            const t1Y = 60 + t1Idx * 140;
                            allNodes.push({...t1, x: t1X, y: t1Y});
                            const t2Children = mockFactories.filter(f => f.parentId === t1.id);
                            t2Children.forEach((t2, t2Idx) => {
                              const t2X = t1X + 280;
                              const t2Y = t1Y + (t2Idx - (t2Children.length-1)/2) * 90;
                              allNodes.push({...t2, x: t2X, y: t2Y});
                              allConnections.push({from: {x: t1X+120, y: t1Y+30}, to: {x: t2X, y: t2Y+30}});
                              const t3Children = mockFactories.filter(f => f.parentId === t2.id);
                              t3Children.forEach((t3, t3Idx) => {
                                const t3X = t2X + 280;
                                const t3Y = t2Y + (t3Idx - (t3Children.length-1)/2) * 70;
                                allNodes.push({...t3, x: t3X, y: t3Y});
                                allConnections.push({from: {x: t2X+120, y: t2Y+30}, to: {x: t3X, y: t3Y+30}});
                                const t4Children = mockFactories.filter(f => f.parentId === t3.id);
                                t4Children.forEach((t4, t4Idx) => {
                                  const t4X = t3X + 280;
                                  const t4Y = t3Y + (t4Idx - (t4Children.length-1)/2) * 50;
                                  allNodes.push({...t4, x: t4X, y: t4Y});
                                  allConnections.push({from: {x: t3X+120, y: t3Y+30}, to: {x: t4X, y: t4Y+30}});
                                });
                              });
                            });
                          });
                          const filteredNodes = allNodes.filter(n => {
                            if (chainFilterTier && n.tier !== chainFilterTier) return false;
                            if (chainFilterStatus && n.status !== chainFilterStatus) return false;
                            return true;
                          });
                          return (
                            <>
                              <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{minWidth:1200, minHeight:500}}>
                                {allConnections.map((conn, i) => (
                                  <path key={i} d={`M ${conn.from.x} ${conn.from.y} C ${conn.from.x+50} ${conn.from.y}, ${conn.to.x-50} ${conn.to.y}, ${conn.to.x} ${conn.to.y}`} stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" fill="none" />
                                ))}
                              </svg>
                              {filteredNodes.map(node => (
                                <div key={node.id} className="absolute" style={{left: node.x, top: node.y}}>
                                  <div className={`w-[220px] p-3 rounded-xl border backdrop-blur-xl cursor-pointer transition-all hover:scale-[1.03] ${chainSelectedNode?.id===node.id?'ring-2 ring-amber-500/50':''} ${node.status==='green'?'bg-emerald-500/5 border-emerald-500/25 hover:border-emerald-500/50':node.status==='yellow'?'bg-amber-500/5 border-amber-500/25 hover:border-amber-500/50':'bg-red-500/5 border-red-500/25 hover:border-red-500/50'}`} onClick={()=>{setSelectedFactoryProfile(node.id); setSupplyChainView(null);}}>
                                    <div className="flex items-start justify-between mb-1.5">
                                      <div className="flex items-center gap-2">
                                        <div className={`w-6 h-6 rounded-lg grid place-items-center ${node.tier===1?'bg-amber-500/20':node.tier===2?'bg-sky-500/20':node.tier===3?'bg-violet-500/20':'bg-emerald-500/20'}`}>
                                          <span className="text-[9px] font-mono font-bold">T{node.tier}</span>
                                        </div>
                                        <div>
                                          <div className="text-[11px] font-medium leading-tight">{node.name}</div>
                                          <div className="text-[9px] text-slate-500">{node.city}, {node.countryCode}</div>
                                        </div>
                                      </div>
                                      <div className={`text-[14px] font-mono font-bold leading-none ${node.complianceScore>=85?'text-emerald-400':node.complianceScore>=70?'text-amber-400':'text-red-400'}`}>{node.complianceScore}</div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      {node.certifications.slice(0,3).map((c: string) => <div key={c} className="w-4 h-4 rounded-full bg-black/50 border border-white/10 grid place-items-center" title={c}><Shield className="w-2 h-2 text-emerald-400" /></div>)}
                                      {node.certifications.length === 0 && <span className="text-[9px] text-red-400 italic">No certs</span>}
                                      <span className="text-[9px] text-slate-600 ml-auto">{node.workers}w</span>
                                    </div>
                                    {node.issues && (
                                      <div className="mt-1 pt-1 border-t border-white/5">
                                        <div className="flex items-start gap-1">
                                          <AlertTriangle className="w-2.5 h-2.5 text-amber-500 mt-0.5 shrink-0" />
                                          <span className="text-[9px] text-amber-400/80 leading-snug">{node.issues[0]}</span>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                    <AnimatePresence>
                      {chainSelectedNode && (
                        <motion.div key={chainSelectedNode.id} initial={{x: 320, opacity: 0}} animate={{x: 0, opacity: 1}} exit={{x: 320, opacity: 0}} transition={{type: 'spring', damping: 25, stiffness: 200}} className="w-[320px] border-l border-white/5 bg-[#0a0a0e] overflow-y-auto shrink-0">
                          <div className="p-4 space-y-4">
                            {/* Header with badge */}
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-10 h-10 rounded-xl grid place-items-center ${chainSelectedNode.status==='green'?'bg-emerald-500/15 border border-emerald-500/30':chainSelectedNode.status==='yellow'?'bg-amber-500/15 border border-amber-500/30':'bg-red-500/15 border border-red-500/30'}`}>
                                  <span className="text-[11px] font-mono font-bold">{chainSelectedNode.countryCode}</span>
                                </div>
                                <div>
                                  <div className="text-[14px] font-semibold leading-tight">{chainSelectedNode.name}</div>
                                  <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                                    <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-mono">{chainSelectedNode.id}</span>
                                    <span>Tier {chainSelectedNode.tier}</span>
                                    <span>•</span>
                                    <span>{chainSelectedNode.type}</span>
                                  </div>
                                </div>
                              </div>
                              <button onClick={()=>setChainSelectedNode(null)} className="w-7 h-7 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
                            </div>

                            {/* Compliance Score — Large Bloomberg-style */}
                            <div className={`p-4 rounded-xl border ${chainSelectedNode.status==='green'?'bg-emerald-500/[0.03] border-emerald-500/20':chainSelectedNode.status==='yellow'?'bg-amber-500/[0.03] border-amber-500/20':'bg-red-500/[0.03] border-red-500/20'}`}>
                              <div className="flex items-end justify-between mb-3">
                                <div>
                                  <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Compliance Score</div>
                                  <div className={`text-[32px] font-mono font-bold leading-none ${chainSelectedNode.complianceScore>=85?'text-emerald-400':chainSelectedNode.complianceScore>=70?'text-amber-400':'text-red-400'}`}>{chainSelectedNode.complianceScore}</div>
                                </div>
                                <div className="text-right">
                                  <div className={`text-[11px] font-medium px-2 py-1 rounded-lg ${chainSelectedNode.status==='green'?'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20':chainSelectedNode.status==='yellow'?'bg-amber-500/10 text-amber-400 border border-amber-500/20':'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                                    {chainSelectedNode.status==='green'?'COMPLIANT':chainSelectedNode.status==='yellow'?'REVIEW NEEDED':'HIGH RISK'}
                                  </div>
                                </div>
                              </div>
                              <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden mb-3">
                                <div className={`h-full rounded-full ${chainSelectedNode.complianceScore>=85?'bg-emerald-500':chainSelectedNode.complianceScore>=70?'bg-amber-500':'bg-red-500'}`} style={{width: `${chainSelectedNode.complianceScore}%`}} />
                              </div>
                              {/* Sub-scores breakdown */}
                              <div className="grid grid-cols-2 gap-2">
                                {[
                                  { label: 'Labor', score: Math.min(100, chainSelectedNode.complianceScore + (Math.random()*6-3)|0) },
                                  { label: 'Environment', score: Math.min(100, chainSelectedNode.complianceScore + (Math.random()*8-4)|0) },
                                  { label: 'Health & Safety', score: Math.min(100, chainSelectedNode.complianceScore + (Math.random()*4-2)|0) },
                                  { label: 'Business Ethics', score: Math.min(100, chainSelectedNode.complianceScore + (Math.random()*10-5)|0) },
                                ].map(s => (
                                  <div key={s.label} className="flex items-center justify-between p-1.5 rounded-lg bg-white/[0.02]">
                                    <span className="text-[10px] text-slate-500">{s.label}</span>
                                    <span className={`text-[11px] font-mono font-medium ${s.score>=85?'text-emerald-400':s.score>=70?'text-amber-400':'text-red-400'}`}>{s.score}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Key Metrics Grid */}
                            <div className="grid grid-cols-2 gap-2">
                              <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Workers</div>
                                <div className="text-[16px] font-mono font-semibold">{(chainSelectedNode.workers ?? 0).toLocaleString()}</div>
                              </div>
                              <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Location</div>
                                <div className="text-[12px] font-medium">{chainSelectedNode.city}, {chainSelectedNode.country}</div>
                              </div>
                              <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Last Audit</div>
                                <div className="text-[12px] font-medium">{chainSelectedNode.lastAudit}</div>
                              </div>
                              <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Coordinates</div>
                                <div className="text-[11px] font-mono">{(chainSelectedNode.lat ?? 0).toFixed(2)}, {(chainSelectedNode.lng ?? 0).toFixed(2)}</div>
                              </div>
                            </div>

                            {/* Address */}
                            <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Address</div>
                              <div className="text-[12px]">{chainSelectedNode.address}</div>
                            </div>

                            {/* Certifications */}
                            <div>
                              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Certifications ({chainSelectedNode.certifications.length})</div>
                              <div className="flex flex-wrap gap-1.5">
                                {chainSelectedNode.certifications.map((c: string) => <span key={c} className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-medium">{c}</span>)}
                                {chainSelectedNode.certifications.length === 0 && <span className="text-[11px] text-red-400">No certifications — EPR compliance at risk</span>}
                              </div>
                            </div>

                            {/* HS Codes */}
                            <div>
                              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">HS Codes</div>
                              <div className="flex flex-wrap gap-1.5">
                                {chainSelectedNode.hsCodes.map((hs: string) => <span key={hs} className="px-2 py-1 bg-white/5 border border-white/10 rounded text-[10px] font-mono">{hs}</span>)}
                              </div>
                            </div>

                            {/* Products & Capabilities */}
                            <div className="grid grid-cols-2 gap-2">
                              <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Products</div>
                                <div className="flex flex-wrap gap-1">
                                  {chainSelectedNode.products.map((p: string) => <span key={p} className="text-[10px] text-slate-300">{p}{chainSelectedNode.products.indexOf(p) < chainSelectedNode.products.length-1 ? ',' : ''}</span>)}
                                </div>
                              </div>
                              <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Capabilities</div>
                                <div className="flex flex-wrap gap-1">
                                  {chainSelectedNode.capabilities.map((c: string) => <span key={c} className="text-[10px] text-slate-300">{c}{chainSelectedNode.capabilities.indexOf(c) < chainSelectedNode.capabilities.length-1 ? ',' : ''}</span>)}
                                </div>
                              </div>
                            </div>

                            {/* Import Duties */}
                            <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Import Duties</div>
                              <div className="grid grid-cols-2 gap-2">
                                <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                                  <span className="text-[10px] text-slate-500">EU Market</span>
                                  <span className="text-[13px] font-mono font-medium">{chainSelectedNode.importDutyEU}%</span>
                                </div>
                                <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                                  <span className="text-[10px] text-slate-500">UK Market</span>
                                  <span className="text-[13px] font-mono font-medium">{chainSelectedNode.importDutyUK}%</span>
                                </div>
                              </div>
                            </div>

                            {/* Risk Assessment */}
                            {chainSelectedNode.issues && (
                              <div className="p-4 rounded-xl bg-red-500/[0.03] border border-red-500/20">
                                <div className="flex items-center gap-2 mb-2">
                                  <AlertTriangle className="w-4 h-4 text-red-400" />
                                  <span className="text-[11px] font-semibold text-red-400 uppercase tracking-wider">Risk Alerts</span>
                                  <span className="ml-auto px-2 py-0.5 rounded bg-red-500/10 text-red-400 text-[10px] font-mono border border-red-500/20">{chainSelectedNode.issues.length} Active</span>
                                </div>
                                {chainSelectedNode.issues.map((issue: string, i: number) => (
                                  <div key={i} className="flex items-start gap-2 mb-1.5 last:mb-0">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0" />
                                    <span className="text-[11px] text-red-400/80 leading-relaxed">{issue}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Actions */}
                            <div className="pt-2 border-t border-white/5 space-y-2">
                              <button onClick={()=>{setSelectedFactoryProfile(chainSelectedNode.id); setChainSelectedNode(null); setSupplyChainView(null);}} className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[12px] font-semibold transition flex items-center justify-center gap-2">
                                <Factory className="w-3.5 h-3.5" /> View Full Factory Profile
                              </button>
                              <button onClick={()=>{const parent = mockFactories.find(f=>f.id===chainSelectedNode.parentId); if(parent){setChainSelectedNode(parent);}}} className={`w-full py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[12px] transition flex items-center justify-center gap-2 ${!chainSelectedNode.parentId?'opacity-50 cursor-not-allowed':''}`} disabled={!chainSelectedNode.parentId}>
                                <ArrowUpRight className="w-3.5 h-3.5" /> Go to Parent Supplier
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                    <h3 className="font-[550] text-[14px]">Full Supplier Compliance</h3>
                    <span className="text-[11px] text-slate-500">{mockFactories.length} facilities • Updated just now</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-white/5 text-[11px] text-slate-500 uppercase tracking-wide">
                          <th className="text-left px-4 py-2.5 font-medium">Facility</th>
                          <th className="text-left px-4 py-2.5 font-medium">Tier</th>
                          <th className="text-left px-4 py-2.5 font-medium">Country</th>
                          <th className="text-left px-4 py-2.5 font-medium">Type</th>
                          <th className="text-left px-4 py-2.5 font-medium">Score</th>
                          <th className="text-left px-4 py-2.5 font-medium">Certs</th>
                          <th className="text-left px-4 py-2.5 font-medium">DPP</th>
                          <th className="text-left px-4 py-2.5 font-medium">Issues</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.03]">
                        {(() => {
                          const totalChainPages = Math.max(1, Math.ceil(mockFactories.length / CHAIN_TABLE_PER_PAGE));
                          const safeChainPage = Math.min(chainTablePage, totalChainPages);
                          const paginatedChain = mockFactories.slice((safeChainPage - 1) * CHAIN_TABLE_PER_PAGE, safeChainPage * CHAIN_TABLE_PER_PAGE);
                          return (
                            <>
                              {paginatedChain.map(f => (
                                <tr key={f.id} className="hover:bg-white/[0.02] cursor-pointer transition" onClick={()=>setSelectedFactoryProfile(f.id)}>
                                  <td className="px-4 py-3"><div className="text-[13px] font-medium">{f.name}</div><div className="text-[10px] text-slate-500">{f.id}</div></td>
                                  <td className="px-4 py-3"><span className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-[10px] font-mono">T{f.tier}</span></td>
                                  <td className="px-4 py-3 text-[12px]">{f.country}</td>
                                  <td className="px-4 py-3 text-[12px] text-slate-400">{f.type}</td>
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                      <div className="w-16 h-1.5 bg-white/5 rounded-full overflow-hidden"><div className={`h-full rounded-full ${f.complianceScore>=85?'bg-emerald-500':f.complianceScore>=70?'bg-amber-500':'bg-red-500'}`} style={{width: `${f.complianceScore}%`}} /></div>
                                      <span className={`text-[11px] font-mono ${f.complianceScore>=85?'text-emerald-400':f.complianceScore>=70?'text-amber-400':'text-red-400'}`}>{f.complianceScore}</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="flex gap-1">
                                      {f.certifications.slice(0,2).map(c => <span key={c} className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[9px]">{c}</span>)}
                                      {f.certifications.length > 2 && <span className="text-[9px] text-slate-600">+{f.certifications.length-2}</span>}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3"><span className={`text-[11px] ${f.complianceScore>=75?'text-emerald-400':'text-amber-400'}`}>{f.complianceScore>=75?'Linked':'Draft'}</span></td>
                                  <td className="px-4 py-3">{f.issues ? <span className="text-[11px] text-red-400">{f.issues.length}</span> : <span className="text-[11px] text-slate-600">0</span>}</td>
                                </tr>
                              ))}
                              {mockFactories.length > CHAIN_TABLE_PER_PAGE && (
                                <tr>
                                  <td colSpan={8} className="px-4 py-3">
                                    <div className="flex items-center justify-center gap-2">
                                      <button onClick={() => setChainTablePage(Math.max(1, safeChainPage - 1))} disabled={safeChainPage <= 1} className="w-7 h-7 grid place-items-center rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-30 transition">
                                        <ChevronLeft className="w-3.5 h-3.5" />
                                      </button>
                                      <div className="flex items-center gap-1">
                                        {Array.from({ length: totalChainPages }, (_, i) => i + 1).map(p => (
                                          <button key={p} onClick={() => setChainTablePage(p)} className={`w-7 h-7 grid place-items-center rounded-lg text-[11px] font-mono transition ${p === safeChainPage ? 'bg-amber-500 text-black' : 'bg-white/5 border border-white/10 hover:bg-white/10'}`}>
                                            {p}
                                          </button>
                                        ))}
                                      </div>
                                      <button onClick={() => setChainTablePage(Math.min(totalChainPages, safeChainPage + 1))} disabled={safeChainPage >= totalChainPages} className="w-7 h-7 grid place-items-center rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-30 transition">
                                        <ChevronRight className="w-3.5 h-3.5" />
                                      </button>
                                      <span className="text-[10px] text-slate-500 ml-2">Page {safeChainPage} of {totalChainPages}</span>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </>
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* LAB DIP & SAMPLE APPROVAL */}
            {role === 'buyer' && buyerView === 'lab-samples' && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="text-[28px] font-[650] tracking-tight">Lab Dip & Sample Approval</h1>
                    <p className="text-slate-500 text-[13px] mt-1">{mockLabDips.length} lab dips • {mockSamples.length} samples • Full textile workflow</p>
                  </div>
                  <div className="flex gap-2">
                    {(['all','pending','approved','rejected'] as const).map(t => (
                      <button key={t} onClick={()=>setLabDipTab(t)} className={`px-3 py-1.5 rounded-lg text-xs border transition ${labDipTab===t?'bg-white text-black border-white':'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}>
                        {t.charAt(0).toUpperCase()+t.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid xl:grid-cols-2 gap-4">
                  {/* Lab Dips Section */}
                  <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                      <h2 className="font-[550] text-[14px] flex items-center gap-2"><Droplets className="w-4 h-4 text-sky-400" /> Lab Dips</h2>
                      <span className="text-[11px] text-slate-500">{mockLabDips.length} total</span>
                    </div>
                    <div className="divide-y divide-white/[0.03]">
                      {mockLabDips.filter(ld => labDipTab==='all' || ld.status===labDipTab).map(ld => (
                        <div key={ld.id} className="px-4 py-3.5 hover:bg-white/[0.02] cursor-pointer transition" onClick={()=>setSelectedLabDip(ld)}>
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-[13px]">{ld.color}</span>
                                <span className="text-[11px] text-slate-500">Pantone {ld.pantone}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">{ld.fabric} • {ld.poId}</div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${ld.status==='approved'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':ld.status==='revision'?'bg-amber-500/10 text-amber-400 border-amber-500/20':ld.status==='rejected'?'bg-red-500/10 text-red-400 border-red-500/20':'bg-sky-500/10 text-sky-400 border-sky-500/20'}`}>
                              {ld.status.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500">
                            <span>{ld.submittedBy}</span>
                            <span>•</span>
                            <span>{ld.submittedAt}</span>
                            <span>•</span>
                            <span className="text-slate-400">Batch {ld.batch}</span>
                          </div>
                          {ld.comments.length > 0 && (
                            <div className="mt-2 p-2 rounded-lg bg-white/[0.02] border border-white/5">
                              <div className="text-[11px] text-slate-400">{ld.comments[ld.comments.length-1]}</div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Samples Section */}
                  <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                      <h2 className="font-[550] text-[14px] flex items-center gap-2"><Shirt className="w-4 h-4 text-amber-400" /> Sample Approvals</h2>
                      <span className="text-[11px] text-slate-500">{mockSamples.length} total</span>
                    </div>
                    <div className="divide-y divide-white/[0.03]">
                      {mockSamples.map(sa => (
                        <div key={sa.id} className="px-4 py-3.5 hover:bg-white/[0.02] cursor-pointer transition" onClick={()=>setSelectedSample(sa)}>
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-[13px]">{sa.type.replace('_', ' ').toUpperCase()}</span>
                                {sa.size && <span className="text-[11px] text-slate-500">Size {sa.size}</span>}
                                <span className="text-[11px] text-slate-500">Qty {sa.qty}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">{sa.poId} • Due {sa.dueDate}</div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${sa.status==='approved'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':sa.status==='conditional'?'bg-amber-500/10 text-amber-400 border-amber-500/20':sa.status==='rejected'?'bg-red-500/10 text-red-400 border-red-500/20':sa.status==='requested'?'bg-sky-500/10 text-sky-400 border-sky-500/20':'bg-white/5 text-slate-400 border-white/10'}`}>
                              {sa.status.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500">
                            <span>{sa.submittedBy}</span>
                            <span>•</span>
                            <span>{sa.submittedAt}</span>
                          </div>
                          {sa.comments.length > 0 && (
                            <div className="mt-2 p-2 rounded-lg bg-white/[0.02] border border-white/5">
                              <div className="text-[11px] text-slate-400">{sa.comments[0]}</div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Textile Workflow Guide */}
                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                  <h3 className="font-[550] text-[14px] mb-4 flex items-center gap-2"><Workflow className="w-4 h-4 text-slate-500" /> Standard Textile Approval Workflow</h3>
                  <div className="relative">
                    <div className="absolute top-4 left-0 right-0 h-0.5 bg-white/10" />
                    <div className="relative grid grid-cols-5 gap-4">
                      {[
                        { step: 'Lab Dip', desc: 'Color match approval', status: 'approved', icon: Droplets },
                        { step: 'Fit Sample', desc: 'Pattern & fit check', status: 'approved', icon: Shirt },
                        { step: 'Size Set', desc: 'All sizes verified', status: 'submitted', icon: Layers },
                        { step: 'PP Sample', desc: 'Pre-production approval', status: 'conditional', icon: Package },
                        { step: 'TOP Sample', desc: 'Top of production', status: 'requested', icon: CheckCircle2 },
                      ].map((s, i) => (
                        <div key={s.step} className="text-center">
                          <div className={`w-10 h-10 mx-auto rounded-full border-2 flex items-center justify-center mb-2 ${s.status==='approved'?'bg-emerald-500 border-emerald-500':s.status==='submitted'?'bg-amber-500 border-amber-500':s.status==='conditional'?'bg-amber-500 border-amber-500':'bg-[#0B0B0F] border-white/20'}`}>
                            <s.icon className={`w-5 h-5 ${s.status==='approved'?'text-black':s.status==='submitted'?'text-black':'text-slate-600'}`} />
                          </div>
                          <div className={`text-[12px] font-medium ${s.status==='approved'?'text-white':'text-slate-500'}`}>{s.step}</div>
                          <div className="text-[10px] text-slate-600 mt-0.5">{s.desc}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* FINANCE CENTER */}
            {role === 'buyer' && buyerView === 'finance' && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="text-[28px] font-[650] tracking-tight">Financial Center</h1>
                    <p className="text-slate-500 text-[13px] mt-1">Invoices • Payments • Milestones • Escrow</p>
                  </div>
                  <div className="flex gap-2">
                    {(['invoices','payments','milestones'] as const).map(t => (
                      <button key={t} onClick={()=>setFinanceTab(t)} className={`px-3 py-1.5 rounded-lg text-xs border transition ${financeTab===t?'bg-white text-black border-white':'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}>
                        {t.charAt(0).toUpperCase()+t.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Finance KPIs */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Outstanding', value: '$91,470', sub: '3 invoices', icon: FileText, color: 'text-amber-400' },
                    { label: 'Paid This Month', value: '$25,200', sub: '1 payment', icon: CheckCircle2, color: 'text-emerald-400' },
                    { label: 'In Escrow', value: '$63,200', sub: '2 POs', icon: Shield, color: 'text-sky-400' },
                    { label: 'Overdue', value: '$28,350', sub: '1 invoice', icon: AlertTriangle, color: 'text-red-400' },
                  ].map(k => (
                    <div key={k.label} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <div className="flex items-start justify-between mb-3">
                        <k.icon className={`w-4 h-4 ${k.color}`} />
                        <span className="text-[10px] text-slate-500 uppercase">{k.label}</span>
                      </div>
                      <div className="text-[26px] font-[650] font-mono leading-none">{k.value}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{k.sub}</div>
                    </div>
                  ))}
                </div>

                {/* Invoices Table */}
                {financeTab === 'invoices' && (
                  <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                      <h2 className="font-[550] text-[14px]">Invoices</h2>
                      <button onClick={()=>addToast('success', 'New invoice form opened')} className="px-3 py-1.5 bg-white text-black rounded-lg text-xs font-medium">+ New Invoice</button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-white/5 text-[11px] text-slate-500 uppercase tracking-wide">
                            <th className="text-left px-4 py-2.5 font-medium">Invoice #</th>
                            <th className="text-left px-4 py-2.5 font-medium">PO</th>
                            <th className="text-left px-4 py-2.5 font-medium">Supplier</th>
                            <th className="text-left px-4 py-2.5 font-medium">Amount</th>
                            <th className="text-left px-4 py-2.5 font-medium">Status</th>
                            <th className="text-left px-4 py-2.5 font-medium">Due</th>
                            <th className="text-left px-4 py-2.5 font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.03]">
                          {mockInvoices.map(inv => (
                            <tr key={inv.id} className="hover:bg-white/[0.02] cursor-pointer transition" onClick={()=>setSelectedInvoice(inv)}>
                              <td className="px-4 py-3">
                                <div className="text-[13px] font-mono text-amber-400">{inv.invoiceNumber}</div>
                                <div className="text-[10px] text-slate-500">Issued {inv.issueDate}</div>
                              </td>
                              <td className="px-4 py-3 text-[12px]">{inv.poId}</td>
                              <td className="px-4 py-3 text-[12px]">{inv.supplier}</td>
                              <td className="px-4 py-3">
                                <div className="text-[13px] font-mono">${(inv.amount ?? 0).toLocaleString()}</div>
                                <div className="text-[10px] text-slate-500">{inv.currency}</div>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${inv.status==='paid'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':inv.status==='overdue'?'bg-red-500/10 text-red-400 border-red-500/20':inv.status==='sent'?'bg-sky-500/10 text-sky-400 border-sky-500/20':'bg-white/5 text-slate-400 border-white/10'}`}>
                                  {inv.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-[12px] text-slate-400">{inv.dueDate}</td>
                              <td className="px-4 py-3">
                                {inv.status === 'sent' && <button onClick={()=>addToast('success', `Payment processed for ${inv.id}`)} className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-[11px] font-medium">Pay</button>}
                                {inv.status === 'overdue' && <button onClick={()=>addToast('warning', `Follow-up reminder sent for ${inv.id}`)} className="px-2.5 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg text-[11px] font-medium">Follow Up</button>}
                                {inv.status === 'paid' && <span className="text-[11px] text-emerald-400">Paid {inv.paidDate}</span>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Payment Milestones */}
                {financeTab === 'milestones' && (
                  <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                    <h2 className="font-[550] text-[14px] mb-4">Payment Milestones by PO</h2>
                    <div className="space-y-4">
                      {mockInvoices.map(inv => (
                        <div key={inv.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <div className="text-[13px] font-medium">{inv.poId} • {inv.supplier}</div>
                              <div className="text-[11px] text-slate-500">Total PO Value: ${((inv.amount / 0.3) ?? 0).toLocaleString()}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[13px] font-mono">${(inv.amount ?? 0).toLocaleString()}</div>
                              <div className="text-[10px] text-slate-500">Current</div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {inv.milestones.map((m, i) => (
                              <div key={m.stage} className="flex-1">
                                <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                                  <span>{m.stage}</span>
                                  <span>{m.percent}%</span>
                                </div>
                                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                  <div className={`h-full rounded-full ${m.status==='paid'?'bg-emerald-500':m.status==='sent'?'bg-sky-500':'bg-white/10'}`} style={{width: `${m.percent}%`}} />
                                </div>
                                <div className="text-[10px] text-slate-500 mt-0.5">${(m.amount ?? 0).toLocaleString()}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SUSTAINABILITY IMPACT DASHBOARD */}
            {role === 'buyer' && buyerView === 'sustainability' && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="text-[28px] font-[650] tracking-tight">Sustainability Impact</h1>
                    <p className="text-slate-500 text-[13px] mt-1">Track environmental, social, and governance metrics across supply chain</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>addToast('info', 'Period filter opened')} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5 hover:bg-white/10 transition"><Filter className="w-3.5 h-3.5" /> Period</button>
                    <button onClick={()=>window.print()} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5 hover:bg-white/10 transition"><ArrowRight className="w-3.5 h-3.5" /> Export</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'CO₂ Saved', value: '47.2', unit: 't', sub: '-12% vs last quarter', icon: Leaf, color: 'text-emerald-400', trend: 'up' },
                    { label: 'Water Saved', value: '2.4', unit: 'M L', sub: '+8% vs last quarter', icon: Droplets, color: 'text-sky-400', trend: 'up' },
                    { label: 'Renewable Energy', value: '68', unit: '%', sub: '+15% YoY', icon: Zap, color: 'text-amber-400', trend: 'up' },
                    { label: 'Fair Wage Score', value: '87', unit: '/100', sub: '3 factories improved', icon: Users, color: 'text-violet-400', trend: 'up' },
                  ].map(k => (
                    <div key={k.label} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <div className="flex items-start justify-between mb-3">
                        <k.icon className={`w-4 h-4 ${k.color}`} />
                        <span className="text-[10px] text-slate-500 uppercase">{k.label}</span>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <div className="text-[26px] font-[650] font-mono leading-none">{k.value}</div>
                        <div className="text-[11px] text-slate-500">{k.unit}</div>
                      </div>
                      <div className={`text-[11px] mt-1 ${k.trend==='up'?'text-emerald-400':'text-red-400'}`}>{k.sub}</div>
                    </div>
                  ))}
                </div>

                <div className="grid xl:grid-cols-2 gap-4">
                  <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                    <h3 className="font-[550] text-[14px] mb-4 flex items-center gap-2"><Globe className="w-4 h-4 text-slate-500" /> Carbon by Country</h3>
                    <div className="space-y-3">
                      {[
                        { country: 'Bangladesh', kg: 18420, pct: 42 },
                        { country: 'Vietnam', kg: 12800, pct: 29 },
                        { country: 'Pakistan', kg: 7400, pct: 17 },
                        { country: 'Turkey', kg: 3200, pct: 7 },
                        { country: 'India', kg: 2100, pct: 5 },
                      ].map(c => (
                        <div key={c.country} className="flex items-center gap-3">
                          <div className="w-24 text-[12px] text-slate-400">{c.country}</div>
                          <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{width: `${c.pct}%`}} />
                          </div>
                          <div className="w-20 text-right">
                            <div className="text-[12px] font-mono">{(c.kg ?? 0).toLocaleString()} kg</div>
                            <div className="text-[10px] text-slate-500">{c.pct}%</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                    <h3 className="font-[550] text-[14px] mb-4 flex items-center gap-2"><Target className="w-4 h-4 text-slate-500" /> SDG Alignment</h3>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { sdg: '8', name: 'Decent Work', pct: 92, color: 'bg-red-500' },
                        { sdg: '12', name: 'Responsible Consumption', pct: 78, color: 'bg-amber-500' },
                        { sdg: '13', name: 'Climate Action', pct: 65, color: 'bg-emerald-500' },
                        { sdg: '6', name: 'Clean Water', pct: 84, color: 'bg-sky-500' },
                        { sdg: '9', name: 'Industry Innovation', pct: 71, color: 'bg-orange-500' },
                        { sdg: '17', name: 'Partnerships', pct: 88, color: 'bg-violet-500' },
                      ].map(s => (
                        <div key={s.sdg} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                          <div className={`w-8 h-8 mx-auto rounded-lg ${s.color} flex items-center justify-center text-[11px] font-bold text-black mb-2`}>{s.sdg}</div>
                          <div className="text-[10px] text-slate-400 leading-tight">{s.name}</div>
                          <div className="text-[12px] font-mono mt-1">{s.pct}%</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-5">
                  <h3 className="font-[550] text-[14px] mb-4 flex items-center gap-2"><FileText className="w-4 h-4 text-slate-500" /> ESG Reporting</h3>
                  <div className="grid md:grid-cols-3 gap-3">
                    {[
                      { title: 'EU CSRD Report', status: 'ready', date: '2026-10-01', pct: 100 },
                      { title: 'GRI Standards', status: 'draft', date: '2026-11-15', pct: 72 },
                      { title: 'SASB Apparel', status: 'ready', date: '2026-10-15', pct: 100 },
                    ].map(r => (
                      <div key={r.title} className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[12px] font-medium">{r.title}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] ${r.status==='ready'?'bg-emerald-500/10 text-emerald-400':'bg-amber-500/10 text-amber-400'}`}>{r.status}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 mb-2">Due {r.date}</div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${r.status==='ready'?'bg-emerald-500':'bg-amber-500'}`} style={{width: `${r.pct}%`}} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* DPP VAULT */}
            {role === 'buyer' && buyerView === 'dpp-vault' && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="text-[28px] font-[650] tracking-tight">DPP Vault</h1>
                    <p className="text-slate-500 text-[13px] mt-1">127 verified passports • Blockchain-backed • EU ESPR compliant</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>addToast('info', 'DPP filter opened')} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5 hover:bg-white/10 transition"><Filter className="w-3.5 h-3.5" /> Filter</button>
                    <button onClick={()=>window.print()} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5 hover:bg-white/10 transition"><ArrowRight className="w-3.5 h-3.5" /> Export All</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Published', value: '89', sub: 'EU ESPR ready', color: 'text-emerald-400' },
                    { label: 'Verified', value: '28', sub: 'Awaiting publish', color: 'text-sky-400' },
                    { label: 'Draft', value: '10', sub: 'In progress', color: 'text-amber-400' },
                    { label: 'QR Scans', value: '14.2k', sub: 'This month', color: 'text-violet-400' },
                  ].map(k => (
                    <div key={k.label} className="bg-[#0B0B0F] border border-white/5 rounded-2xl p-4">
                      <div className="text-[10px] text-slate-500 uppercase mb-2">{k.label}</div>
                      <div className={`text-[26px] font-[650] font-mono leading-none ${k.color}`}>{k.value}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{k.sub}</div>
                    </div>
                  ))}
                </div>

                <div className="bg-[#0B0B0F] border border-white/5 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                    <h2 className="font-[550] text-[14px]">Recent DPPs</h2>
                    <span className="text-[11px] text-slate-500">Last 30 days</span>
                  </div>
                  <div className="divide-y divide-white/[0.03]">
                    {[
                      { product: 'Organic Cotton Tee', sku: 'OC-TEE-001', factory: 'Dhaka Apparel Ltd', status: 'published', carbon: 2.1, water: 245, blockchain: '0x7a3f...e9d2', date: '2026-08-22' },
                      { product: 'Recycled Fleece Hoodie', sku: 'RF-HOOD-002', factory: 'Saigon Garments Co', status: 'verified', carbon: 3.4, water: 380, blockchain: '0x8b2c...f1a3', date: '2026-08-20' },
                      { product: 'Linen Summer Dress', sku: 'LS-DRESS-003', factory: 'Karachi Textiles', status: 'draft', carbon: 1.8, water: 95, blockchain: '—', date: '2026-08-18' },
                      { product: 'Merino Wool Sweater', sku: 'MW-SWTR-004', factory: 'Istanbul Wool Co', status: 'published', carbon: 4.2, water: 520, blockchain: '0x9d4e...a2b5', date: '2026-08-15' },
                      { product: 'Tencel Activewear', sku: 'TN-ACTV-005', factory: 'Vietnam Textile Co', status: 'verified', carbon: 1.5, water: 180, blockchain: '0x1f6a...c4d8', date: '2026-08-12' },
                    ].map(dpp => (
                      <div key={dpp.sku} className="px-4 py-3.5 hover:bg-white/[0.02] cursor-pointer transition flex items-center gap-4" onClick={() => setSelectedDPP({ id: dpp.sku, product: dpp.product, sku: dpp.sku, materials: [{ name: dpp.product.split(' ')[0] + ' Material', percent: 100, origin: dpp.factory.split(' ').pop() || 'Global' }], carbon: dpp.carbon, water: dpp.water, status: dpp.status as any, qrCode: 'textilegrid.id/dpp/' + dpp.sku.toLowerCase() })}>
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                          <QrCode className="w-5 h-5 text-slate-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-[13px]">{dpp.product}</span>
                            <span className="text-[11px] text-slate-500 font-mono">{dpp.sku}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{dpp.factory} • {dpp.date}</div>
                        </div>
                        <div className="flex items-center gap-4 text-right">
                          <div>
                            <div className="text-[10px] text-slate-500">Carbon</div>
                            <div className="text-[12px] font-mono text-emerald-400">{dpp.carbon} kg</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500">Water</div>
                            <div className="text-[12px] font-mono text-sky-400">{dpp.water} L</div>
                          </div>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${dpp.status==='published'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':dpp.status==='verified'?'bg-sky-500/10 text-sky-400 border-sky-500/20':'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                            {dpp.status}
                          </span>
                          <div className="text-[10px] text-slate-500 font-mono w-20 truncate">{dpp.blockchain}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {role === 'buyer' && !['dashboard','sourcing','deadstock','suppliers','supply-chain','lab-samples','finance','sustainability','dpp-vault'].includes(buyerView) && (
              <div className="h-[60vh] grid place-items-center"><div className="text-center"><div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-white/5 border border-white/10 grid place-items-center"><Database className="w-8 h-8 text-slate-600" /></div><h2 className="text-xl font-[550] mb-2 capitalize">{buyerView.replace('-',' ')}</h2><p className="text-slate-500 text-sm max-w-sm">Complete workflow with DPP verification, supplier scorecards, and impact tracking.</p></div></div>
            )}
          </div>
        </main>
      </div>

      {/* Order Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <motion.div key={selectedOrder.id} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setSelectedOrder(null)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-5xl bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
              <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 grid place-items-center"><ClipboardList className="w-4 h-4 text-amber-500" /></div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-amber-400 text-[13px]">{selectedOrder.po}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${selectedOrder.priority==='urgent'?'bg-red-500/10 text-red-400 border-red-500/20':selectedOrder.priority==='high'?'bg-amber-500/10 text-amber-400 border-amber-500/20':'bg-white/5 text-slate-400 border-white/10'}`}>{selectedOrder.priority}</span>
                    </div>
                    <div className="text-[12px] text-slate-500">{selectedOrder.buyer} • {selectedOrder.product} • {(selectedOrder.qty ?? 0).toLocaleString()} pcs</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={()=>setShowMessageModal({open: true, recipient: selectedOrder.factory || 'Factory'})} className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[11px] flex items-center gap-1"><MessageSquare className="w-3 h-3" /> Messages (3)</button>
                  <button onClick={()=>setSelectedOrder(null)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4 text-slate-500" /></button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto">
                <div className="p-5 space-y-5">
                  {/* Top Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {[
                      {l:'Quantity',v:(selectedOrder.qty ?? 0).toLocaleString(),s:'5,000 ordered'},
                      {l:'Value',v:`$${((selectedOrder.value/1000) ?? 0).toFixed(0)}k`,s:'$17.50/unit'},
                      {l:'Due Date',v:selectedOrder.dueDate,s:'12 days left'},
                      {l:'Factory',v:selectedOrder.factory?.split(' ')[0]||'TBD',s:'Dhaka, BD'},
                      {l:'Progress',v:`${selectedOrder.progress}%`,s:`${(Math.floor(selectedOrder.qty * selectedOrder.progress / 100) ?? 0).toLocaleString()} pcs`},
                    ].map(i=> <div key={i.l} className="p-3 rounded-xl bg-white/5 border border-white/5"><div className="text-[11px] text-slate-500 mb-1">{i.l}</div><div className="font-mono text-[15px] leading-tight">{i.v}</div><div className="text-[10px] text-slate-600 mt-0.5">{i.s}</div></div>)}
                  </div>

                  {/* Production Timeline - Ultra Granular */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-[13px] font-[550]">Production Timeline</h3>
                      <span className="text-[11px] text-emerald-400 flex items-center gap-1"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />Live tracking</span>
                    </div>
                    <div className="relative">
                      <div className="absolute top-[18px] left-[18px] right-[18px] h-0.5 bg-white/10" />
                      <div className="relative grid grid-cols-7 gap-1">
                        {[
                          {s:'RFQ', d:'2026-08-05', t:'09:23', done:true},
                          {s:'Quoted', d:'2026-08-07', t:'14:15', done:true},
                          {s:'Confirmed', d:'2026-08-10', t:'11:02', done:true},
                          {s:'Cutting', d:'2026-08-22', t:'08:30', done:true, active:selectedOrder.status==='cutting'},
                          {s:'Sewing', d:'2026-08-25', t:'—', done:selectedOrder.progress>30, active:selectedOrder.status==='sewing'},
                          {s:'QC', d:'2026-09-08', t:'—', done:selectedOrder.progress>85, active:selectedOrder.status==='qc'},
                          {s:'Shipped', d:'2026-09-15', t:'—', done:false},
                        ].map((step, i) => (
                          <div key={step.s} className="text-center">
                            <div className={`w-9 h-9 mx-auto rounded-full border-2 flex items-center justify-center mb-2 relative z-10 transition-all ${step.done?'bg-emerald-500 border-emerald-500':step.active?'bg-amber-500 border-amber-500 animate-pulse':'bg-[#0B0B0F] border-white/20'}`}>
                              {step.done ? <CheckCircle2 className="w-4 h-4 text-black" /> : <span className="text-[10px] font-mono text-slate-500">{i+1}</span>}
                            </div>
                            <div className={`text-[11px] font-medium ${step.done||step.active?'text-white':'text-slate-600'}`}>{step.s}</div>
                            <div className="text-[10px] text-slate-600 font-mono">{step.d}</div>
                            <div className="text-[10px] text-slate-700">{step.t}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Detailed Progress */}
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="md:col-span-2 p-4 rounded-xl bg-white/[0.02] border border-white/5">
                      <h4 className="text-[12px] font-medium mb-3 flex items-center justify-between">
                        <span>Current Stage: {selectedOrder.status.toUpperCase()}</span>
                        <span className="text-[11px] text-slate-500 font-mono">Line Beta • 14 workers</span>
                      </h4>
                      <div className="space-y-2.5">
                        {[
                          { task: 'Cut fabric panels', done: 5000, total: 5000, time: 'Completed Jan 24' },
                          { task: 'Sew body', done: 3420, total: 5000, time: 'In progress' },
                          { task: 'Attach sleeves', done: 2980, total: 5000, time: 'In progress' },
                          { task: 'Add labels', done: 0, total: 5000, time: 'Pending' },
                          { task: 'Final press', done: 0, total: 5000, time: 'Pending' },
                        ].map(t => (
                          <div key={t.task}>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="text-slate-300">{t.task}</span>
                              <span className="font-mono text-slate-500">{(t.done ?? 0).toLocaleString()}/{(t.total ?? 0).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-sky-500 rounded-full transition-all" style={{width: `${(t.done/t.total)*100}%`}} />
                              </div>
                              <span className="text-[10px] text-slate-600 w-20 text-right">{t.time}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {[
                        {icon:Droplets, l:'Water', v:'12,450 L', s:'-8%', good:true},
                        {icon:Zap, l:'Energy', v:'847 kWh', s:'On target', good:true},
                        {icon:Users, l:'Workers', v:'14', s:'Shift B', good:true},
                        {icon:Gauge, l:'OEE', v:'87%', s:'Line Beta', good:true},
                      ].map(m=> <div key={m.l} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5 flex items-center gap-2.5"><m.icon className={`w-3.5 h-3.5 ${m.good?'text-emerald-400':'text-amber-400'}`} /><div className="flex-1 min-w-0"><div className="flex items-baseline justify-between"><span className="text-[11px] text-slate-400">{m.l}</span><span className="text-[12px] font-mono">{m.v}</span></div><div className={`text-[10px] ${m.good?'text-emerald-400/70':'text-amber-400/70'}`}>{m.s}</div></div></div>)}
                    </div>
                  </div>

                  {/* Materials & Traceability */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                      <h4 className="text-[12px] font-medium mb-2.5 flex items-center gap-1.5"><Package className="w-3.5 h-3.5 text-slate-500" /> Materials Used</h4>
                      <div className="space-y-2">
                        {[
                          { mat: 'Organic Cotton Jersey', batch: 'OC-2026-011', qty: '1,250 kg', origin: 'Turkey', cert: 'GOTS' },
                          { mat: 'Recycled Thread', batch: 'RT-2026-003', qty: '45 kg', origin: 'India', cert: 'GRS' },
                          { mat: 'Woven Labels', batch: 'WL-2026-089', qty: '5,200 pcs', origin: 'China', cert: 'Oeko-Tex' },
                        ].map(m => (
                          <div key={m.batch} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                            <div>
                              <div className="text-[12px]">{m.mat}</div>
                              <div className="text-[10px] text-slate-500 font-mono">{m.batch} • {m.origin}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[11px] font-mono">{m.qty}</div>
                              <div className="text-[9px] text-emerald-400">{m.cert}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                      <h4 className="text-[12px] font-medium mb-2.5 flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-slate-500" /> Quality Checks</h4>
                      <div className="space-y-2">
                        {[
                          { check: 'Fabric inspection', result: 'Pass', rate: '100%', time: 'Jan 22, 08:15' },
                          { check: 'First article', result: 'Pass', rate: '100%', time: 'Jan 25, 10:30' },
                          { check: 'In-line QC', result: 'Pass', rate: '98.7%', time: 'Today, 14:20' },
                          { check: 'Final audit', result: 'Pending', rate: '—', time: 'Feb 8' },
                        ].map(q => (
                          <div key={q.check} className="flex items-center justify-between">
                            <div>
                              <div className="text-[12px] flex items-center gap-1.5">
                                {q.result==='Pass' ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <Clock className="w-3 h-3 text-slate-500" />}
                                {q.check}
                              </div>
                              <div className="text-[10px] text-slate-600 ml-4.5">{q.time}</div>
                            </div>
                            <div className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${q.result==='Pass'?'bg-emerald-500/10 text-emerald-400':'bg-white/5 text-slate-500'}`}>{q.rate}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Communication & Issues */}
                  <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/10">
                    <h4 className="text-[12px] font-medium mb-2.5 flex items-center gap-1.5 text-amber-300"><AlertTriangle className="w-3.5 h-3.5" /> Recent Updates & Issues</h4>
                    <div className="space-y-2">
                      {[
                        { time: '2h ago', user: 'Factory QC', msg: 'Batch #8847-A passed inspection, 12 pcs rejected for stitching', type: 'update' },
                        { time: '5h ago', user: 'Production Mgr', msg: 'Line Beta running at 87% OEE, needle change scheduled', type: 'info' },
                        { time: '1d ago', user: 'Buyer', msg: 'Approved color swatch, proceed with bulk', type: 'approval' },
                      ].map((u, i) => (
                        <div key={i} className="flex gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-black/50 border border-white/10 grid place-items-center shrink-0 mt-0.5">
                            <span className="text-[9px] font-mono">{u.user.split(' ').map(w=>w[0]).join('')}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-[11px] font-medium">{u.user}</span>
                              <span className="text-[10px] text-slate-600">{u.time}</span>
                            </div>
                            <div className="text-[12px] text-slate-300 leading-snug">{u.msg}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="px-5 py-3 border-t border-white/5 flex items-center justify-between bg-white/[0.01] shrink-0">
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1.5 text-slate-500"><Activity className="w-3 h-3" />Live • Updates every 30s</span>
                  <span className="text-slate-700">•</span>
                  <span className="text-slate-500">Next milestone: QC start Feb 8</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={()=>setShowDocumentModal({open: true, poId: selectedOrder.po})} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[12px] flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Documents (4)</button>
                  <button onClick={()=>setShowMessageModal({open: true, recipient: selectedOrder.factory || 'Factory', poId: selectedOrder.po})} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[12px] flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5" /> Message</button>
                  <button onClick={()=>{setSelectedOrder(null); const dpp = mockDPPs.find(d=>d.id===selectedOrder.dppId) || mockDPPs[0]; setSelectedDPP(dpp);}} className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-[12px] font-medium flex items-center gap-1.5"><QrCode className="w-3.5 h-3.5" /> View DPP</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DPP Wizard - Full ESPR Compliance */}
      <AnimatePresence>
        {showDPPWizard && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[60] grid place-items-center p-4 bg-black/90 backdrop-blur-2xl" onClick={()=>setShowDPPWizard(false)}>
            <motion.div initial={{scale:0.96, y:20}} animate={{scale:1, y:0}} exit={{scale:0.96, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-5xl h-[90vh] bg-[#08080B] border border-white/10 rounded-[24px] shadow-2xl flex flex-col overflow-hidden">
              {/* Header */}
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 grid place-items-center">
                    <QrCode className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <h2 className="text-[17px] font-[600] leading-none">Create Digital Product Passport</h2>
                    <p className="text-[12px] text-slate-500 mt-1">ESPR • EU 2026/1781 • Step {dppStep} of 6</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
                    <Shield className="w-3 h-3 text-emerald-400" />
                    <span className="text-[11px] text-slate-300">Auto-save</span>
                  </div>
                  <button onClick={()=>setShowDPPWizard(false)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg transition">
                    <X className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
              </div>

              {/* Progress */}
              <div className="px-6 py-3 border-b border-white/5 shrink-0">
                <div className="flex items-center gap-2">
                  {[
                    {n:1, l:'Identity'},
                    {n:2, l:'Materials'},
                    {n:3, l:'Manufacturing'},
                    {n:4, l:'Environmental'},
                    {n:5, l:'Compliance'},
                    {n:6, l:'Review'}
                  ].map(s => (
                    <div key={s.n} className="flex items-center flex-1">
                      <div className={`flex items-center gap-2 ${s.n <= dppStep ? '' : 'opacity-40'}`}>
                        <div className={`w-7 h-7 rounded-full grid place-items-center text-[12px] font-mono font-medium transition-all ${s.n < dppStep ? 'bg-emerald-500 text-black' : s.n === dppStep ? 'bg-amber-500 text-black ring-2 ring-amber-500/30' : 'bg-white/10 text-slate-500'}`}>
                          {s.n < dppStep ? '✓' : s.n}
                        </div>
                        <span className={`text-[12px] hidden md:block ${s.n === dppStep ? 'text-white font-medium' : 'text-slate-500'}`}>{s.l}</span>
                      </div>
                      {s.n < 6 && <div className={`flex-1 h-px mx-2 md:mx-3 transition-all ${s.n < dppStep ? 'bg-emerald-500/50' : 'bg-white/10'}`} />}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex-1 flex min-h-0">
                {/* Form */}
                <div className="flex-1 overflow-y-auto">
                  <div className="p-6 max-w-3xl">
                    {/* Step 1: Product Identity */}
                    {dppStep === 1 && (
                      <div className="space-y-5">
                        <div>
                          <h3 className="text-[15px] font-[550] mb-1">Product Identification</h3>
                          <p className="text-[12px] text-slate-500">Required under ESPR Article 7 • Unique Product Identifier</p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="flex items-center gap-1.5 text-[12px] text-slate-400 mb-1.5">
                              Product Name <span className="text-red-400">*</span>
                            </label>
                            <input value={dppForm.productName} onChange={e=>setDppForm({...dppForm, productName:e.target.value})} placeholder="Organic Cotton T-Shirt" className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50 focus:bg-white/[0.07] transition" />
                          </div>
                          <div>
                            <label className="flex items-center gap-1.5 text-[12px] text-slate-400 mb-1.5">
                              SKU / Model <span className="text-red-400">*</span>
                            </label>
                            <input value={dppForm.sku} onChange={e=>setDppForm({...dppForm, sku:e.target.value})} placeholder="OCT-BLK-001" className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] font-mono outline-none focus:border-amber-500/50" />
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 flex items-center gap-1.5">
                              GTIN / EAN <span className="text-amber-400 text-[10px]">RECOMMENDED</span>
                            </label>
                            <input value={dppForm.gtin} onChange={e=>setDppForm({...dppForm, gtin:e.target.value})} placeholder="0088001234567" className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] font-mono outline-none focus:border-amber-500/50" />
                          </div>
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 block">Batch / Lot Number</label>
                            <input value={dppForm.batch} onChange={e=>setDppForm({...dppForm, batch:e.target.value})} placeholder="BATCH-2026-08" className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] font-mono outline-none focus:border-amber-500/50" />
                          </div>
                        </div>

                        <div className="grid md:grid-cols-3 gap-4">
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 block">Category</label>
                            <select value={dppForm.category} onChange={e=>setDppForm({...dppForm, category:e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50">
                              <option>Apparel</option>
                              <option>Footwear</option>
                              <option>Home Textiles</option>
                              <option>Accessories</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 block">Brand</label>
                            <input value={dppForm.brand} onChange={e=>setDppForm({...dppForm, brand:e.target.value})} placeholder="Your Brand" className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50" />
                          </div>
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 block">Target Market <span className="text-red-400">*</span></label>
                            <select value={selectedCountry} onChange={e=>setSelectedCountry(e.target.value as any)} className="w-full h-10 px-3 bg-white/5 border border-amber-500/30 rounded-xl text-[14px] outline-none focus:border-amber-500">
                              <option value="EU">🇪🇺 European Union</option>
                              <option value="FR">🇫🇷 France (AGEC)</option>
                              <option value="DE">🇩🇪 Germany (LkSG)</option>
                              <option value="IT">🇮🇹 Italy (CAM)</option>
                              <option value="UK">🇬🇧 United Kingdom</option>
                            </select>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-sky-500/5 border border-sky-500/15">
                          <div className="flex gap-2.5">
                            <Shield className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                            <div>
                              <div className="text-[13px] font-medium text-sky-300 mb-1">ESPR Compliance Auto-Configured</div>
                              <div className="text-[12px] text-sky-200/70 leading-relaxed">
                                {selectedCountry === 'FR' && 'France AGEC Law: Triman logo, repairability index, and environmental scoring required.'}
                                {selectedCountry === 'DE' && 'Germany LkSG: Supply chain due diligence and Green Button certification fields added.'}
                                {selectedCountry === 'IT' && 'Italy CAM: Minimum Environmental Criteria and Made in Italy verification enabled.'}
                                {selectedCountry === 'UK' && 'UK Textile Labelling + Modern Slavery Act compliance fields activated.'}
                                {selectedCountry === 'EU' && 'EU ESPR 2026/1781: Full Digital Product Passport requirements applied.'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 2: Materials */}
                    {dppStep === 2 && (
                      <div className="space-y-5">
                        <div>
                          <h3 className="text-[15px] font-[550] mb-1">Material Composition</h3>
                          <p className="text-[12px] text-slate-500">ESPR Annex III • Full disclosure required, accurate to 1%</p>
                        </div>

                        {dppForm.materials.map((mat, idx) => (
                          <div key={idx} className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[12px] font-medium text-slate-300">Material #{idx + 1}</span>
                              {dppForm.materials.length > 1 && (
                                <button onClick={()=>setDppForm({...dppForm, materials: dppForm.materials.filter((_,i)=>i!==idx)})} className="text-[11px] text-red-400 hover:text-red-300">Remove</button>
                              )}
                            </div>
                            <div className="grid md:grid-cols-12 gap-3">
                              <div className="md:col-span-5">
                                <label className="text-[11px] text-slate-500 mb-1 block">Fiber Name *</label>
                                <input value={mat.name} onChange={e=>{const m=[...dppForm.materials]; m[idx].name=e.target.value; setDppForm({...dppForm, materials:m})}} placeholder="Organic Cotton" className="w-full h-9 px-2.5 bg-black/50 border border-white/10 rounded-lg text-[13px] outline-none focus:border-amber-500/50" />
                              </div>
                              <div className="md:col-span-2">
                                <label className="text-[11px] text-slate-500 mb-1 block">% *</label>
                                <input type="number" value={mat.percent} onChange={e=>{const m=[...dppForm.materials]; m[idx].percent=Number(e.target.value); setDppForm({...dppForm, materials:m})}} className="w-full h-9 px-2.5 bg-black/50 border border-white/10 rounded-lg text-[13px] font-mono outline-none focus:border-amber-500/50" />
                              </div>
                              <div className="md:col-span-3">
                                <label className="text-[11px] text-slate-500 mb-1 block">Origin Country *</label>
                                <input value={mat.origin} onChange={e=>{const m=[...dppForm.materials]; m[idx].origin=e.target.value; setDppForm({...dppForm, materials:m})}} placeholder="Turkey" className="w-full h-9 px-2.5 bg-black/50 border border-white/10 rounded-lg text-[13px] outline-none focus:border-amber-500/50" />
                              </div>
                              <div className="md:col-span-2 flex items-end">
                                <label className="flex items-center gap-2 h-9 px-2.5 bg-black/50 border border-white/10 rounded-lg cursor-pointer hover:bg-white/5 w-full">
                                  <input type="checkbox" checked={mat.recycled} onChange={e=>{const m=[...dppForm.materials]; m[idx].recycled=e.target.checked; setDppForm({...dppForm, materials:m})}} className="w-3.5 h-3.5 rounded border-white/20 bg-black" />
                                  <span className="text-[11px]">Recycled</span>
                                </label>
                              </div>
                            </div>
                          </div>
                        ))}

                        <button onClick={()=>setDppForm({...dppForm, materials:[...dppForm.materials, {name:'', percent:0, origin:'', recycled:false}]})} className="w-full h-10 border border-dashed border-white/15 rounded-xl text-[13px] text-slate-400 hover:text-white hover:border-white/25 transition flex items-center justify-center gap-1.5">
                          <Plus className="w-3.5 h-3.5" /> Add Material
                        </button>

                        <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5">
                          <span className="text-[12px] text-slate-400">Total Composition</span>
                          <span className={`text-[15px] font-mono font-medium ${dppForm.materials.reduce((s,m)=>s+m.percent,0)===100 ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {dppForm.materials.reduce((s,m)=>s+m.percent,0)}%
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Step 3: Manufacturing */}
                    {dppStep === 3 && (
                      <div className="space-y-5">
                        <div>
                          <h3 className="text-[15px] font-[550] mb-1">Manufacturing & Supply Chain</h3>
                          <p className="text-[12px] text-slate-500">ESPR Article 8 • Traceability to facility level</p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 block">Country of Manufacture *</label>
                            <select value={dppForm.manufacturingCountry} onChange={e=>setDppForm({...dppForm, manufacturingCountry:e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50">
                              <option>Bangladesh</option>
                              <option>Vietnam</option>
                              <option>Turkey</option>
                              <option>Portugal</option>
                              <option>India</option>
                              <option>China</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 block">Production Facility</label>
                            <input placeholder="Factory Floor - Main Plant" className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50" />
                          </div>
                        </div>

                        <div>
                          <label className="text-[12px] text-slate-400 mb-1.5 block">Manufacturing Processes</label>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                            {['Spinning', 'Weaving', 'Dyeing', 'Cutting', 'Sewing', 'Washing', 'Finishing', 'Packing'].map(proc => (
                              <label key={proc} className="flex items-center gap-2 p-2.5 bg-white/5 border border-white/10 rounded-lg cursor-pointer hover:bg-white/10">
                                <input type="checkbox" defaultChecked={['Cutting','Sewing','Packing'].includes(proc)} className="w-3.5 h-3.5 rounded border-white/20 bg-black" />
                                <span className="text-[12px]">{proc}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/15">
                          <div className="flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <div>
                              <div className="text-[13px] font-medium text-amber-300 mb-1">Supply Chain Due Diligence</div>
                              <div className="text-[12px] text-amber-200/70 leading-relaxed">
                                {selectedCountry === 'DE' && 'Germany LkSG requires documented risk assessment for human rights and environmental standards.'}
                                {selectedCountry === 'FR' && 'France requires full traceability for AGEC environmental labeling.'}
                                Upload supplier audits, certifications, and facility information.
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 4: Environmental */}
                    {dppStep === 4 && (
                      <div className="space-y-5">
                        <div>
                          <h3 className="text-[15px] font-[550] mb-1">Environmental Impact</h3>
                          <p className="text-[12px] text-slate-500">PEF methodology • ESPR Annex II</p>
                        </div>

                        <div className="grid md:grid-cols-3 gap-4">
                          {[
                            {k:'carbonFootprint', l:'Carbon Footprint', u:'kg CO₂e', p:'2.1', r:true},
                            {k:'waterUsage', l:'Water Consumption', u:'Liters', p:'245', r:true},
                            {k:'energyUsage', l:'Energy Use', u:'kWh', p:'3.4', r:false},
                          ].map(f => (
                            <div key={f.k}>
                              <label className="flex items-center gap-1 text-[12px] text-slate-400 mb-1.5">
                                {f.l} {f.r && <span className="text-red-400">*</span>}
                              </label>
                              <div className="relative">
                                <input value={dppForm[f.k as keyof typeof dppForm] as string} onChange={e=>setDppForm({...dppForm, [f.k]:e.target.value})} placeholder={f.p} className="w-full h-10 pl-3 pr-12 bg-white/5 border border-white/10 rounded-xl text-[14px] font-mono outline-none focus:border-amber-500/50" />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-500">{f.u}</span>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 block">Durability (washes)</label>
                            <input value={dppForm.durability} onChange={e=>setDppForm({...dppForm, durability:e.target.value})} placeholder="50" className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] font-mono outline-none focus:border-amber-500/50" />
                          </div>
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 block">Repairability Score</label>
                            <select value={dppForm.repairability} onChange={e=>setDppForm({...dppForm, repairability:e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50">
                              <option value="">Select</option>
                              <option value="1">1 - Very difficult</option>
                              <option value="5">5 - Average</option>
                              <option value="9">9 - Very easy</option>
                            </select>
                          </div>
                        </div>

                        {selectedCountry === 'FR' && (
                          <div className="p-4 rounded-xl bg-violet-500/5 border border-violet-500/15">
                            <div className="text-[13px] font-medium text-violet-300 mb-2">France AGEC Requirements</div>
                            <div className="grid md:grid-cols-2 gap-3">
                              <label className="flex items-center gap-2">
                                <input type="checkbox" checked={dppForm.trimanLogo} onChange={e=>setDppForm({...dppForm, trimanLogo:e.target.checked})} className="w-4 h-4 rounded border-white/20" />
                                <span className="text-[12px]">Triman Logo Required</span>
                              </label>
                              <div>
                                <label className="text-[11px] text-slate-400 block mb-1">Repairability Index (0-10)</label>
                                <input value={dppForm.repairabilityIndex} onChange={e=>setDppForm({...dppForm, repairabilityIndex:e.target.value})} placeholder="7.5" className="w-full h-8 px-2.5 bg-black/50 border border-white/10 rounded-lg text-[13px] font-mono" />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Step 5: Compliance */}
                    {dppStep === 5 && (
                      <div className="space-y-5">
                        <div>
                          <h3 className="text-[15px] font-[550] mb-1">Certifications & Compliance</h3>
                          <p className="text-[12px] text-slate-500">Required documentation and declarations</p>
                        </div>

                        <div>
                          <label className="text-[12px] text-slate-400 mb-2 block">Certifications</label>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                            {['GOTS', 'Oeko-Tex 100', 'GRS', 'Fair Trade', 'B Corp', 'SA8000', 'ISO 14001', 'Cradle to Cradle', 'EU Ecolabel'].map(cert => (
                              <label key={cert} className={`flex items-center gap-2 p-2.5 border rounded-lg cursor-pointer transition ${dppForm.certifications.includes(cert) ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}>
                                <input type="checkbox" checked={dppForm.certifications.includes(cert)} onChange={e=>setDppForm({...dppForm, certifications: e.target.checked ? [...dppForm.certifications, cert] : dppForm.certifications.filter(c=>c!==cert)})} className="w-3.5 h-3.5 rounded" />
                                <span className="text-[12px]">{cert}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-[12px] text-slate-400 mb-1.5 block">Hazardous Substances</label>
                            <select value={dppForm.hazardousSubstances} onChange={e=>setDppForm({...dppForm, hazardousSubstances:e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none">
                              <option value="none">None detected</option>
                              <option value="restricted">Restricted substances below limit</option>
                              <option value="declared">Declared (see SDS)</option>
                            </select>
                          </div>
                          <div className="flex items-end">
                            <label className="flex items-center gap-2.5 p-3 bg-white/5 border border-white/10 rounded-xl cursor-pointer hover:bg-white/10 w-full">
                              <input type="checkbox" checked={dppForm.microplastics} onChange={e=>setDppForm({...dppForm, microplastics:e.target.checked})} className="w-4 h-4 rounded" />
                              <div>
                                <div className="text-[13px]">Contains microplastics</div>
                                <div className="text-[11px] text-slate-500">Synthetic fibers shedding</div>
                              </div>
                            </label>
                          </div>
                        </div>

                        {selectedCountry === 'DE' && (
                          <label className="flex items-center gap-2.5 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl cursor-pointer">
                            <input type="checkbox" checked={dppForm.greenButton} onChange={e=>setDppForm({...dppForm, greenButton:e.target.checked})} className="w-4 h-4 rounded" />
                            <div>
                              <div className="text-[13px] text-emerald-300">Grüner Knopf (Green Button) Certified</div>
                              <div className="text-[11px] text-emerald-200/60">German government sustainability standard</div>
                            </div>
                          </label>
                        )}

                        {selectedCountry === 'IT' && (
                          <label className="flex items-center gap-2.5 p-3 bg-sky-500/5 border border-sky-500/20 rounded-xl cursor-pointer">
                            <input type="checkbox" checked={dppForm.madeInItaly} onChange={e=>setDppForm({...dppForm, madeInItaly:e.target.checked})} className="w-4 h-4 rounded" />
                            <div>
                              <div className="text-[13px] text-sky-300">Made in Italy Certified</div>
                              <div className="text-[11px] text-sky-200/60">100% Italian production chain</div>
                            </div>
                          </label>
                        )}
                      </div>
                    )}

                    {/* Step 6: Review */}
                    {dppStep === 6 && (
                      <div className="space-y-5">
                        <div>
                          <h3 className="text-[15px] font-[550] mb-1">Review & Publish</h3>
                          <p className="text-[12px] text-slate-500">Verify all information before generating DPP</p>
                        </div>

                        <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <div className="text-[14px] font-medium text-emerald-300 mb-2">ESPR Compliance Verified</div>
                              <div className="grid grid-cols-2 gap-2 text-[12px]">
                                {[
                                  'Product identification complete',
                                  'Material composition 100%',
                                  'Supply chain traced',
                                  'Environmental data provided',
                                  `${selectedCountry} specific requirements met`,
                                  'Digital link ready'
                                ].map(item => (
                                  <div key={item} className="flex items-center gap-1.5 text-emerald-200/80">
                                    <div className="w-1 h-1 rounded-full bg-emerald-400" />
                                    {item}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                            <div className="text-[11px] text-slate-500 uppercase tracking-wide mb-2">Product</div>
                            <div className="text-[15px] font-medium">{dppForm.productName || 'Organic Cotton T-Shirt'}</div>
                            <div className="text-[12px] text-slate-500 font-mono mt-1">{dppForm.sku || 'OCT-BLK-001'}</div>
                          </div>
                          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                            <div className="text-[11px] text-slate-500 uppercase tracking-wide mb-2">Compliance</div>
                            <div className="flex flex-wrap gap-1.5">
                              <span className="px-2 py-1 bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 rounded text-[11px]">ESPR</span>
                              <span className="px-2 py-1 bg-sky-500/15 text-sky-400 border border-sky-500/20 rounded text-[11px]">{selectedCountry}</span>
                              {dppForm.certifications.slice(0,2).map(c => <span key={c} className="px-2 py-1 bg-white/10 text-slate-300 border border-white/10 rounded text-[11px]">{c}</span>)}
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-[#050507] border border-white/10">
                          <div className="flex items-center justify-between mb-3">
                            <div className="text-[12px] font-medium">Digital Product Passport Preview</div>
                            <div className="flex items-center gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span className="text-[11px] text-emerald-400">Live</span>
                            </div>
                          </div>
                          <div className="flex gap-4">
                            <div className="w-20 h-20 bg-white rounded-xl grid place-items-center shrink-0">
                              <QrCode className="w-10 h-10 text-black" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-mono text-[12px] text-amber-400 mb-1">textilegrid.id/dpp/{(dppForm.sku || 'OCT001').toLowerCase()}</div>
                              <div className="text-[12px] text-slate-400 leading-snug">Scan to view full traceability, environmental impact, and care instructions. Blockchain verified.</div>
                              <div className="flex gap-3 mt-2 text-[11px]">
                                <span className="text-slate-500">Carbon: <span className="text-emerald-400 font-mono">{dppForm.carbonFootprint || '2.1'}kg</span></span>
                                <span className="text-slate-500">Water: <span className="text-sky-400 font-mono">{dppForm.waterUsage || '245'}L</span></span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sidebar - Compliance */}
                <div className="w-[300px] shrink-0 border-l border-white/5 bg-black/50 p-5 overflow-y-auto hidden lg:block">
                  <h4 className="text-[12px] font-[550] uppercase tracking-wide text-slate-400 mb-3">Compliance Checklist</h4>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="text-[11px] text-slate-500 mb-1.5">ESPR 2026/1781 (EU)</div>
                      <div className="space-y-1">
                        {[
                          {l:'Unique ID', d:true},
                          {l:'Materials', d:dppStep>1},
                          {l:'Origin', d:dppStep>2},
                          {l:'Environmental', d:dppStep>3},
                          {l:'Digital Link', d:true},
                        ].map(i => (
                          <div key={i.l} className="flex items-center gap-2 text-[12px]">
                            <div className={`w-3.5 h-3.5 rounded-full grid place-items-center ${i.d ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-slate-600'}`}>
                              {i.d ? <CheckCircle2 className="w-2.5 h-2.5" /> : <span className="text-[9px]">•</span>}
                            </div>
                            <span className={i.d ? 'text-slate-300' : 'text-slate-600'}>{i.l}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {selectedCountry !== 'EU' && (
                      <div className="pt-3 border-t border-white/5">
                        <div className="text-[11px] text-slate-500 mb-1.5">
                          {selectedCountry === 'FR' && 'France AGEC'}
                          {selectedCountry === 'DE' && 'Germany LkSG'}
                          {selectedCountry === 'IT' && 'Italy CAM'}
                          {selectedCountry === 'UK' && 'UK Regulations'}
                        </div>
                        <div className="space-y-1">
                          {(selectedCountry === 'FR' ? ['Triman Logo', 'Repairability', 'Env Score'] : selectedCountry === 'DE' ? ['Due Diligence', 'Green Button'] : selectedCountry === 'IT' ? ['Made in Italy', 'CAM Criteria'] : ['UKCA', 'Modern Slavery']).map(item => (
                            <div key={item} className="flex items-center gap-2 text-[12px]">
                              <div className="w-3.5 h-3.5 rounded-full bg-amber-500/20 text-amber-400 grid place-items-center">
                                <AlertTriangle className="w-2.5 h-2.5" />
                              </div>
                              <span className="text-slate-400">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-3 border-t border-white/5">
                      <div className="text-[11px] text-slate-500 mb-2">Data Completeness</div>
                      <div className="space-y-2">
                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-slate-500">Required fields</span>
                            <span className="font-mono text-emerald-400">{Math.min(100, dppStep * 18)}%</span>
                          </div>
                          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 transition-all" style={{width: `${Math.min(100, dppStep * 18)}%`}} />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-slate-500">Optional fields</span>
                            <span className="font-mono text-slate-400">34%</span>
                          </div>
                          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full bg-slate-600" style={{width: '34%'}} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 p-3 rounded-xl bg-sky-500/5 border border-sky-500/10">
                    <div className="flex gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[11px] font-medium text-sky-300 mb-1">AI Assist</div>
                        <div className="text-[11px] text-sky-200/70 leading-snug">I can auto-fill environmental data from similar products and verify compliance.</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-3 border-t border-white/5 flex items-center justify-between shrink-0 bg-black/50">
                <button onClick={()=>setDppStep(Math.max(1, dppStep-1))} disabled={dppStep===1} className={`px-4 h-9 rounded-xl text-[13px] font-medium transition ${dppStep===1 ? 'bg-white/5 text-slate-600 cursor-not-allowed' : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'}`}>
                  Back
                </button>
                <div className="flex items-center gap-2">
                  <button onClick={()=>setShowDPPWizard(false)} className="px-4 h-9 rounded-xl text-[13px] bg-white/5 hover:bg-white/10 text-slate-300 transition">Save Draft</button>
                  {dppStep < 6 ? (
                    <button onClick={()=>setDppStep(dppStep+1)} className="px-5 h-9 rounded-xl text-[13px] font-medium bg-amber-500 hover:bg-amber-400 text-black transition flex items-center gap-1.5">
                      Continue <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button onClick={()=>{setShowDPPWizard(false); setDppStep(1);}} className="px-5 h-9 rounded-xl text-[13px] font-medium bg-emerald-500 hover:bg-emerald-400 text-black transition flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Publish DPP
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DPP Modal */}
      <AnimatePresence>
        {selectedDPP && (
          <motion.div key={selectedDPP.id} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setSelectedDPP(null)}>
            <motion.div initial={{scale:0.95}} animate={{scale:1}} exit={{scale:0.95}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-lg bg-[#0B0B0F] border border-white/10 rounded-[20px] overflow-hidden">
              <div className="p-6 text-center border-b border-white/5"><div className="w-20 h-20 mx-auto mb-3 rounded-2xl bg-white grid place-items-center"><QrCode className="w-10 h-10 text-black" /></div><h3 className="text-[18px] font-[600]">{selectedDPP.product}</h3><p className="text-[12px] text-slate-500 font-mono mt-1">{selectedDPP.sku}</p></div>
              <div className="p-5 space-y-4">
                <div><div className="text-[11px] text-slate-500 uppercase tracking-wide mb-2">Materials</div>{selectedDPP.materials.map(m=> <div key={m.name} className="flex justify-between py-1.5 border-b border-white/5 last:border-0"><span className="text-[13px]">{m.name} • {m.percent}%</span><span className="text-[12px] text-slate-500">{m.origin}</span></div>)}</div>
                <div className="grid grid-cols-2 gap-3"><div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10"><div className="text-[11px] text-emerald-400/70 mb-1">Carbon</div><div className="text-[20px] font-mono font-[600] text-emerald-400">{selectedDPP.carbon} kg</div></div><div className="p-3 rounded-xl bg-sky-500/5 border border-sky-500/10"><div className="text-[11px] text-sky-400/70 mb-1">Water</div><div className="text-[20px] font-mono font-[600] text-sky-400">{selectedDPP.water} L</div></div></div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"><span className="font-mono text-[12px] text-slate-400 truncate">{selectedDPP.qrCode}</span><div className="flex gap-2"><button className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[11px] font-medium transition" onClick={()=>window.print()}>Print</button><button className="px-2.5 py-1 bg-white text-black rounded-lg text-[11px] font-medium">Copy</button></div></div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RFQ Modal */}
      <AnimatePresence>
        {showRFQ && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setShowRFQ(false)}>
            <motion.div initial={{y:20}} animate={{y:0}} exit={{y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-3xl">
              <div className="text-center mb-6"><h2 className="text-[24px] font-[650] mb-2">Create RFQ</h2><p className="text-slate-500 text-[13px]">Match with verified factories</p></div>
              {/* RFQ content is in the buyer sourcing view - this is quick modal */}
              <div className="bg-[#0B0B0F] border border-white/10 rounded-[20px] p-6"><div className="text-center py-8"><div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-amber-500/10 border border-amber-500/20 grid place-items-center"><Sparkles className="w-6 h-6 text-amber-500" /></div><p className="text-slate-300">Redirecting to full RFQ builder...</p></div></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Factory Detail Modal */}
      <AnimatePresence>
        {selectedFactory && (
          <motion.div key={selectedFactory.id} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setSelectedFactory(null)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-4xl max-h-[90vh] bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-white/5 flex items-start justify-between">
                <div className="flex gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${selectedFactory.tier===1?'bg-amber-500/10 border-amber-500/20':selectedFactory.tier===2?'bg-sky-500/10 border-sky-500/20':selectedFactory.tier===3?'bg-violet-500/10 border-violet-500/20':'bg-emerald-500/10 border-emerald-500/20'}`}>
                    <Factory className={`w-6 h-6 ${selectedFactory.tier===1?'text-amber-500':selectedFactory.tier===2?'text-sky-500':selectedFactory.tier===3?'text-violet-500':'text-emerald-500'}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-[20px] font-[600]">{selectedFactory.name}</h2>
                      <span className="px-2 py-0.5 bg-white/5 border border-white/10 rounded text-[11px] font-mono">T{selectedFactory.tier}</span>
                      <span className={`w-2 h-2 rounded-full ${selectedFactory.status==='green'?'bg-emerald-500':selectedFactory.status==='yellow'?'bg-amber-500':'bg-red-500'}`} />
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[13px] text-slate-400">
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{selectedFactory.city}, {selectedFactory.country}</span>
                      <span>•</span>
                      <span>{(selectedFactory.workers ?? 0).toLocaleString()} workers</span>
                      <span>•</span>
                      <span>{selectedFactory.type}</span>
                    </div>
                  </div>
                </div>
                <button onClick={()=>setSelectedFactory(null)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4 text-slate-500" /></button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <div className="grid lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-5">
                    {/* Compliance Score */}
                    <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-[14px] font-[550] mb-1">Compliance Score</h3>
                          <p className="text-[12px] text-slate-500">Based on audits, certifications, and OS Hub data</p>
                        </div>
                        <div className="text-right">
                          <div className={`text-[32px] font-mono font-[650] leading-none ${selectedFactory.complianceScore>=85?'text-emerald-400':selectedFactory.complianceScore>=70?'text-amber-400':'text-red-400'}`}>{selectedFactory.complianceScore}</div>
                          <div className="text-[11px] text-slate-500">out of 100</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        {[
                          {l:'Labor', v:selectedFactory.complianceScore-5},
                          {l:'Safety', v:selectedFactory.complianceScore+2},
                          {l:'Environment', v:selectedFactory.complianceScore-8},
                          {l:'Governance', v:selectedFactory.complianceScore},
                        ].map(m => (
                          <div key={m.l} className="text-center">
                            <div className="relative w-12 h-12 mx-auto mb-1">
                              <svg className="w-12 h-12 -rotate-90"><circle cx="24" cy="24" r="20" stroke="currentColor" strokeOpacity="0.1" strokeWidth="3" fill="none"/><circle cx="24" cy="24" r="20" stroke="currentColor" className={m.v>=85?'text-emerald-500':m.v>=70?'text-amber-500':'text-red-500'} strokeWidth="3" fill="none" strokeDasharray={`${2*Math.PI*20}`} strokeDashoffset={`${2*Math.PI*20*(1-m.v/100)}`} strokeLinecap="round"/></svg>
                              <span className="absolute inset-0 grid place-items-center text-[11px] font-mono">{m.v}</span>
                            </div>
                            <div className="text-[11px] text-slate-500">{m.l}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* HS Codes & Products */}
                    <div>
                      <h3 className="text-[14px] font-[550] mb-3">Products & HS Codes</h3>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {selectedFactory.hsCodes.map(hs => {
                          const chapter = hs.substring(0,2);
                          const desc = { '50':'Silk','51':'Wool','52':'Cotton','54':'Filaments','55':'Staple','56':'Wadding','57':'Carpets','58':'Special','59':'Coated','60':'Knit Fab','61':'Knit App','62':'Woven App','63':'Made-ups','64':'Footwear'}[chapter] || 'Textile';
                          return (
                            <div key={hs} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg">
                              <div className="text-[11px] font-mono text-amber-400">{hs}</div>
                              <div className="text-[10px] text-slate-500">{desc}</div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedFactory.products.map(p => <span key={p} className="px-2.5 py-1 bg-sky-500/10 border border-sky-500/20 text-sky-300 rounded-full text-[12px]">{p}</span>)}
                      </div>
                    </div>

                    {/* Certifications */}
                    <div>
                      <h3 className="text-[14px] font-[550] mb-3">Certifications</h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {selectedFactory.certifications.map(cert => (
                          <div key={cert} className="flex items-center gap-2 p-2.5 bg-emerald-500/5 border border-emerald-500/15 rounded-xl">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span className="text-[13px]">{cert}</span>
                          </div>
                        ))}
                        {selectedFactory.certifications.length === 0 && <div className="text-[13px] text-slate-500 italic col-span-3">No certifications on file</div>}
                      </div>
                    </div>

                    {/* Issues */}
                    {selectedFactory.issues && selectedFactory.issues.length > 0 && (
                      <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
                        <h3 className="text-[13px] font-[550] text-amber-300 mb-2 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Compliance Issues</h3>
                        <ul className="space-y-1.5">
                          {selectedFactory.issues.map((issue, i) => <li key={i} className="text-[12px] text-amber-200/80 flex items-start gap-2"><span className="text-amber-500 mt-0.5">•</span>{issue}</li>)}
                        </ul>
                      </div>
                    )}

                    {/* Supply Chain Relationships — Tier 2, 3, 4 */}
                    <div>
                      <h3 className="text-[14px] font-[550] mb-3 flex items-center gap-2"><GitBranch className="w-4 h-4 text-slate-500" /> Supply Chain Relationships</h3>
                      <div className="space-y-3">
                        {/* Parent Supplier (Upstream) */}
                        {(() => {
                          const parent = selectedFactory.parentId ? mockFactories.find(f => f.id === selectedFactory.parentId) : null;
                          if (parent) return (
                            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                <ArrowUpRight className="w-3 h-3" /> Parent Supplier (Tier {parent.tier})
                              </div>
                              <button onClick={() => setSelectedFactoryProfile(parent.id)} className="w-full flex items-center gap-3 p-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 transition text-left">
                                <div className={`w-8 h-8 rounded-lg grid place-items-center ${parent.tier===1?'bg-amber-500/15 border border-amber-500/30':parent.tier===2?'bg-sky-500/15 border border-sky-500/30':parent.tier===3?'bg-violet-500/15 border border-violet-500/30':'bg-emerald-500/15 border border-emerald-500/30'}`}>
                                  <span className="text-[10px] font-mono font-bold">T{parent.tier}</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-[13px] font-medium truncate">{parent.name}</div>
                                  <div className="text-[10px] text-slate-500">{parent.city}, {parent.country} • {parent.type} • Score {parent.complianceScore}</div>
                                </div>
                                <div className={`w-2 h-2 rounded-full ${parent.status==='green'?'bg-emerald-500':parent.status==='yellow'?'bg-amber-500':'bg-red-500'}`} />
                              </button>
                            </div>
                          );
                          return null;
                        })()}

                        {/* Child Suppliers (Downstream) */}
                        {(() => {
                          const children = mockFactories.filter(f => f.parentId === selectedFactory.id);
                          if (children.length > 0) return (
                            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                <ArrowDownRight className="w-3 h-3" /> Sub-Suppliers (Tier {selectedFactory.tier + 1})
                              </div>
                              <div className="space-y-2">
                                {children.map(child => (
                                  <button key={child.id} onClick={() => setSelectedFactoryProfile(child.id)} className="w-full flex items-center gap-3 p-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 transition text-left">
                                    <div className={`w-8 h-8 rounded-lg grid place-items-center ${child.tier===1?'bg-amber-500/15 border border-amber-500/30':child.tier===2?'bg-sky-500/15 border border-sky-500/30':child.tier===3?'bg-violet-500/15 border border-violet-500/30':'bg-emerald-500/15 border border-emerald-500/30'}`}>
                                      <span className="text-[10px] font-mono font-bold">T{child.tier}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="text-[13px] font-medium truncate">{child.name}</div>
                                      <div className="text-[10px] text-slate-500">{child.city}, {child.country} • {child.type} • Score {child.complianceScore}</div>
                                    </div>
                                    <div className={`w-2 h-2 rounded-full ${child.status==='green'?'bg-emerald-500':child.status==='yellow'?'bg-amber-500':'bg-red-500'}`} />
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                          return (
                            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Sub-Suppliers</div>
                              <div className="text-[12px] text-slate-500 italic">No direct sub-suppliers mapped for this facility. Use "View Full Supply Chain" to see the complete chain.</div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* Landing Cost Calculator */}
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-[13px] font-[550]">Landing Cost Calculator</h3>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-500">Market:</span>
                          <select value={targetMarket} onChange={e => setTargetMarket(e.target.value as any)} className="h-6 px-1.5 bg-white/5 border border-white/10 rounded text-[10px] outline-none">
                            <option value="EU">🇪🇺 EU</option>
                            <option value="UK">🇬🇧 UK</option>
                            <option value="US">🇺🇸 US</option>
                          </select>
                        </div>
                      </div>
                      {(() => {
                        const cost = calculateLandingCost({
                          countryCode: selectedFactory.countryCode,
                          hsCode: selectedFactory.hsCodes[0] || '6109',
                          unitPrice: 12.5,
                          quantity: 5000,
                          targetMarket,
                          targetCountry: targetMarket === 'EU' ? targetCountry : undefined,
                        });
                        return (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                              <span className="text-[11px] text-slate-400">Product Cost (FOB)</span>
                              <span className="text-[12px] font-mono">{formatCurrency(cost.productCost)}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                              <span className="text-[11px] text-slate-400">Shipping (Sea Freight)</span>
                              <span className="text-[12px] font-mono">{formatCurrency(cost.shippingCost)}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                              <span className="text-[11px] text-slate-400">Insurance (CIF)</span>
                              <span className="text-[12px] font-mono">{formatCurrency(cost.insurance)}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                              <span className="text-[11px] text-slate-400">Import Duty ({cost.tradeAgreement.name})</span>
                              <span className={`text-[12px] font-mono ${cost.importDuty === 0 ? 'text-emerald-400' : 'text-amber-400'}`}>{cost.importDuty}% = {formatCurrency(cost.importDutyAmount)}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                              <span className="text-[11px] text-slate-400">VAT / GST</span>
                              <span className="text-[12px] font-mono">{formatCurrency(cost.vat)}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                              <span className="text-[11px] text-slate-400">EPR Tax ({cost.eprScheme.label})</span>
                              <span className="text-[12px] font-mono">{formatCurrency(cost.eprTax)}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
                              <span className="text-[11px] text-slate-400">Handling & Customs</span>
                              <span className="text-[12px] font-mono">{formatCurrency(cost.handlingFee)}</span>
                            </div>
                            <div className="pt-2 border-t border-white/5">
                              <div className="flex items-center justify-between">
                                <span className="text-[12px] font-medium">Total Landed Cost</span>
                                <span className="text-[18px] font-mono font-[600] text-amber-400">{formatCurrency(cost.totalLanded)}</span>
                              </div>
                              <div className="flex items-center justify-between mt-1">
                                <span className="text-[10px] text-slate-500">Per unit delivered</span>
                                <span className="text-[13px] font-mono text-slate-300">{formatCurrency(cost.perUnit)}</span>
                              </div>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-1">
                              {cost.tradeAgreement.notes} • Shipping: {cost.shippingDays} days
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Capabilities */}
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                      <h3 className="text-[13px] font-[550] mb-2">Capabilities</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedFactory.capabilities.map(cap => <span key={cap} className="px-2 py-1 bg-white/5 border border-white/5 rounded text-[11px] text-slate-300">{cap}</span>)}
                      </div>
                    </div>

                    {/* Last Audit */}
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                      <h3 className="text-[13px] font-[550] mb-2">Last Audit</h3>
                      <div className="text-[13px] font-mono">{selectedFactory.lastAudit}</div>
                      <div className="text-[11px] text-slate-500 mt-1">Next due in 87 days</div>
                    </div>

                    <button onClick={()=>{setSelectedFactory(null); setSupplyChainView(selectedFactory);}} className="w-full h-10 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[13px] font-medium flex items-center justify-center gap-1.5">
                      <GitBranch className="w-4 h-4" /> View Full Supply Chain
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Supply Chain Mindmap */}
      <AnimatePresence>
        {supplyChainView && (
          <motion.div key={supplyChainView.id} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 bg-[#050507] flex flex-col">
            <div className="h-14 border-b border-white/5 bg-black/50 backdrop-blur-xl flex items-center px-4 gap-4 shrink-0">
              <button onClick={()=>setSupplyChainView(null)} className="p-2 hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4" /></button>
              <div className="flex items-center gap-3">
                <GitBranch className="w-5 h-5 text-amber-500" />
                <div>
                  <h2 className="text-[15px] font-[550] leading-none">Supply Chain Map</h2>
                  <p className="text-[12px] text-slate-500">{supplyChainView.name} • Tier {supplyChainView.tier} → Tier 4</p>
                </div>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <div className="flex items-center gap-3 px-3 h-7 bg-white/5 border border-white/5 rounded-lg text-[11px]">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Green: 85-100</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />Yellow: 70-84</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />Red: &lt;70</span>
                </div>
              </div>
            </div>

            <div className="flex-1 relative overflow-auto bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.02)_1px,_transparent_1px)] bg-[length:24px_24px]">
              <div className="min-w-[1400px] min-h-[800px] p-12">
                {/* Tier Labels */}
                <div className="absolute left-0 top-0 bottom-0 w-20 pointer-events-none">
                  {[1,2,3,4].map(tier => (
                    <div key={tier} className="absolute w-full" style={{top: `${120 + (tier-1)*180}px`}}>
                      <div className="writing-mode-vertical text-[11px] font-mono text-slate-600 uppercase tracking-wider px-3">Tier {tier}</div>
                    </div>
                  ))}
                </div>

                {/* Supply Chain Nodes */}
                {(() => {
                  const buildChain = (factory: Factory, depth = 0, x = 300, y = 200): any[] => {
                    const nodes = [{...factory, x, y, depth}];
                    const children = mockFactories.filter(f => f.parentId === factory.id);
                    children.forEach((child, i) => {
                      const childX = x + 320;
                      const childY = y + (i - (children.length-1)/2) * 160;
                      nodes.push(...buildChain(child, depth+1, childX, childY));
                    });
                    return nodes;
                  };
                  
                  const chain = buildChain(supplyChainView);
                  
                  return (
                    <>
                      {/* Connections */}
                      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{minWidth:1400, minHeight:800}}>
                        {chain.filter(n => n.parentId).map(node => {
                          const parent = chain.find(p => p.id === node.parentId);
                          if (!parent) return null;
                          return (
                            <g key={`${parent.id}-${node.id}`}>
                              <path d={`M ${parent.x+140} ${parent.y+40} C ${parent.x+220} ${parent.y+40}, ${node.x-80} ${node.y+40}, ${node.x} ${node.y+40}`} stroke="rgba(255,255,255,0.15)" strokeWidth="2" fill="none" markerEnd="url(#arrow)" />
                            </g>
                          );
                        })}
                        <defs>
                          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(255,255,255,0.15)" /></marker>
                        </defs>
                      </svg>

                      {/* Nodes */}
                      {chain.map(node => (
                        <div key={node.id} className="absolute" style={{left: node.x, top: node.y}}>
                          <div className={`w-[280px] p-4 rounded-2xl border-2 backdrop-blur-xl cursor-pointer transition-all hover:scale-[1.02] hover:z-10 ${node.status==='green'?'bg-emerald-500/5 border-emerald-500/30 hover:border-emerald-500/50':node.status==='yellow'?'bg-amber-500/5 border-amber-500/30 hover:border-amber-500/50':'bg-red-500/5 border-red-500/30 hover:border-red-500/50'}`} onClick={()=>setSelectedFactoryProfile(node.id)}>
                            <div className="flex items-start justify-between mb-2.5">
                              <div className="flex items-center gap-2">
                                <div className={`w-8 h-8 rounded-lg grid place-items-center ${node.tier===1?'bg-amber-500/20':node.tier===2?'bg-sky-500/20':node.tier===3?'bg-violet-500/20':'bg-emerald-500/20'}`}>
                                  <span className="text-[11px] font-mono font-bold">T{node.tier}</span>
                                </div>
                                <div>
                                  <div className="text-[12px] font-medium leading-tight">{node.name}</div>
                                  <div className="text-[10px] text-slate-500">{node.city}</div>
                                </div>
                              </div>
                              <div className={`text-[20px] font-mono font-bold leading-none ${node.complianceScore>=85?'text-emerald-400':node.complianceScore>=70?'text-amber-400':'text-red-400'}`}>{node.complianceScore}</div>
                            </div>
                            
                            <div className="flex items-center gap-1.5 mb-2.5">
                              {node.certifications.slice(0,4).map((c: string) => <div key={c} className="w-5 h-5 rounded-full bg-black/50 border border-white/10 grid place-items-center" title={c}><Shield className="w-2.5 h-2.5 text-emerald-400" /></div>)}
                              {node.certifications.length === 0 && <span className="text-[10px] text-red-400 italic">No certs</span>}
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {node.hsCodes.slice(0,3).map((hs: string) => <span key={hs} className="px-1.5 py-0.5 bg-black/50 border border-white/10 rounded text-[9px] font-mono">{hs}</span>)}
                            </div>

                            {node.issues && (
                              <div className="mt-2.5 pt-2.5 border-t border-white/5">
                                <div className="flex items-start gap-1">
                                  <AlertTriangle className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
                                  <span className="text-[10px] text-amber-400/80 leading-snug line-clamp-2">{node.issues[0]}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </>
                  );
                })()}
              </div>
            </div>

            <div className="h-12 border-t border-white/5 bg-black/50 backdrop-blur-xl flex items-center px-4 gap-4 shrink-0 text-[11px]">
              <span className="text-slate-500">Supply chain depth: 4 tiers • {mockFactories.filter(f => f.parentId === supplyChainView.id || mockFactories.some(c => c.parentId === f.id && f.parentId === supplyChainView.id)).length + 1} facilities • Last updated: just now</span>
              <div className="ml-auto flex items-center gap-3">
                <button onClick={()=>window.print()} className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg">Export PDF</button>
                <button onClick={()=>{setSupplyChainView(null); setShowDPPWizard(true);}} className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-black rounded-lg font-medium">Generate DPP</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PO Detail Modal */}
      <AnimatePresence>
        {selectedPO && (
          <motion.div key={selectedPO.id} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setSelectedPO(null)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-5xl max-h-[90vh] bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 grid place-items-center">
                    <ClipboardList className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[15px] text-amber-400">{selectedPO.poNumber}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${selectedPO.status==='in_production'?'bg-sky-500/10 text-sky-400 border-sky-500/20':selectedPO.status==='qc'?'bg-violet-500/10 text-violet-400 border-violet-500/20':'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>{selectedPO.status.replace('_', ' ')}</span>
                    </div>
                    <div className="text-[12px] text-slate-500">{selectedPO.buyer} • {selectedPO.product}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={()=>window.print()} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[12px]">Export</button>
                  <button onClick={()=>setSelectedPO(null)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4 text-slate-500" /></button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="p-6 space-y-6">
                  {/* PO Header Info */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {[
                      {l:'Quantity',v:(selectedPO.qty ?? 0).toLocaleString(),s:`${(selectedPO.qty ?? 0).toLocaleString()} pcs ordered`},
                      {l:'Unit Price',v:`$${(selectedPO.unitPrice ?? 0).toFixed(2)}`,s:'Per piece'},
                      {l:'Total Value',v:`$${((selectedPO.totalValue/1000) ?? 0).toFixed(0)}k`,s:selectedPO.currency},
                      {l:'Delivery',v:selectedPO.deliveryDate.slice(5),s:`${selectedPO.incoterm} • ${selectedPO.paymentTerms}`},
                      {l:'Order Date',v:selectedPO.orderDate.slice(5),s:'Placed'},
                    ].map(i=> <div key={i.l} className="p-3 rounded-xl bg-white/5 border border-white/5"><div className="text-[11px] text-slate-500 mb-1">{i.l}</div><div className="font-mono text-[15px]">{i.v}</div><div className="text-[10px] text-slate-600 mt-0.5">{i.s}</div></div>)}
                  </div>

                  {/* Compliance & DPP Status */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                      <h4 className="text-[13px] font-[550] mb-3 flex items-center gap-2"><Shield className="w-4 h-4 text-slate-500" /> Compliance Status</h4>
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] text-slate-400">Overall Status</span>
                          <span className={`text-[12px] px-2 py-0.5 rounded-full border ${selectedPO.complianceStatus==='approved'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':selectedPO.complianceStatus==='pending'?'bg-amber-500/10 text-amber-400 border-amber-500/20':'bg-red-500/10 text-red-400 border-red-500/20'}`}>{selectedPO.complianceStatus}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] text-slate-400">DPP Status</span>
                          <span className={`text-[12px] px-2 py-0.5 rounded-full border ${selectedPO.dppStatus==='published'||selectedPO.dppStatus==='verified'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':selectedPO.dppStatus==='draft'?'bg-amber-500/10 text-amber-400 border-amber-500/20':'bg-red-500/10 text-red-400 border-red-500/20'}`}>{selectedPO.dppStatus}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] text-slate-400">ESPR Recorded</span>
                          <span className="text-[12px] text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Yes</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] text-slate-400">EPR Data</span>
                          <span className="text-[12px] text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Linked</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                      <h4 className="text-[13px] font-[550] mb-3 flex items-center gap-2"><Bell className="w-4 h-4 text-slate-500" /> Notifications & Alerts</h4>
                      <div className="space-y-2">
                        {selectedPO.notifications.map(n => (
                          <div key={n.id} className={`flex items-start gap-2.5 p-2 rounded-lg ${n.severity==='critical'?'bg-red-500/5 border border-red-500/10':n.severity==='high'?'bg-amber-500/5 border border-amber-500/10':'bg-white/[0.02] border border-white/5'}`}>
                            <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${n.severity==='critical'?'bg-red-500':n.severity==='high'?'bg-amber-500':'bg-sky-500'}`} />
                            <div className="flex-1 min-w-0">
                              <div className="text-[12px] leading-snug">{n.message}</div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] text-slate-600">{n.createdAt}</span>
                                {n.actionRequired && <span className="text-[10px] text-amber-400">Action required</span>}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Multi-Tier Sub-Orders */}
                  <div>
                    <h4 className="text-[13px] font-[550] mb-3 flex items-center gap-2"><GitBranch className="w-4 h-4 text-slate-500" /> Multi-Tier Supply Chain</h4>
                    <div className="space-y-2">
                      {selectedPO.subOrders?.map((so, idx) => (
                        <div key={so.id} className="flex items-center gap-4 p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition">
                          <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 grid place-items-center shrink-0">
                            <span className="text-[11px] font-mono">T{so.tier}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-medium">{so.supplierName}</span>
                              <span className="text-[11px] text-slate-500">{so.supplierCountry}</span>
                            </div>
                            <div className="text-[11px] text-slate-500">{so.product} • {(so.qty ?? 0).toLocaleString()} units • {so.status}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className={`text-[13px] font-mono ${so.complianceScore>=85?'text-emerald-400':so.complianceScore>=70?'text-amber-400':'text-red-400'}`}>{so.complianceScore}</div>
                              <div className="text-[10px] text-slate-600">score</div>
                            </div>
                            <div className={`px-2 py-1 rounded text-[10px] border ${so.dppLinked?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                              {so.dppLinked ? 'DPP Linked' : 'DPP Missing'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* PO Changes */}
                  {selectedPO.changes && selectedPO.changes.length > 0 && (
                    <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/15">
                      <h4 className="text-[13px] font-[550] mb-3 text-amber-300 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> PO Changes</h4>
                      <div className="space-y-2">
                        {selectedPO.changes.map(c => (
                          <div key={c.id} className="flex items-center gap-3 p-2 rounded-lg bg-black/30">
                            <div className="w-6 h-6 rounded-full bg-white/5 grid place-items-center shrink-0">
                              <span className="text-[9px] font-mono">{c.requestedBy==='buyer'?'B':'S'}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-[12px]"><span className="text-slate-500 capitalize">{c.type}:</span> <span className="text-red-400">{c.oldValue}</span> → <span className="text-emerald-400">{c.newValue}</span></div>
                              <div className="text-[10px] text-slate-600">{c.reason} • {c.requestedAt}</div>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] border ${c.status==='approved'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>{c.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-3 border-t border-white/5 flex items-center justify-between bg-white/[0.01] shrink-0">
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1.5 text-slate-500"><Activity className="w-3 h-3" />Live tracking</span>
                  <span className="text-slate-700">•</span>
                  <span className="text-slate-500">Next: {selectedPO.status==='in_production'?'QC Inspection':'Delivery'}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={()=>setShowRequestChangeModal({open: true, poId: selectedPO.poNumber})} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[12px]">Request Change</button>
                  <button onClick={()=>setShowMessageModal({open: true, recipient: selectedPO.supplierName || 'Supplier', poId: selectedPO.poNumber})} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[12px]">Message Supplier</button>
                  <button onClick={()=>{setSelectedPO(null); const dpp = mockDPPs.find(d=>d.id===selectedPO.dppId) || mockDPPs[0]; setSelectedDPP(dpp);}} className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-[12px] font-medium">View DPP</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quote Comparison Modal - WITH SUPPLY CHAIN */}
      <AnimatePresence>
        {showQuoteCompare && compareRfqId && (
          <motion.div key={compareRfqId} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>{setShowQuoteCompare(false); setCompareRfqId(null);}}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-6xl max-h-[90vh] bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-[17px] font-[600]">Quote Comparison + Supply Chain</h2>
                  <p className="text-[12px] text-slate-500">{mockRFQs.find(r=>r.id===compareRfqId)?.title} • {mockQuotes.filter(q=>q.rfqId===compareRfqId).length} quotes • All tiers disclosed</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={()=>{const quotes = mockQuotes.filter(q=>q.rfqId===compareRfqId); setBidChainCompare(quotes);}} className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-lg text-[11px] font-medium flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5" /> Compare Chains
                  </button>
                  <button onClick={()=>{setShowQuoteCompare(false); setCompareRfqId(null);}} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4 text-slate-500" /></button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {/* Price + Chain Overview */}
                <div className="overflow-x-auto mb-6">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/5 text-[11px] text-slate-500 uppercase tracking-wide">
                        <th className="text-left px-3 py-2.5 font-medium">Supplier</th>
                        <th className="text-left px-3 py-2.5 font-medium">Unit Price</th>
                        <th className="text-left px-3 py-2.5 font-medium">Landed Cost</th>
                        <th className="text-left px-3 py-2.5 font-medium">Delivery</th>
                        <th className="text-left px-3 py-2.5 font-medium">DPP</th>
                        <th className="text-left px-3 py-2.5 font-medium">Chain Compliance</th>
                        <th className="text-left px-3 py-2.5 font-medium">EPR Risk</th>
                        <th className="text-left px-3 py-2.5 font-medium">Missing Certs</th>
                        <th className="text-left px-3 py-2.5 font-medium">Tiers</th>
                        <th className="text-left px-3 py-2.5 font-medium"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {(() => {
                        const rfq = mockRFQs.find(r=>r.id===compareRfqId);
                        // Pre-calculate landed costs for all quotes and sort by total landed cost
                        const quotesWithCosts = mockQuotes
                          .filter(q=>q.rfqId===compareRfqId)
                          .map(q => {
                            const cost = calculateLandingCost({
                              countryCode: q.countryCode || 'BD',
                              hsCode: q.hsCode || '6109',
                              unitPrice: q.unitPrice,
                              quantity: rfq?.qty || 5000,
                              targetMarket: 'EU',
                              targetCountry: 'DE',
                            });
                            return { ...q, cost };
                          })
                          .sort((a, b) => a.cost.totalLanded - b.cost.totalLanded);
                        const highestLanded = quotesWithCosts.length > 0 ? quotesWithCosts[quotesWithCosts.length - 1].cost.totalLanded : 0;
                        return quotesWithCosts.map((quote, idx) => {
                          const isBestPrice = idx === 0;
                          const totalTiers = quote.subChain.tier2.length + quote.subChain.tier3.length + quote.subChain.tier4.length;
                          const savings = highestLanded - quote.cost.totalLanded;
                          return (
                          <tr key={quote.id} className={`hover:bg-white/[0.02] transition ${isBestPrice?'bg-emerald-500/[0.03]':''} ${quote.status==='accepted'?'bg-emerald-500/5':''}`}>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 grid place-items-center">
                                  <Factory className="w-4 h-4 text-slate-400" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <div className="text-[13px] font-medium">{quote.factoryName}</div>
                                    {isBestPrice && (
                                      <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[9px] font-medium">BEST LANDED</span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500">{quote.factoryCountry}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className={`text-[15px] font-mono font-[600] ${isBestPrice?'text-emerald-400':''}`}>${(quote.unitPrice ?? 0).toFixed(2)}</div>
                              <div className="text-[10px] text-slate-600">{(((quote.unitPrice - (rfq?.targetPrice||0)) / (rfq?.targetPrice||1) * 100) ?? 0).toFixed(1)}% vs target</div>
                            </td>
                            <td className="px-3 py-3">
                              <div>
                                <div className={`text-[15px] font-mono font-[600] ${isBestPrice ? 'text-amber-400' : ''}`}>{formatCurrency(quote.cost.perUnit)}</div>
                                <div className="text-[10px] text-slate-600">Landed: {formatCurrencyCompact(quote.cost.totalLanded)}</div>
                                {savings > 0 && !isBestPrice && (
                                  <div className="text-[10px] text-emerald-400">+{formatCurrencyCompact(savings)} vs best</div>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="text-[13px]">{quote.deliveryWeeks}w</div>
                              <div className="text-[10px] text-slate-500">{quote.cost.shippingDays} days ship</div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-12 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                  <div className={`h-full rounded-full ${quote.subChain.dppCompleteness>=85?'bg-emerald-500':quote.subChain.dppCompleteness>=60?'bg-amber-500':'bg-red-500'}`} style={{width:`${quote.subChain.dppCompleteness}%`}} />
                                </div>
                                <span className={`text-[11px] ${quote.subChain.dppCompleteness>=85?'text-emerald-400':quote.subChain.dppCompleteness>=60?'text-amber-400':'text-red-400'}`}>{quote.subChain.dppCompleteness}%</span>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-12 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                  <div className={`h-full rounded-full ${quote.subChain.chainComplianceAvg>=85?'bg-emerald-500':quote.subChain.chainComplianceAvg>=70?'bg-amber-500':'bg-red-500'}`} style={{width:`${quote.subChain.chainComplianceAvg}%`}} />
                                </div>
                                <span className={`text-[11px] ${quote.subChain.chainComplianceAvg>=85?'text-emerald-400':quote.subChain.chainComplianceAvg>=70?'text-amber-400':'text-red-400'}`}>{quote.subChain.chainComplianceAvg}</span>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] border ${quote.subChain.eprRiskScore==='low'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':quote.subChain.eprRiskScore==='medium'?'bg-amber-500/10 text-amber-400 border-amber-500/20':quote.subChain.eprRiskScore==='high'?'bg-red-500/10 text-red-400 border-red-500/20':'bg-red-500/20 text-red-400 border-red-500/30'}`}>{quote.subChain.eprRiskScore}</span>
                            </td>
                            <td className="px-3 py-3">
                              {quote.subChain.missingCerts.length === 0 ? (
                                <span className="text-[11px] text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Complete</span>
                              ) : (
                                <span className="text-[11px] text-red-400">{quote.subChain.missingCerts.join(', ')}</span>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-1">
                                <span className="px-1.5 py-0.5 bg-sky-500/10 text-sky-400 border border-sky-500/20 rounded text-[9px]">{totalTiers}</span>
                                <span className="text-[10px] text-slate-500">facilities</span>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex gap-1.5">
                                <button onClick={()=>setBidChainView(quote)} className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px]">View Chain</button>
                                {quote.status === 'submitted' && (
                                  <button onClick={()=>awardQuote(quote)} className="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-[10px] font-medium">Award</button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                    </tbody>
                  </table>
                </div>

                {/* Chain Disclosure Notice */}
                <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/10 mb-6">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[13px] font-medium text-amber-400">Multi-Tier Disclosure Required</div>
                      <div className="text-[12px] text-slate-400 mt-1">All bidding factories must disclose their complete Tier 2→4 supply chain on TEXTILE GRID. Buyers see full compliance data, DPP completeness, and EPR risk before awarding. No chasing required.</div>
                    </div>
                  </div>
                </div>

                {/* Per-Quote Chain Cards */}
                <h4 className="text-[13px] font-[550] mb-3">Supply Chain by Bid</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  {mockQuotes.filter(q=>q.rfqId===compareRfqId).map(quote => {
                    const allTierIds = [...quote.subChain.tier2, ...quote.subChain.tier3, ...quote.subChain.tier4];
                    const chainFactories = mockFactories.filter(f => allTierIds.includes(f.id));
                    return (
                      <div key={quote.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 grid place-items-center">
                              <Factory className="w-3.5 h-3.5 text-slate-400" />
                            </div>
                            <div>
                              <div className="text-[13px] font-medium">{quote.factoryName}</div>
                              <div className="text-[10px] text-slate-500">${(quote.unitPrice ?? 0).toFixed(2)} / unit</div>
                            </div>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] border ${quote.subChain.eprRiskScore==='low'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':'bg-red-500/10 text-red-400 border-red-500/20'}`}>{quote.subChain.eprRiskScore} EPR</span>
                        </div>
                        <div className="space-y-2">
                          {chainFactories.map(f => (
                            <div key={f.id} className="flex items-center gap-2 p-2 rounded-lg bg-white/5 border border-white/5 cursor-pointer hover:bg-white/10 transition" onClick={()=>setSelectedFactoryProfile(f.id)}>
                              <div className={`w-2 h-2 rounded-full ${f.status==='green'?'bg-emerald-500':f.status==='yellow'?'bg-amber-500':'bg-red-500'}`} />
                              <div className="flex-1 min-w-0">
                                <div className="text-[11px] font-medium truncate">{f.name}</div>
                                <div className="text-[9px] text-slate-500">Tier {f.tier} • {f.country} • Score {f.complianceScore}</div>
                              </div>
                              {f.certifications.length > 0 ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                              ) : (
                                <AlertTriangle className="w-3 h-3 text-red-400 shrink-0" />
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                          <span className="text-[10px] text-slate-500">DPP {quote.subChain.dppCompleteness}% complete</span>
                          <button onClick={()=>setBidChainView(quote)} className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1">
                            <GitBranch className="w-3 h-3" /> Full chain
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <h4 className="text-[13px] font-[550] mb-2">Quote Notes</h4>
                  {mockQuotes.filter(q=>q.rfqId===compareRfqId).map(q => (
                    <div key={q.id} className="py-2 border-b border-white/5 last:border-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[12px] font-medium">{q.factoryName}</span>
                        <span className="text-[10px] text-slate-600">{q.submittedAt}</span>
                      </div>
                      <div className="text-[12px] text-slate-400">{q.notes}</div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bid Supply Chain Detail Modal */}
      <AnimatePresence>
        {bidChainView && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[60] bg-[#050507] flex flex-col" onClick={()=>setBidChainView(null)}>
            <div className="h-14 border-b border-white/5 bg-black/50 backdrop-blur-xl flex items-center px-4 gap-4 shrink-0">
              <button onClick={()=>setBidChainView(null)} className="p-2 hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4" /></button>
              <div className="flex items-center gap-3">
                <GitBranch className="w-5 h-5 text-amber-500" />
                <div>
                  <h2 className="text-[15px] font-[550] leading-none">Bid Supply Chain</h2>
                  <p className="text-[12px] text-slate-500">{bidChainView.factoryName} • {bidChainView.subChain.tier2.length + bidChainView.subChain.tier3.length + bidChainView.subChain.tier4.length} disclosed facilities</p>
                </div>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[11px] border ${bidChainView.subChain.eprRiskScore==='low'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':bidChainView.subChain.eprRiskScore==='medium'?'bg-amber-500/10 text-amber-400 border-amber-500/20':'bg-red-500/10 text-red-400 border-red-500/20'}`}>EPR: {bidChainView.subChain.eprRiskScore}</span>
                <span className="px-2 py-0.5 rounded text-[11px] bg-white/5 border border-white/10">DPP: {bidChainView.subChain.dppCompleteness}%</span>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <div className="max-w-5xl mx-auto space-y-6">
                {/* EPR Risk Banner */}
                {bidChainView.subChain.eprRiskScore !== 'low' && (
                  <div className={`p-4 rounded-xl border ${bidChainView.subChain.eprRiskScore==='critical'?'bg-red-500/10 border-red-500/20':'bg-amber-500/10 border-amber-500/20'}`}>
                    <div className="flex items-start gap-3">
                      <AlertTriangle className={`w-5 h-5 mt-0.5 shrink-0 ${bidChainView.subChain.eprRiskScore==='critical'?'text-red-400':'text-amber-400'}`} />
                      <div>
                        <div className={`text-[13px] font-medium ${bidChainView.subChain.eprRiskScore==='critical'?'text-red-400':'text-amber-400'}`}>EPR Compliance Risk: {bidChainView.subChain.eprRiskScore.toUpperCase()}</div>
                        <div className="text-[12px] text-slate-400 mt-1">
                          {bidChainView.subChain.eprRiskScore==='critical' ? 'This bid has critical gaps that may result in EU ESPR fines up to 50000. Missing DPP data from Tier 3/4 suppliers.' : bidChainView.subChain.eprRiskScore==='high' ? 'Significant compliance gaps detected. Missing certifications may trigger EPR penalties.' : 'Some Tier 2/3 suppliers lack full DPP coverage. Monitor closely.'}
                        </div>
                        {bidChainView.subChain.missingCerts.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {bidChainView.subChain.missingCerts.map(c => <span key={c} className="px-2 py-0.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded text-[10px]">{c} missing</span>)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Tier Breakdown */}
                {[2,3,4].map(tier => {
                  const tierIds = bidChainView.subChain[`tier${tier}` as 'tier2'|'tier3'|'tier4'];
                  const tierFactories = mockFactories.filter(f => tierIds.includes(f.id));
                  if (tierFactories.length === 0) return null;
                  return (
                    <div key={tier}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${tier===2?'bg-sky-500/10 text-sky-400 border-sky-500/20':tier===3?'bg-violet-500/10 text-violet-400 border-violet-500/20':'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>Tier {tier}</span>
                        <span className="text-[12px] text-slate-500">{tierFactories.length} facilities</span>
                      </div>
                      <div className="grid md:grid-cols-2 gap-3">
                        {tierFactories.map(f => (
                          <div key={f.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/15 transition cursor-pointer" onClick={()=>setSelectedFactoryProfile(f.id)}>
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${f.status==='green'?'bg-emerald-500/10 border-emerald-500/20':f.status==='yellow'?'bg-amber-500/10 border-amber-500/20':'bg-red-500/10 border-red-500/20'}`}>
                                  <Factory className={`w-4 h-4 ${f.status==='green'?'text-emerald-500':f.status==='yellow'?'text-amber-500':'text-red-500'}`} />
                                </div>
                                <div>
                                  <div className="text-[13px] font-medium">{f.name}</div>
                                  <div className="text-[10px] text-slate-500">{f.country} • {f.type}</div>
                                </div>
                              </div>
                              <div className={`text-[15px] font-mono font-[600] ${f.complianceScore>=85?'text-emerald-400':f.complianceScore>=70?'text-amber-400':'text-red-400'}`}>{f.complianceScore}</div>
                            </div>
                            <div className="grid grid-cols-3 gap-2 mb-3">
                              <div className="p-2 rounded-lg bg-white/5 border border-white/5 text-center">
                                <div className="text-[10px] text-slate-500">Workers</div>
                                <div className="text-[12px] font-mono">{(f.workers ?? 0).toLocaleString()}</div>
                              </div>
                              <div className="p-2 rounded-lg bg-white/5 border border-white/5 text-center">
                                <div className="text-[10px] text-slate-500">EU Duty</div>
                                <div className="text-[12px] font-mono">{f.importDutyEU}%</div>
                              </div>
                              <div className="p-2 rounded-lg bg-white/5 border border-white/5 text-center">
                                <div className="text-[10px] text-slate-500">UK Duty</div>
                                <div className="text-[12px] font-mono">{f.importDutyUK}%</div>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1 mb-2">
                              {f.certifications.map(c => <span key={c} className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[9px]">{c}</span>)}
                              {f.certifications.length === 0 && <span className="text-[10px] text-red-400">No certifications</span>}
                            </div>
                            {f.issues && f.issues.length > 0 && (
                              <div className="flex items-start gap-1 mt-2 pt-2 border-t border-white/5">
                                <AlertTriangle className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
                                <span className="text-[10px] text-amber-400/80">{f.issues[0]}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}

                {/* DPP Impact Summary */}
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <h3 className="text-[14px] font-[550] mb-3">DPP & EPR Impact Summary</h3>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                      <div className="text-[10px] text-slate-500 mb-1">DPP Completeness</div>
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${bidChainView.subChain.dppCompleteness>=85?'bg-emerald-500':bidChainView.subChain.dppCompleteness>=60?'bg-amber-500':'bg-red-500'}`} style={{width:`${bidChainView.subChain.dppCompleteness}%`}} />
                        </div>
                        <span className={`text-[13px] font-mono ${bidChainView.subChain.dppCompleteness>=85?'text-emerald-400':bidChainView.subChain.dppCompleteness>=60?'text-amber-400':'text-red-400'}`}>{bidChainView.subChain.dppCompleteness}%</span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                      <div className="text-[10px] text-slate-500 mb-1">EPR Fine Risk</div>
                      <div className={`text-[13px] font-medium ${bidChainView.subChain.eprRiskScore==='low'?'text-emerald-400':bidChainView.subChain.eprRiskScore==='medium'?'text-amber-400':'text-red-400'}`}>{bidChainView.subChain.eprRiskScore === 'low' ? '€0 - €5,000' : bidChainView.subChain.eprRiskScore === 'medium' ? '€5,000 - €20,000' : bidChainView.subChain.eprRiskScore === 'high' ? '€20,000 - €50,000' : '€50,000+'}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                      <div className="text-[10px] text-slate-500 mb-1">Chain Compliance Avg</div>
                      <div className={`text-[13px] font-mono ${bidChainView.subChain.chainComplianceAvg>=85?'text-emerald-400':bidChainView.subChain.chainComplianceAvg>=70?'text-amber-400':'text-red-400'}`}>{bidChainView.subChain.chainComplianceAvg}/100</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bid Chain Compare - Side by Side */}
      <AnimatePresence>
        {bidChainCompare && bidChainCompare.length > 0 && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[60] bg-[#050507] flex flex-col" onClick={()=>setBidChainCompare(null)}>
            <div className="h-14 border-b border-white/5 bg-black/50 backdrop-blur-xl flex items-center px-4 gap-4 shrink-0">
              <button onClick={()=>setBidChainCompare(null)} className="p-2 hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4" /></button>
              <div className="flex items-center gap-3">
                <GitBranch className="w-5 h-5 text-amber-500" />
                <div>
                  <h2 className="text-[15px] font-[550] leading-none">Compare Bid Chains</h2>
                  <p className="text-[12px] text-slate-500">{bidChainCompare.length} bids side-by-side • All tiers • DPP + EPR analysis</p>
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <div className="min-w-[900px] mx-auto">
                <div className="grid gap-6" style={{gridTemplateColumns: `repeat(${bidChainCompare.length}, minmax(280px, 1fr))`}}>
                  {bidChainCompare.map(quote => {
                    const allTierIds = [...quote.subChain.tier2, ...quote.subChain.tier3, ...quote.subChain.tier4];
                    const chainFactories = mockFactories.filter(f => allTierIds.includes(f.id));
                    return (
                      <div key={quote.id} className="space-y-4">
                        {/* Bid Header */}
                        <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 grid place-items-center">
                              <Factory className="w-4 h-4 text-slate-400" />
                            </div>
                            <div>
                              <div className="text-[14px] font-medium">{quote.factoryName}</div>
                              <div className="text-[11px] text-slate-500">{quote.factoryCountry}</div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 mt-3">
                            <div className="p-2 rounded-lg bg-white/5 border border-white/5 text-center">
                              <div className="text-[10px] text-slate-500">Unit Price</div>
                              <div className="text-[16px] font-mono font-[600] text-white">${(quote.unitPrice ?? 0).toFixed(2)}</div>
                            </div>
                            <div className="p-2 rounded-lg bg-white/5 border border-white/5 text-center">
                              <div className="text-[10px] text-slate-500">Delivery</div>
                              <div className="text-[16px] font-mono font-[600] text-white">{quote.deliveryWeeks}w</div>
                            </div>
                          </div>
                        </div>

                        {/* DPP & EPR */}
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <div className="text-[11px] text-slate-500 mb-2">DPP Completeness</div>
                          <div className="flex items-center gap-2 mb-3">
                            <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${quote.subChain.dppCompleteness>=85?'bg-emerald-500':quote.subChain.dppCompleteness>=60?'bg-amber-500':'bg-red-500'}`} style={{width:`${quote.subChain.dppCompleteness}%`}} />
                            </div>
                            <span className={`text-[13px] font-mono ${quote.subChain.dppCompleteness>=85?'text-emerald-400':quote.subChain.dppCompleteness>=60?'text-amber-400':'text-red-400'}`}>{quote.subChain.dppCompleteness}%</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mb-1">EPR Risk</div>
                          <span className={`px-2 py-0.5 rounded text-[11px] border ${quote.subChain.eprRiskScore==='low'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':quote.subChain.eprRiskScore==='medium'?'bg-amber-500/10 text-amber-400 border-amber-500/20':'bg-red-500/10 text-red-400 border-red-500/20'}`}>{quote.subChain.eprRiskScore}</span>
                          {quote.subChain.missingCerts.length > 0 && (
                            <div className="mt-2">
                              <div className="text-[10px] text-red-400 mb-1">Missing:</div>
                              <div className="flex flex-wrap gap-1">
                                {quote.subChain.missingCerts.map(c => <span key={c} className="px-1.5 py-0.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded text-[9px]">{c}</span>)}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Tier List */}
                        {[2,3,4].map(tier => {
                          const tierIds = quote.subChain[`tier${tier}` as 'tier2'|'tier3'|'tier4'];
                          const tierFactories = mockFactories.filter(f => tierIds.includes(f.id));
                          if (tierFactories.length === 0) return null;
                          return (
                            <div key={tier} className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                              <div className="flex items-center gap-2 mb-2">
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-medium border ${tier===2?'bg-sky-500/10 text-sky-400 border-sky-500/20':tier===3?'bg-violet-500/10 text-violet-400 border-violet-500/20':'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>T{tier}</span>
                                <span className="text-[11px] text-slate-500">{tierFactories.length} facilities</span>
                              </div>
                              <div className="space-y-1.5">
                                {tierFactories.map(f => (
                                  <div key={f.id} className="flex items-center gap-2 p-2 rounded-lg bg-white/5 cursor-pointer hover:bg-white/10 transition" onClick={()=>setSelectedFactoryProfile(f.id)}>
                                    <div className={`w-2 h-2 rounded-full ${f.status==='green'?'bg-emerald-500':f.status==='yellow'?'bg-amber-500':'bg-red-500'}`} />
                                    <div className="flex-1 min-w-0">
                                      <div className="text-[11px] font-medium truncate">{f.name}</div>
                                      <div className="text-[9px] text-slate-500">Score {f.complianceScore} • {f.certifications.length} certs</div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}

                        {/* Action */}
                        <button onClick={()=>awardQuote(quote)} className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[13px] font-medium transition">
                          Award to {quote.factoryName}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Copilot */}
      <AnimatePresence>
        {showCopilot && (
          <motion.div initial={{x:400, opacity:0}} animate={{x:0, opacity:1}} exit={{x:400, opacity:0}} transition={{type:'spring', damping:25}} className="fixed right-4 bottom-4 top-20 w-[360px] z-40 hidden xl:flex flex-col">
            <div className="h-full bg-[#0B0B0F]/90 backdrop-blur-2xl border border-white/10 rounded-[20px] shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between"><div className="flex items-center gap-2.5"><div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 grid place-items-center"><Sparkles className="w-4 h-4 text-black" /></div><div><div className="text-[13px] font-[550] leading-none">Thread Copilot</div><div className="text-[11px] text-emerald-400 flex items-center gap-1"><span className="w-1 h-1 bg-emerald-400 rounded-full animate-pulse" />Live</div></div></div><button onClick={()=>setShowCopilot(false)} className="w-6 h-6 grid place-items-center hover:bg-white/5 rounded-lg transition"><X className="w-3.5 h-3.5 text-slate-500" /></button></div>
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {copilotMessages.map((m,i)=> <div key={i} className={`flex ${m.role==='user'?'justify-end':'justify-start'}`}><div className={`max-w-[85%] px-3 py-2 rounded-2xl text-[13px] leading-snug ${m.role==='user'?'bg-white text-black rounded-br-md':'bg-white/5 border border-white/5 rounded-bl-md'}`}>{m.text}</div></div>)}
              </div>
              <div className="p-3 border-t border-white/5"><div className="flex items-center gap-2 px-3 h-9 bg-white/5 border border-white/10 rounded-xl focus-within:border-amber-500/50 transition"><input value={copilotInput} onChange={e=>setCopilotInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleCopilotSend()} placeholder="Ask about production, DPP, deadstock..." className="flex-1 bg-transparent outline-none text-[13px] placeholder:text-slate-600" /><button onClick={handleCopilotSend} className="w-6 h-6 grid place-items-center bg-white text-black rounded-lg hover:bg-white/90 transition"><Send className="w-3 h-3" /></button></div><div className="flex gap-1.5 mt-2">{['OEE drop?', 'Find deadstock', 'DPP status'].map(q=> <button key={q} onClick={()=>setCopilotInput(q)} className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg text-[11px] text-slate-400 hover:text-slate-200 transition">{q}</button>)}</div></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notifications */}
      <AnimatePresence>
        {toasts.map(toast => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className={`fixed top-20 left-1/2 z-[70] px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-xl flex items-center gap-3 max-w-md ${
              toast.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
              toast.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
              toast.type === 'warning' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
              'bg-sky-500/10 border-sky-500/20 text-sky-400'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> :
             toast.type === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> :
             toast.type === 'warning' ? <AlertTriangle className="w-4 h-4 shrink-0" /> :
             <Info className="w-4 h-4 shrink-0" />}
            <span className="text-[13px]">{toast.message}</span>
            {toast.action && (
              <button onClick={() => { toast.action?.onClick(); removeToast(toast.id); }} className="ml-2 px-2 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-[11px] font-medium transition">{toast.action.label}</button>
            )}
            <button onClick={() => removeToast(toast.id)} className="ml-2 p-1 hover:bg-white/5 rounded-lg transition"><X className="w-3 h-3" /></button>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Login Modal */}
      <AnimatePresence>
        {showLoginModal && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[60] grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setShowLoginModal(false)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-md bg-[#0B0B0F] border border-white/10 rounded-[24px] shadow-2xl overflow-hidden">
              <div className="p-6 text-center border-b border-white/5">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 grid place-items-center"><LogIn className="w-8 h-8 text-amber-500" /></div>
                <h2 className="text-xl font-[650]">Sign In to TEXTILE GRID</h2>
                <p className="text-[13px] text-slate-500 mt-1">Select your role to continue</p>
              </div>
              <div className="p-6 space-y-3">
                {mockUsers.map(user => (
                  <button key={user.id} onClick={() => { login(user); addToast('success', `Welcome back, ${user.name}`); }} className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-amber-500/30 hover:bg-white/[0.07] transition text-left">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-black font-medium text-sm">{user.avatar}</div>
                    <div className="flex-1">
                      <div className="text-[14px] font-medium">{user.name}</div>
                      <div className="text-[11px] text-slate-500">{user.company} • <span className="capitalize">{user.role}</span></div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-600" />
                  </button>
                ))}

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Modal (⌘K) */}
      <AnimatePresence>
        {showSearchModal && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[60] grid place-items-center p-4 bg-black/60 backdrop-blur-xl" onClick={()=>setShowSearchModal(false)}>
            <motion.div initial={{scale:0.97, y:10}} animate={{scale:1, y:0}} exit={{scale:0.97, y:10}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-2xl bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden">
              <div className="p-4 border-b border-white/5 flex items-center gap-3">
                <Search className="w-5 h-5 text-slate-500" />
                <input ref={searchInputRef} value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder="Search orders, factories, DPPs, RFQs..." className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-slate-600" autoFocus />
                <span className="text-[11px] text-slate-600 px-2 py-1 bg-white/5 rounded-lg">ESC</span>
              </div>
              <div className="p-2 max-h-[60vh] overflow-y-auto">
                {(() => {
                  const q = searchQuery.toLowerCase();
                  const sections = [
                    { label: 'Purchase Orders', icon: ClipboardList, items: mockOrders.filter(o => !q || `${o.po} ${o.product} ${o.buyer} ${o.factory}`.toLowerCase().includes(q)).map(o => ({ title: `${o.po} - ${o.product}`, subtitle: `${o.buyer} • ${o.status} • ${o.progress}%`, action: () => { setSelectedOrder(o); setShowSearchModal(false); setSearchQuery(''); } })) },
                    { label: 'Factories', icon: Factory, items: mockFactories.filter(f => !q || `${f.name} ${f.country} ${f.city} ${f.type} ${f.products.join(' ')}`.toLowerCase().includes(q)).map(f => ({ title: f.name, subtitle: `${f.city}, ${f.country} • Tier ${f.tier} • ${f.type} • Score ${f.complianceScore}`, action: () => { setSelectedFactoryProfile(f.id); setShowSearchModal(false); setSearchQuery(''); } })) },
                    { label: 'RFQs', icon: FileText, items: mockRFQs.filter(r => !q || `${r.id} ${r.title} ${r.buyer}`.toLowerCase().includes(q)).map(r => ({ title: r.title, subtitle: `${r.buyer} • ${r.status} • ${r.responses} responses`, action: () => { setSelectedRFQ(r); setCompareRfqId(r.id); setShowQuoteCompare(true); setShowSearchModal(false); setSearchQuery(''); } })) },
                    { label: 'DPPs', icon: QrCode, items: mockDPPs.filter(d => !q || `${d.product} ${d.status} ${d.sku}`.toLowerCase().includes(q)).map(d => ({ title: d.product, subtitle: `${d.status} • ${d.materials.map(m=>m.name).join(', ')}`, action: () => { setSelectedDPP(d); setShowSearchModal(false); setSearchQuery(''); } })) },
                  ];
                  const total = sections.reduce((sum, s) => sum + s.items.length, 0);
                  if (total === 0) return <div className="px-3 py-8 text-center text-slate-500 text-[13px]">No results for "{searchQuery}"</div>;
                  return sections.map(section => section.items.length > 0 && (
                    <div key={section.label} className="mb-2">
                      <div className="px-3 py-2 text-[11px] text-slate-500 uppercase tracking-wide font-medium">{section.label} <span className="text-slate-600">({section.items.length})</span></div>
                      {section.items.map((item, i) => (
                        <button key={i} onClick={item.action} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition text-left">
                          <section.icon className="w-4 h-4 text-slate-500" />
                          <div>
                            <div className="text-[13px]">{item.title}</div>
                            <div className="text-[11px] text-slate-500">{item.subtitle}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  ));
                })()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Modal */}
      <AnimatePresence>
        {showMessageModal?.open && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[60] grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setShowMessageModal(null)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-lg bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-[16px] font-[600]">Message {showMessageModal.recipient}</h3>
                  <p className="text-[12px] text-slate-500">PO: {showMessageModal.poId || 'General inquiry'}</p>
                </div>
                <button onClick={()=>setShowMessageModal(null)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-white/5 border border-white/5 text-[13px] text-slate-400">To: {showMessageModal.recipient}</div>
                <textarea placeholder="Type your message..." className="w-full h-32 p-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50 resize-none" defaultValue="Hi, I wanted to check on the progress of our order. Can you provide an update on the current status and estimated completion date?" />
                <div className="flex gap-2">
                  <button onClick={()=>setShowMessageModal(null)} className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-[13px]">Cancel</button>
                  <button onClick={()=>{addToast('success', `Message sent to ${showMessageModal.recipient}`); setShowMessageModal(null);}} className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-medium transition text-[13px]">Send Message</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Request Change Modal */}
      <AnimatePresence>
        {showRequestChangeModal?.open && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[60] grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setShowRequestChangeModal(null)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-lg bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-[16px] font-[600]">Request Change</h3>
                  <p className="text-[12px] text-slate-500">PO: {showRequestChangeModal.poId}</p>
                </div>
                <button onClick={()=>setShowRequestChangeModal(null)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-[12px] text-slate-400 mb-1.5 block">Change Type</label>
                  <select className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none">
                    <option>Quantity adjustment</option>
                    <option>Delivery date change</option>
                    <option>Quality specification</option>
                    <option>Packaging requirement</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-[12px] text-slate-400 mb-1.5 block">Details</label>
                  <textarea placeholder="Describe the requested change..." className="w-full h-28 p-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50 resize-none" defaultValue="We need to adjust the delivery schedule by 5 days due to revised retail launch date. Please confirm if this is feasible." />
                </div>
                <div className="flex gap-2">
                  <button onClick={()=>setShowRequestChangeModal(null)} className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-[13px]">Cancel</button>
                  <button onClick={()=>{addToast('success', `Change request submitted for ${showRequestChangeModal.poId}`); setShowRequestChangeModal(null);}} className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-medium transition text-[13px]">Submit Request</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <AnimatePresence>
        {showConfirmDialog?.open && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[70] grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setShowConfirmDialog(null)}>
            <motion.div initial={{scale:0.95}} animate={{scale:1}} exit={{scale:0.95}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-md bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 grid place-items-center"><AlertTriangle className="w-5 h-5 text-amber-500" /></div>
                <div>
                  <h3 className="text-[16px] font-[600]">{showConfirmDialog.title}</h3>
                  <p className="text-[13px] text-slate-500">{showConfirmDialog.message}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={()=>setShowConfirmDialog(null)} className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-[13px]">Cancel</button>
                <button onClick={()=>{ showConfirmDialog.onConfirm(); setShowConfirmDialog(null); }} className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-medium transition text-[13px]">Confirm</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lab Dip Detail Modal */}
      <AnimatePresence>
        {selectedLabDip && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setSelectedLabDip(null)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-lg bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl ${selectedLabDip.status==='approved'?'bg-emerald-500/10 border-emerald-500/20':'bg-amber-500/10 border-amber-500/20'} border grid place-items-center`}>
                    <Droplets className={`w-4 h-4 ${selectedLabDip.status==='approved'?'text-emerald-500':'text-amber-500'}`} />
                  </div>
                  <div>
                    <div className="text-[13px] font-medium">Lab Dip {selectedLabDip.id}</div>
                    <div className="text-[11px] text-slate-500">{selectedLabDip.color} • Pantone {selectedLabDip.pantone}</div>
                  </div>
                </div>
                <button onClick={()=>setSelectedLabDip(null)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[{l:'Fabric',v:selectedLabDip.fabric},{l:'Batch',v:selectedLabDip.batch},{l:'Dye Lot',v:selectedLabDip.dyeLot}].map(i=> <div key={i.l} className="p-3 rounded-xl bg-white/5 border border-white/5"><div className="text-[11px] text-slate-500 mb-1">{i.l}</div><div className="text-[13px] font-medium">{i.v}</div></div>)}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[{l:'Submitted By',v:selectedLabDip.submittedBy},{l:'Submitted',v:selectedLabDip.submittedAt},{l:'Reviewed By',v:selectedLabDip.reviewedBy||'Pending'},{l:'Reviewed',v:selectedLabDip.reviewedAt||'—'}].map(i=> <div key={i.l} className="p-3 rounded-xl bg-white/[0.02] border border-white/5"><div className="text-[11px] text-slate-500 mb-1">{i.l}</div><div className="text-[13px]">{i.v}</div></div>)}
                </div>
                <div>
                  <div className="text-[12px] text-slate-400 mb-2">Comments</div>
                  <div className="space-y-2">
                    {selectedLabDip.comments.map((c, i) => (
                      <div key={i} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-[12px] text-slate-300">{c}</div>
                    ))}
                    {selectedLabDip.comments.length === 0 && <div className="text-[12px] text-slate-500 italic">No comments yet</div>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={()=>{addToast('success', 'Lab dip approved'); setSelectedLabDip(null);}} className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-[13px] font-medium">Approve</button>
                  <button onClick={()=>{addToast('warning', 'Revision requested - feedback sent to supplier'); setSelectedLabDip(null);}} className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[13px]">Request Revision</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sample Detail Modal */}
      <AnimatePresence>
        {selectedSample && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setSelectedSample(null)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-lg bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl ${selectedSample.status==='approved'?'bg-emerald-500/10 border-emerald-500/20':selectedSample.status==='conditional'?'bg-amber-500/10 border-amber-500/20':'bg-sky-500/10 border-sky-500/20'} border grid place-items-center`}>
                    <Shirt className={`w-4 h-4 ${selectedSample.status==='approved'?'text-emerald-500':selectedSample.status==='conditional'?'text-amber-500':'text-sky-500'}`} />
                  </div>
                  <div>
                    <div className="text-[13px] font-medium">{selectedSample.type.replace('_', ' ').toUpperCase()} Sample</div>
                    <div className="text-[11px] text-slate-500">{selectedSample.id} • {selectedSample.poId}</div>
                  </div>
                </div>
                <button onClick={()=>setSelectedSample(null)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[{l:'Quantity',v:selectedSample.qty},{l:'Size',v:selectedSample.size||'N/A'},{l:'Due Date',v:selectedSample.dueDate}].map(i=> <div key={i.l} className="p-3 rounded-xl bg-white/5 border border-white/5"><div className="text-[11px] text-slate-500 mb-1">{i.l}</div><div className="text-[13px] font-medium">{i.v}</div></div>)}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[{l:'Submitted By',v:selectedSample.submittedBy},{l:'Submitted',v:selectedSample.submittedAt},{l:'Reviewed By',v:selectedSample.reviewedBy||'Pending'},{l:'Reviewed',v:selectedSample.reviewedAt||'—'}].map(i=> <div key={i.l} className="p-3 rounded-xl bg-white/[0.02] border border-white/5"><div className="text-[11px] text-slate-500 mb-1">{i.l}</div><div className="text-[13px]">{i.v}</div></div>)}
                </div>
                <div>
                  <div className="text-[12px] text-slate-400 mb-2">Comments</div>
                  <div className="space-y-2">
                    {selectedSample.comments.map((c, i) => (
                      <div key={i} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-[12px] text-slate-300">{c}</div>
                    ))}
                    {selectedSample.comments.length === 0 && <div className="text-[12px] text-slate-500 italic">No comments yet</div>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={()=>{addToast('success', 'Sample approved - production authorized'); setSelectedSample(null);}} className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-[13px] font-medium">Approve</button>
                  <button onClick={()=>{addToast('warning', 'Conditional approval - minor corrections required'); setSelectedSample(null);}} className="flex-1 py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-xl text-[13px]">Conditional</button>
                  <button onClick={()=>{addToast('error', 'Sample rejected - new submission required'); setSelectedSample(null);}} className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[13px]">Reject</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Invoice Detail Modal */}
      <AnimatePresence>
        {selectedInvoice && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setSelectedInvoice(null)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-lg bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl ${selectedInvoice.status==='paid'?'bg-emerald-500/10 border-emerald-500/20':selectedInvoice.status==='overdue'?'bg-red-500/10 border-red-500/20':'bg-sky-500/10 border-sky-500/20'} border grid place-items-center`}>
                    <FileText className={`w-4 h-4 ${selectedInvoice.status==='paid'?'text-emerald-500':selectedInvoice.status==='overdue'?'text-red-500':'text-sky-500'}`} />
                  </div>
                  <div>
                    <div className="text-[13px] font-medium">{selectedInvoice.invoiceNumber}</div>
                    <div className="text-[11px] text-slate-500">{selectedInvoice.poId}</div>
                  </div>
                </div>
                <button onClick={()=>setSelectedInvoice(null)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {[{l:'Supplier',v:selectedInvoice.supplier},{l:'Amount',v:`$${(selectedInvoice.amount ?? 0).toLocaleString()} ${selectedInvoice.currency}`},{l:'Issued',v:selectedInvoice.issueDate},{l:'Due',v:selectedInvoice.dueDate}].map(i=> <div key={i.l} className="p-3 rounded-xl bg-white/5 border border-white/5"><div className="text-[11px] text-slate-500 mb-1">{i.l}</div><div className="text-[13px] font-medium">{i.v}</div></div>)}
                </div>
                <div>
                  <div className="text-[12px] text-slate-400 mb-2">Line Items</div>
                  <div className="space-y-2">
                    {selectedInvoice.items.map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <div className="text-[12px]">{item.description}</div>
                        <div className="text-[12px] font-mono">${(item.total ?? 0).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-slate-400 mb-2">Payment Milestones</div>
                  <div className="space-y-2">
                    {selectedInvoice.milestones.map((m, i) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${m.status==='paid'?'bg-emerald-500':m.status==='sent'?'bg-sky-500':'bg-white/10'}`} />
                          <span className="text-[12px]">{m.stage}</span>
                        </div>
                        <div className="text-[12px] font-mono">{m.percent}% • ${(m.amount ?? 0).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  {selectedInvoice.status === 'sent' && <button onClick={()=>{addToast('success', `Payment processed for ${selectedInvoice.id}`); setSelectedInvoice(null);}} className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[13px] font-medium">Pay Invoice</button>}
                  {selectedInvoice.status === 'overdue' && <button onClick={()=>{addToast('warning', `Reminder sent for ${selectedInvoice.id}`); setSelectedInvoice(null);}} className="flex-1 py-2.5 bg-red-500 hover:bg-red-400 text-black rounded-xl text-[13px] font-medium">Send Reminder</button>}
                  {selectedInvoice.status === 'paid' && <button onClick={()=>window.print()} className="flex-1 py-2.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-[13px] font-medium">View Receipt</button>}
                  <button onClick={()=>window.print()} className="px-3 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[13px] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> Print
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Document Uploader Modal */}
      <AnimatePresence>
        {showDocUploader && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setShowDocUploader(false)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-2xl bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
              <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-amber-500" />
                  <h2 className="text-[17px] font-[600]">Document Manager</h2>
                </div>
                <button onClick={()=>setShowDocUploader(false)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="flex gap-2">
                  {['all', 'cert', 'audit', 'dpp', 'tech_pack', 'lab_dip', 'sample', 'invoice'].map(t => (
                    <button key={t} onClick={()=>setDocFilterType(t)} className={`px-2.5 py-1 rounded-lg text-[10px] border transition ${docFilterType===t?'bg-white text-black border-white':'bg-white/5 border-white/10 text-slate-400'}`}>
                      {t.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <div className="border-2 border-dashed border-white/10 rounded-xl p-8 text-center hover:border-white/20 transition cursor-pointer relative" onClick={()=>document.getElementById('doc-upload')?.click()}>
                  <input id="doc-upload" type="file" accept=".pdf,.jpg,.png,.docx" className="hidden" onChange={e=>{ const f=e.target.files?.[0]; if(f) addToast('success', `Document uploaded: ${f.name} (${((f.size/1024) ?? 0).toFixed(0)} KB)`); }} />
                  <Paperclip className="w-6 h-6 mx-auto mb-2 text-slate-600" />
                  <div className="text-[13px] text-slate-400">Drop files or click to upload</div>
                  <div className="text-[11px] text-slate-600 mt-1">PDF, JPG, PNG, DOCX up to 50MB</div>
                </div>
                <div className="space-y-2">
                  {mockDocuments.filter(d => docFilterType==='all' || d.type===docFilterType).map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/10 transition">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${doc.status==='valid'?'bg-emerald-500/10':'bg-amber-500/10'}`}>
                          <FileText className={`w-4 h-4 ${doc.status==='valid'?'text-emerald-500':'text-amber-500'}`} />
                        </div>
                        <div>
                          <div className="text-[12px] font-medium">{doc.name}</div>
                          <div className="text-[10px] text-slate-500">{doc.type.replace('_', ' ')} • {doc.uploadedBy} • {doc.uploadedAt} {doc.expiryDate && `• Expires ${doc.expiryDate}`}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] ${doc.status==='valid'?'bg-emerald-500/10 text-emerald-400':'bg-amber-500/10 text-amber-400'}`}>{doc.status}</span>
                        <button onClick={()=>addToast('info', `Document preview: ${doc.name}`)} className="w-7 h-7 grid place-items-center hover:bg-white/5 rounded-lg"><Eye className="w-3.5 h-3.5 text-slate-500" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notification Center */}
      <AnimatePresence>
        {showNotifications && (
          <motion.div initial={{x:400, opacity:0}} animate={{x:0, opacity:1}} exit={{x:400, opacity:0}} transition={{type:'spring', damping:25}} className="fixed right-0 top-14 bottom-0 w-[400px] z-40 bg-[#0B0B0F]/95 backdrop-blur-2xl border-l border-white/10 shadow-2xl flex flex-col">
            <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between shrink-0">
              <div>
                <div className="text-[15px] font-[600]">Notifications</div>
                <div className="text-[11px] text-slate-500">{mockNotifications.filter(n=>!n.read).length} unread</div>
              </div>
              <div className="flex gap-2">
                <button onClick={()=>setNotifFilter(notifFilter==='all'?'unread':'all')} className={`px-2.5 py-1 rounded-lg text-[11px] border transition ${notifFilter==='unread'?'bg-white text-black border-white':'bg-white/5 border-white/10 text-slate-400'}`}>
                  Unread
                </button>
                <button onClick={()=>setShowNotifications(false)} className="w-7 h-7 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-3.5 h-3.5 text-slate-500" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {mockNotifications.filter(n => notifFilter==='all' || !n.read).map(notif => (
                <div key={notif.id} className={`p-3 rounded-xl border transition cursor-pointer ${notif.read?'bg-white/[0.01] border-white/5':'bg-white/[0.03] border-white/10'}`} onClick={()=>{
                  notif.read=true;
                  if (notif.type==='order') { setRole('buyer'); setBuyerView('orders'); }
                  if (notif.type==='rfq') { setRole('buyer'); setBuyerView('orders'); }
                  if (notif.type==='sample') { setRole('buyer'); setBuyerView('lab-samples'); }
                  if (notif.type==='payment') { setRole('buyer'); setBuyerView('finance'); }
                  if (notif.type==='dpp') { setRole('buyer'); setBuyerView('dpp-vault'); }
                  if (notif.type==='compliance') { setRole('buyer'); setBuyerView('suppliers'); }
                  setShowNotifications(false);
                }}>
                  <div className="flex items-start gap-2.5">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${notif.severity==='error'?'bg-red-500/10':notif.severity==='warning'?'bg-amber-500/10':notif.severity==='success'?'bg-emerald-500/10':'bg-sky-500/10'}`}>
                      {notif.severity==='error'?<AlertTriangle className="w-4 h-4 text-red-500" />:notif.severity==='warning'?<AlertTriangle className="w-4 h-4 text-amber-500" />:notif.severity==='success'?<CheckCircle2 className="w-4 h-4 text-emerald-500" />:<Bell className="w-4 h-4 text-sky-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-medium">{notif.title}</span>
                        {!notif.read && <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{notif.message}</div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-[10px] text-slate-500">{notif.createdAt}</span>
                        <span className="text-[10px] text-slate-500">•</span>
                        <span className="text-[10px] text-slate-500">{notif.actor}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-4 py-3 border-t border-white/5 shrink-0">
              <button onClick={()=>{addToast('success', 'All notifications marked as read'); setShowNotifications(false);}} className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[12px] text-slate-400 transition">
                Mark all as read
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettingsModal && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/80 backdrop-blur-xl" onClick={()=>setShowSettingsModal(false)}>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} onClick={(e: React.MouseEvent)=>e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <Settings className="w-5 h-5 text-amber-500" />
                  <h2 className="text-[17px] font-[600]">Settings & Profile</h2>
                </div>
                <button onClick={()=>setShowSettingsModal(false)} className="w-8 h-8 grid place-items-center hover:bg-white/5 rounded-lg"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[12px] text-slate-400 mb-1.5 block">Company Name</label>
                    <input value={userSettings.companyName} onChange={e=>setUserSettings({...userSettings, companyName: e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50" />
                  </div>
                  <div>
                    <label className="text-[12px] text-slate-400 mb-1.5 block">Email</label>
                    <input value={userSettings.email} onChange={e=>setUserSettings({...userSettings, email: e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50" />
                  </div>
                  <div>
                    <label className="text-[12px] text-slate-400 mb-1.5 block">Timezone</label>
                    <select value={userSettings.timezone} onChange={e=>setUserSettings({...userSettings, timezone: e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50">
                      <option>America/Los_Angeles</option><option>America/New_York</option><option>Europe/London</option><option>Europe/Paris</option><option>Asia/Dhaka</option><option>Asia/Ho_Chi_Minh</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[12px] text-slate-400 mb-1.5 block">Currency</label>
                    <select value={userSettings.currency} onChange={e=>setUserSettings({...userSettings, currency: e.target.value})} className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[14px] outline-none focus:border-amber-500/50">
                      <option>USD</option><option>EUR</option><option>GBP</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                    <div>
                      <div className="text-[13px] font-medium">Push Notifications</div>
                      <div className="text-[11px] text-slate-500">Receive real-time alerts on orders, samples, and compliance</div>
                    </div>
                    <button onClick={()=>setUserSettings({...userSettings, notifications: !userSettings.notifications})} className={`w-10 h-6 rounded-full transition relative ${userSettings.notifications?'bg-amber-500':'bg-white/10'}`}>
                      <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition ${userSettings.notifications?'left-5':'left-1'}`} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                    <div>
                      <div className="text-[13px] font-medium">Email Alerts</div>
                      <div className="text-[11px] text-slate-500">Daily digest and critical alerts via email</div>
                    </div>
                    <button onClick={()=>setUserSettings({...userSettings, emailAlerts: !userSettings.emailAlerts})} className={`w-10 h-6 rounded-full transition relative ${userSettings.emailAlerts?'bg-amber-500':'bg-white/10'}`}>
                      <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition ${userSettings.emailAlerts?'left-5':'left-1'}`} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                    <div>
                      <div className="text-[13px] font-medium">Two-Factor Authentication</div>
                      <div className="text-[11px] text-slate-500">Require OTP for sensitive actions</div>
                    </div>
                    <button onClick={()=>setUserSettings({...userSettings, twoFactor: !userSettings.twoFactor})} className={`w-10 h-6 rounded-full transition relative ${userSettings.twoFactor?'bg-amber-500':'bg-white/10'}`}>
                      <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition ${userSettings.twoFactor?'left-5':'left-1'}`} />
                    </button>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                  <div className="text-[12px] text-slate-400 mb-1.5">API Key</div>
                  <div className="flex gap-2">
                    <input value={userSettings.apiKey} readOnly className="flex-1 h-10 px-3 bg-white/5 border border-white/10 rounded-xl text-[12px] font-mono text-slate-400 outline-none" />
                    <button onClick={()=>{addToast('success', 'New API key generated'); setUserSettings({...userSettings, apiKey: 'tg_live_' + Math.random().toString(36).slice(2, 10)});}} className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[12px]">Regenerate</button>
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between shrink-0">
                <button onClick={()=>setShowSettingsModal(false)} className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[13px]">Cancel</button>
                <button onClick={()=>{setShowSettingsModal(false); addToast('success', 'Settings saved successfully');}} className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-[13px] font-medium">Save Changes</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


      {/* Factory Profile Modal */}
      <AnimatePresence>
        {selectedFactoryProfile && (
          <FactoryProfileModal
            factoryId={selectedFactoryProfile}
            factoryFallback={mockFactories.find(f => f.id === selectedFactoryProfile) as any}
            onClose={() => setSelectedFactoryProfile(null)}
            onNavigateToFactory={(id) => setSelectedFactoryProfile(id)}
            allFactoryIds={mockFactories.map(f => f.id)}
          />
        )}
      </AnimatePresence>

      {/* Mobile Copilot Toggle */}
      <button onClick={()=>setShowCopilot(!showCopilot)} className="xl:hidden fixed bottom-4 right-4 w-12 h-12 bg-amber-500 hover:bg-amber-400 text-black rounded-full shadow-xl grid place-items-center z-30 transition"><Sparkles className="w-5 h-5" /></button>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fragment+Mono:ital@0;1&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&display=swap');
        * { font-variant-ligatures: common-ligatures; }
        html { scrollbar-width: thin; scrollbar-color: #27272a transparent; }
        body { font-family: 'Instrument Sans', system-ui, -apple-system, sans-serif; background: #050507; color: white; -webkit-font-smoothing: antialiased; }
        .font-mono { font-family: 'Fragment Mono', ui-monospace, monospace; }

        /* ===== LIGHT THEME — Clean 2026 Startup Style ===== */
        [data-theme="light"] body { background: #ffffff !important; color: #111827 !important; }
        [data-theme="light"] html { scrollbar-color: #d1d5db transparent; }

        /* Main dark backgrounds → white */
        [data-theme="light"] .bg-\[\#050507\] { background-color: #ffffff !important; }
        [data-theme="light"] .bg-\[\#0B0B0F\] { background-color: #ffffff !important; box-shadow: 0 1px 3px rgba(0,0,0,0.04) !important; }
        [data-theme="light"] .bg-slate-900 { background-color: #ffffff !important; }
        [data-theme="light"] .bg-slate-950 { background-color: #ffffff !important; }
        [data-theme="light"] .bg-black\/50 { background-color: rgba(255,255,255,0.85) !important; backdrop-filter: blur(12px) !important; }
        [data-theme="light"] .bg-black\/80 { background-color: rgba(241,245,249,0.92) !important; }
        [data-theme="light"] .bg-black\/90 { background-color: rgba(241,245,249,0.95) !important; }

        /* Subtle dark backgrounds → light gray */
        [data-theme="light"] .bg-white\/5 { background-color: #f5f6f8 !important; }
        [data-theme="light"] .bg-white\/10 { background-color: #eef0f4 !important; }
        [data-theme="light"] .bg-white\/15 { background-color: #e8eaef !important; }
        [data-theme="light"] .bg-white\/20 { background-color: #e2e5eb !important; }
        [data-theme="light"] .bg-white\/\[0\.02\] { background-color: #f9fafb !important; }
        [data-theme="light"] .bg-white\/\[0\.03\] { background-color: #f5f6f8 !important; }
        [data-theme="light"] .bg-white\/\[0\.04\] { background-color: #f0f1f5 !important; }
        [data-theme="light"] .hover\:bg-white\/5:hover { background-color: #eef0f4 !important; }
        [data-theme="light"] .hover\:bg-white\/10:hover { background-color: #e2e5eb !important; }
        [data-theme="light"] .hover\:bg-white\/\[0\.02\]:hover { background-color: #f0f1f5 !important; }
        [data-theme="light"] .bg-black\/50 { background-color: rgba(255,255,255,0.9) !important; }

        /* Text colors */
        [data-theme="light"] .text-white { color: #111827 !important; }
        [data-theme="light"] .text-slate-200 { color: #4b5563 !important; }
        [data-theme="light"] .text-slate-300 { color: #4b5563 !important; }
        [data-theme="light"] .text-slate-400 { color: #6b7280 !important; }
        [data-theme="light"] .text-slate-500 { color: #6b7280 !important; }
        [data-theme="light"] .text-slate-600 { color: #9ca3af !important; }
        [data-theme="light"] .text-slate-700 { color: #9ca3af !important; }
        [data-theme="light"] .placeholder\:text-slate-600::placeholder { color: #9ca3af !important; }

        /* Border colors */
        [data-theme="light"] .border-white\/5 { border-color: #e5e7eb !important; }
        [data-theme="light"] .border-white\/10 { border-color: #e5e7eb !important; }
        [data-theme="light"] .border-white\/15 { border-color: #d1d5db !important; }
        [data-theme="light"] .border-white\/20 { border-color: #d1d5db !important; }
        [data-theme="light"] .border-white\/25 { border-color: #d1d5db !important; }
        [data-theme="light"] .border-white\/30 { border-color: #cbd5e1 !important; }
        [data-theme="light"] .border-slate-800 { border-color: #e5e7eb !important; }
        [data-theme="light"] .hover\:border-white\/10:hover { border-color: #d1d5db !important; }
        [data-theme="light"] .hover\:border-white\/15:hover { border-color: #d1d5db !important; }
        [data-theme="light"] .hover\:border-white\/20:hover { border-color: #9ca3af !important; }
        [data-theme="light"] .hover\:border-amber-500\/20:hover { border-color: #f59e0b !important; }
        [data-theme="light"] .hover\:border-emerald-500\/50:hover { border-color: #10b981 !important; }
        [data-theme="light"] .hover\:border-sky-500\/50:hover { border-color: #0ea5e9 !important; }
        [data-theme="light"] .hover\:border-red-500\/50:hover { border-color: #ef4444 !important; }
        [data-theme="light"] .hover\:border-violet-500\/50:hover { border-color: #8b5cf6 !important; }
        [data-theme="light"] .focus\:border-amber-500\/50:focus { border-color: #f59e0b !important; }

        /* Gradient overlays (used on images) */
        [data-theme="light"] .from-slate-950 { --tw-gradient-from: #ffffff !important; }
        [data-theme="light"] .via-slate-950\/60 { --tw-gradient-to: rgba(255,255,255,0) !important; --tw-gradient-stops: var(--tw-gradient-from), rgba(255,255,255,0.6) !important; }
        [data-theme="light"] .to-slate-950 { --tw-gradient-to: #ffffff !important; }
        [data-theme="light"] .from-slate-950\/60 { --tw-gradient-from: rgba(255,255,255,0.6) !important; }
        [data-theme="light"] .to-transparent { --tw-gradient-to: transparent !important; }

        /* Dividers */
        [data-theme="light"] .divide-white\/\[0\.03\] > :not([hidden]) ~ :not([hidden]) { border-color: #f0f1f5 !important; }
        [data-theme="light"] .divide-white\/5 > :not([hidden]) ~ :not([hidden]) { border-color: #e5e7eb !important; }
        [data-theme="light"] .divide-white\/10 > :not([hidden]) ~ :not([hidden]) { border-color: #e5e7eb !important; }

        /* Input / form elements */
        [data-theme="light"] .bg-white\/5 { background-color: #f5f6f8 !important; }
        [data-theme="light"] input, [data-theme="light"] textarea, [data-theme="light"] select { color: #111827 !important; }
        [data-theme="light"] input::placeholder, [data-theme="light"] textarea::placeholder { color: #9ca3af !important; }

        /* Mobile menu hamburger */
        [data-theme="light"] .bg-white.rounded-full { background-color: #111827 !important; }

        /* Chart/grid lines */
        [data-theme="light"] .stroke-white\/10 { stroke: #e5e7eb !important; }
        [data-theme="light"] .stroke-white\/20 { stroke: #d1d5db !important; }
      `}</style>
    </div>
  );
}
