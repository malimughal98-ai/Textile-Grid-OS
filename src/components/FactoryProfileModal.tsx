import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Factory, X, MapPin, Globe, Phone, Mail, Users, Shield, Award,
  CheckCircle2, AlertTriangle, Clock, Leaf, GitBranch, Star,
  Building2, Wrench, ExternalLink, Share2, Printer, ChevronDown, ChevronUp,
  Layers, Shirt, Truck, QrCode, Target, Flag, CreditCard, Landmark,
  Receipt, Gauge, Cpu, Sparkles, BarChart3
} from 'lucide-react';
import type { FactoryProfile } from '../data/factoryProfiles';
import { getFactoryProfile, generateFactoryProfile } from '../data/factoryProfiles';
import { formatCurrency, formatCurrencyCompact } from '../lib/costCalculator';

interface FactoryProfileModalProps {
  factoryId: string;
  factoryFallback?: any;
  onClose: () => void;
  onNavigateToFactory?: (id: string) => void;
  allFactoryIds: string[];
}

export default function FactoryProfileModal({ factoryId, factoryFallback, onClose, onNavigateToFactory, allFactoryIds }: FactoryProfileModalProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const profile = getFactoryProfile(factoryId) || (factoryFallback ? generateFactoryProfile(factoryFallback) : undefined);
  if (!profile) return null;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'production', label: 'Production', icon: Wrench },
    { id: 'compliance', label: 'Compliance', icon: Shield },
    { id: 'environmental', label: 'Environmental', icon: Leaf },
    { id: 'social', label: 'Social', icon: Users },
    { id: 'supplychain', label: 'Supply Chain', icon: GitBranch },
    { id: 'customers', label: 'Customers', icon: Star },
    { id: 'dpp', label: 'DPP', icon: QrCode },
    { id: 'trade', label: 'Trade', icon: Truck },
    { id: 'financial', label: 'Financial', icon: CreditCard },
  ];

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const SectionHeader = ({ title, icon: Icon, count, children }: { title: string; icon: any; count?: number; children: React.ReactNode }) => (
    <div className="mb-3">
      <button onClick={() => toggleSection(title)} className="flex items-center justify-between w-full p-2.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 transition">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-slate-400" />
          <span className="text-[13px] font-medium text-slate-200">{title}</span>
          {count !== undefined && <span className="px-1.5 py-0.5 bg-white/5 rounded text-[10px] text-slate-500">{count}</span>}
        </div>
        {expandedSection === title ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
      </button>
      <AnimatePresence>
        {expandedSection === title && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <div className="pt-2 pb-1 px-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const DataRow = ({ label, value, important }: { label: string; value: string | number; important?: boolean }) => (
    <div className={`flex justify-between items-center py-1.5 px-2 rounded-lg ${important ? 'bg-white/[0.02]' : ''}`}>
      <span className="text-[11px] text-slate-500">{label}</span>
      <span className={`text-[11px] ${important ? 'text-white font-medium' : 'text-slate-300'}`}>{value}</span>
    </div>
  );

  const Badge = ({ color, children }: { color: string; children: React.ReactNode }) => (
    <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${color === 'green' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : color === 'amber' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : color === 'red' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-white/5 text-slate-400 border-white/10'}`}>{children}</span>
  );

  const renderOverview = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-start gap-3 mb-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${profile.status === 'green' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-amber-500/10 border-amber-500/20'}`}>
            <Factory className={`w-6 h-6 ${profile.status === 'green' ? 'text-emerald-500' : 'text-amber-500'}`} />
          </div>
          <div className="flex-1">
            <div className="text-[15px] font-[600] mb-0.5">{profile.name}</div>
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{profile.city}, {profile.country}</span>
              <span>•</span>
              <span>{(profile.workersTotal ?? 0).toLocaleString()} workers</span>
              <span>•</span>
              <span>{profile.facilityType}</span>
            </div>
          </div>
          <div className="flex gap-1.5">
            <Badge color={profile.status === 'green' ? 'green' : 'amber'}>{profile.status === 'green' ? 'Compliant' : 'Conditional'}</Badge>
            <Badge color="green">{(profile.complianceScore ?? 0).toLocaleString()} Score</Badge>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Workers</div>
            <div className="text-[14px] font-mono font-[600]">{(profile.workersTotal ?? 0).toLocaleString()}</div>
            <div className="text-[9px] text-slate-600">{(profile.workersFemale ?? 0).toLocaleString()}F / {(profile.workersMale ?? 0).toLocaleString()}M</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Capacity</div>
            <div className="text-[14px] font-mono font-[600]">{(profile.monthlyCapacity ?? 0).toLocaleString()}</div>
            <div className="text-[9px] text-slate-600">units/mo</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Utilization</div>
            <div className="text-[14px] font-mono font-[600]">{profile.utilizationRate}%</div>
            <div className="text-[9px] text-slate-600">{(profile.annualCapacity ?? 0).toLocaleString()} annual</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Lines</div>
            <div className="text-[14px] font-mono font-[600]">{(profile.productionLines ?? 0).toLocaleString()}</div>
            <div className="text-[9px] text-slate-600">{(profile.shiftsPerDay ?? 0).toLocaleString()} shifts/day</div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <DataRow label="Founded" value={profile.foundedYear} />
        <DataRow label="Ownership" value={profile.ownershipType} />
        <DataRow label="Parent Group" value={profile.parentGroup || 'Independent'} />
        <DataRow label="Facility Type" value={profile.facilityType} />
        <DataRow label="Subcontractor" value={profile.isSubcontractor ? 'Yes' : 'No'} />
        <DataRow label="Contact" value={profile.primaryContact?.name || 'N/A'} important />
        <DataRow label="Phone" value={profile.phone} />
        <DataRow label="Email" value={profile.email} />
      </div>
    </div>
  );

  const renderCompliance = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Compliance Score</h3>
          <Badge color={profile.complianceScore >= 85 ? 'green' : profile.complianceScore >= 70 ? 'amber' : 'red'}>{profile.complianceScore} / 100</Badge>
        </div>
        <div className="grid grid-cols-3 gap-2 mb-3">
          {[
            { l: 'Labor', v: profile.complianceScore },
            { l: 'Environment', v: profile.complianceScore - 5 },
            { l: 'Health & Safety', v: profile.complianceScore - 3 },
            { l: 'Ethics', v: profile.complianceScore + 2 },
            { l: 'Management', v: profile.complianceScore - 8 },
            { l: 'Traceability', v: profile.complianceScore - 2 },
          ].map(s => (
            <div key={s.l} className="p-2 rounded-lg bg-white/[0.02]">
              <div className="text-[10px] text-slate-500">{s.l}</div>
              <div className={`text-[13px] font-mono ${s.v >= 85 ? 'text-emerald-400' : s.v >= 70 ? 'text-amber-400' : 'text-red-400'}`}>{s.v}</div>
            </div>
          ))}
        </div>
        <DataRow label="Last Audit" value={profile.lastAuditDate} important />
        <DataRow label="Next Audit" value={profile.nextAuditDate} />
        <DataRow label="Auditor" value={profile.auditorName} />
        <DataRow label="Risk Level" value={profile.riskLevel} important />
      </div>
      <SectionHeader title="Certifications" icon={Award} count={profile.certifications?.length ?? 0}>
        <div className="space-y-1">
          {(profile.certifications || []).map((cert, i) => (
            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-[11px] text-slate-300">{cert.name}</span>
              </div>
              <span className="text-[10px] text-slate-500">{cert.status}</span>
            </div>
          ))}
        </div>
      </SectionHeader>
      <SectionHeader title="Non-Conformities" icon={AlertTriangle} count={profile.nonConformities?.length ?? 0}>
        <div className="space-y-1">
          {(profile.nonConformities || []).map((nc, i) => (
            <div key={i} className="p-2 rounded-lg bg-red-500/5 border border-red-500/10">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-red-300">{nc.category}</span>
                <Badge color={nc.severity === 'critical' ? 'red' : 'amber'}>{nc.severity}</Badge>
              </div>
              <div className="text-[10px] text-slate-500">{nc.description}</div>
            </div>
          ))}
        </div>
      </SectionHeader>
    </div>
  );

  const renderSupplyChain = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <h3 className="text-[13px] font-medium mb-3">Supply Chain Relationships</h3>
        <div className="space-y-2">
          {(profile.supplyChain?.tier2Suppliers || []).map((s, i) => (
            <div key={i} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-3.5 h-3.5 text-sky-400" />
                  <span className="text-[12px] font-medium">{s.name}</span>
                </div>
                <Badge color="sky">Tier 2</Badge>
              </div>
              <div className="text-[10px] text-slate-500 mt-1">{s.type} • {(s.share ?? 0).toLocaleString()}% share</div>
            </div>
          ))}
          {(profile.supplyChain?.tier3Suppliers || []).map((s, i) => (
            <div key={i} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-3.5 h-3.5 text-violet-400" />
                  <span className="text-[12px] font-medium">{s.name}</span>
                </div>
                <Badge color="violet">Tier 3</Badge>
              </div>
              <div className="text-[10px] text-slate-500 mt-1">{s.type} • {(s.share ?? 0).toLocaleString()}% share</div>
            </div>
          ))}
          {(profile.supplyChain?.tier4Suppliers || []).map((s, i) => (
            <div key={i} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[12px] font-medium">{s.name}</span>
                </div>
                <Badge color="green">Tier 4</Badge>
              </div>
              <div className="text-[10px] text-slate-500 mt-1">{s.type} • {(s.share ?? 0).toLocaleString()}% share</div>
            </div>
          ))}
        </div>
      </div>
      <SectionHeader title="Sub-contractors" icon={Users} count={profile.supplyChain?.subContractors?.length ?? 0}>
        <div className="space-y-1">
          {(profile.supplyChain?.subContractors || []).map((sub, i) => (
            <div key={i} className="p-2 rounded-lg bg-white/[0.02]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium">{sub.name}</span>
                <Badge color="amber">{sub.type}</Badge>
              </div>
              <div className="text-[10px] text-slate-500">{sub.type} • Capacity: {(sub.capacity ?? 0).toLocaleString()} units • Oversight: {sub.oversight}</div>
            </div>
          ))}
        </div>
      </SectionHeader>
    </div>
  );

  const renderCustomers = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <h3 className="text-[13px] font-medium mb-3">Brand Customers</h3>
        <div className="space-y-2">
          {(profile.customers || []).map((customer, i) => (
            <div key={i} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Star className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[12px] font-medium">{customer.brandName}</span>
                </div>
                <Badge color={customer.status === 'active' ? 'green' : 'amber'}>{customer.status}</Badge>
              </div>
              <div className="text-[10px] text-slate-500 mb-1">{customer.productType} • {customer.relationship} relationship • {customer.years} years</div>
              <div className="text-[11px] text-slate-300">Volume: {(customer.volume ?? 0).toLocaleString()} {customer.volumeUnit}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderDPP = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Digital Product Passport</h3>
          <Badge color={profile.dpp?.status === 'active' ? 'green' : 'amber'}>{profile.dpp?.status || 'N/A'}</Badge>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">DPP ID</div>
            <div className="text-[12px] font-mono">{profile.dpp?.dppId || 'N/A'}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Completeness</div>
            <div className="text-[12px] font-mono">{(profile.dpp?.completeness ?? 0).toLocaleString()}%</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Data Points</div>
            <div className="text-[12px] font-mono">{(profile.dpp?.dataPoints ?? 0).toLocaleString()}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Last Updated</div>
            <div className="text-[12px]">{profile.dpp?.lastUpdated || 'N/A'}</div>
          </div>
        </div>
        <DataRow label="EPR Registered" value={profile.dpp?.eprRegistered ? 'Yes' : 'No'} important />
        <DataRow label="EPR Number" value={profile.dpp?.eprNumber || 'N/A'} />
        <DataRow label="Blockchain Verified" value={profile.dpp?.blockchainVerified ? 'Yes' : 'No'} important />
        <DataRow label="ESPR Compliant" value={profile.dpp?.esprCompliant ? 'Yes' : 'No'} important />
      </div>
      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="text-[10px] text-slate-500 mb-2">QR Code</div>
        <div className="p-4 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center">
          <QrCode className="w-16 h-16 text-slate-500" />
        </div>
        <div className="text-[10px] text-slate-500 mt-2 text-center font-mono">{profile.dpp?.qrCode || 'N/A'}</div>
      </div>
    </div>
  );

  const renderTrade = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <h3 className="text-[13px] font-medium mb-3">Trade & Logistics</h3>
        <div className="grid grid-cols-2 gap-2">
          <DataRow label="Nearest Port" value={profile.trade?.nearestPort || 'N/A'} important />
          <DataRow label="Port Distance" value={`${(profile.trade?.portDistance ?? 0).toLocaleString()} km`} />
          <DataRow label="Container Type" value={profile.trade?.containerType || 'N/A'} />
          <DataRow label="Avg Load" value={`${(profile.trade?.avgContainerLoad ?? 0).toLocaleString()} kg`} />
          <DataRow label="Shipping to EU" value={`${(profile.trade?.shippingTimeEU ?? 0).toLocaleString()} days`} />
          <DataRow label="Shipping to UK" value={`${(profile.trade?.shippingTimeUK ?? 0).toLocaleString()} days`} />
          <DataRow label="Shipping to US" value={`${(profile.trade?.shippingTimeUS ?? 0).toLocaleString()} days`} />
          <DataRow label="Import Duty (EU)" value={`${(profile.trade?.importDutyEU ?? 0).toLocaleString()}%`} />
          <DataRow label="Import Duty (UK)" value={`${(profile.trade?.importDutyUK ?? 0).toLocaleString()}%`} />
          <DataRow label="Import Duty (US)" value={`${(profile.trade?.importDutyUS ?? 0).toLocaleString()}%`} />
        </div>
      </div>
      <SectionHeader title="Trade Agreements" icon={Flag} count={profile.trade?.tradeAgreements?.length ?? 0}>
        <div className="flex flex-wrap gap-1.5">
          {(profile.trade?.tradeAgreements || []).map((ta, i) => (
            <Badge key={i} color="sky">{ta}</Badge>
          ))}
        </div>
      </SectionHeader>
      <SectionHeader title="Export Markets" icon={Globe} count={profile.trade?.exportMarkets?.length ?? 0}>
        <div className="flex flex-wrap gap-1.5">
          {(profile.trade?.exportMarkets || []).map((m, i) => (
            <Badge key={i} color="green">{m}</Badge>
          ))}
        </div>
      </SectionHeader>
    </div>
  );

  const renderFinancial = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <h3 className="text-[13px] font-medium mb-3">Financial Overview</h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Revenue</div>
            <div className="text-[14px] font-mono font-[600]">{formatCurrencyCompact(profile.financial?.revenue ?? 0)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Credit Rating</div>
            <div className="text-[14px] font-mono font-[600]">{profile.financial?.creditRating || 'N/A'}</div>
          </div>
        </div>
        <div className="mt-3 space-y-1">
          <DataRow label="Tax ID" value={profile.financial?.taxId || 'N/A'} />
          <DataRow label="VAT Number" value={profile.financial?.vatNumber || 'N/A'} />
          <DataRow label="Registration" value={profile.financial?.registrationNumber || 'N/A'} />
        </div>
      </div>
      <SectionHeader title="Bank References" icon={Landmark} count={profile.financial?.bankReferences?.length ?? 0}>
        <div className="space-y-1">
          {(profile.financial?.bankReferences || []).map((bank, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.02]">
              <Landmark className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] text-slate-300">{bank}</span>
            </div>
          ))}
        </div>
      </SectionHeader>
    </div>
  );

  const renderProduction = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Production & Manufacturing</h3>
          <Badge color="blue">{(profile.productionLines ?? 0).toLocaleString()} Lines</Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Sewing Machines</div>
            <div className="text-[13px] font-mono">{(profile.sewingMachines ?? 0).toLocaleString()}</div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Cutting Tables</div>
            <div className="text-[13px] font-mono">{(profile.cuttingTables ?? 0).toLocaleString()}</div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Printing</div>
            <div className="text-[13px] font-mono">{(profile.printingMachines ?? 0).toLocaleString()}</div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Embroidery</div>
            <div className="text-[13px] font-mono">{(profile.embroideryHeads ?? 0).toLocaleString()}</div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Washing</div>
            <div className="text-[13px] font-mono">{(profile.washingMachines ?? 0).toLocaleString()}</div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Finishing</div>
            <div className="text-[13px] font-mono">{(profile.finishingMachines ?? 0).toLocaleString()}</div>
          </div>
        </div>
        <DataRow label="MOQ" value={`${(profile.moq ?? 0).toLocaleString()} ${profile.moqUnit}`} important />
        <DataRow label="Lead Time" value={`${profile.leadTimeDays} days`} />
        <DataRow label="Sample Lead Time" value={`${profile.sampleLeadTimeDays} days`} />
        <DataRow label="Sample Cost" value={`$${(profile.sampleCost ?? 0).toLocaleString()}`} />
      </div>
      <SectionHeader title="Machinery" icon={Cpu} count={profile.machinery?.length ?? 0}>
        <div className="space-y-1">
          {(profile.machinery || []).map((m, i) => (
            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
              <div className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-[11px] text-slate-300">{m.brand} {m.model}</span>
              </div>
              <div className="text-[10px] text-slate-500">{(m.count ?? 0).toLocaleString()} units • {m.status}</div>
            </div>
          ))}
        </div>
      </SectionHeader>
    </div>
  );

  const renderEnvironmental = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <h3 className="text-[13px] font-medium mb-3">Environmental Metrics</h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Water Usage/Unit</div>
            <div className="text-[14px] font-mono">{(profile.environmental?.waterUsagePerUnit ?? 0).toLocaleString()} L</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Recycled Water</div>
            <div className="text-[14px] font-mono">{(profile.environmental?.recycledWaterPercent ?? 0).toLocaleString()}%</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Energy/Unit</div>
            <div className="text-[14px] font-mono">{(profile.environmental?.energyPerUnit ?? 0).toLocaleString()} kWh</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Renewable Energy</div>
            <div className="text-[14px] font-mono">{(profile.environmental?.renewableEnergyPercent ?? 0).toLocaleString()}%</div>
          </div>
        </div>
        <div className="mt-3">
          <DataRow label="Carbon Footprint (Total)" value={`${(profile.environmental?.carbonFootprint?.total ?? 0).toLocaleString()} kg CO2e`} important />
          <DataRow label="Waste Recycled" value={`${(profile.environmental?.wasteRecycled ?? 0).toLocaleString()}%`} />
          <DataRow label="Waste to Landfill" value={`${(profile.environmental?.wasteLandfill ?? 0).toLocaleString()}%`} />
        </div>
      </div>
    </div>
  );

  const renderSocial = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <h3 className="text-[13px] font-medium mb-3">Social & Labor</h3>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Living Wage %</div>
            <div className="text-[14px] font-mono">{(profile.social?.livingWagePercentage ?? 0).toLocaleString()}%</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Avg Wage</div>
            <div className="text-[14px] font-mono">{(profile.social?.averageWage ?? 0).toLocaleString()} {profile.social?.wageCurrency}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Min Age</div>
            <div className="text-[14px] font-mono">{(profile.social?.minimumAge ?? 0).toLocaleString()}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Union Status</div>
            <div className="text-[14px] font-mono">{profile.social?.unionStatus || 'N/A'}</div>
          </div>
        </div>
        <DataRow label="Training Hours/Year" value={`${(profile.social?.trainingHours ?? 0).toLocaleString()}h`} important />
        <DataRow label="Turnover Rate" value={`${(profile.social?.turnoverRate ?? 0).toLocaleString()}%`} />
        <DataRow label="Absenteeism Rate" value={`${(profile.social?.absenteeismRate ?? 0).toLocaleString()}%`} />
        <DataRow label="Worker Satisfaction" value={`${(profile.social?.workerSatisfaction ?? 0).toLocaleString()}/10`} important />
      </div>
    </div>
  );

  const tabContent: Record<string, React.ReactNode> = {
    overview: renderOverview(),
    production: renderProduction(),
    compliance: renderCompliance(),
    environmental: renderEnvironmental(),
    social: renderSocial(),
    supplychain: renderSupplyChain(),
    customers: renderCustomers(),
    dpp: renderDPP(),
    trade: renderTrade(),
    financial: renderFinancial(),
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] grid place-items-center p-4 bg-black/90 backdrop-blur-2xl"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] bg-[#0B0B0F] border border-white/10 rounded-[20px] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-3 border-b border-white/5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${profile.status === 'green' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-amber-500/10 border-amber-500/20'}`}>
              <Factory className={`w-5 h-5 ${profile.status === 'green' ? 'text-emerald-500' : 'text-amber-500'}`} />
            </div>
            <div>
              <div className="text-[15px] font-[600]">{profile.name}</div>
              <div className="text-[11px] text-slate-500 flex items-center gap-2">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{profile.city}, {profile.country}</span>
                <span>•</span>
                <span>Tier {profile.tier}</span>
                <span>•</span>
                <span>{profile.facilityType}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => window.print()} className="p-2 hover:bg-white/5 rounded-lg transition"><Printer className="w-4 h-4 text-slate-500" /></button>
            <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4 text-slate-500" /></button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2 border-b border-white/5 shrink-0">
          <div className="flex gap-1 overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition whitespace-nowrap ${activeTab === tab.id ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {tabContent[activeTab]}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
