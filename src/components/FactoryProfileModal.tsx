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

interface BasicFactory {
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

interface FactoryProfileModalProps {
  factoryId: string;
  factoryFallback?: BasicFactory;
  onClose: () => void;
  onNavigateToFactory?: (id: string) => void;
  allFactories?: BasicFactory[];
}

export default function FactoryProfileModal({ factoryId, factoryFallback, onClose, onNavigateToFactory, allFactories = [] }: FactoryProfileModalProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  // Get profile: explicit data if available, otherwise generate from fallback
  const explicitProfile = getFactoryProfile(factoryId);
  const generatedProfile = factoryFallback ? generateFactoryProfile(factoryFallback as any) : undefined;
  const profile: FactoryProfile | undefined = explicitProfile || generatedProfile;

  if (!profile) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[70] grid place-items-center p-4 bg-black/90 backdrop-blur-2xl" onClick={onClose}>
        <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg bg-[#0B0B0F] border border-white/10 rounded-[20px] p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-4" />
          <h3 className="text-[16px] font-[600] mb-2">Profile Not Available</h3>
          <p className="text-[13px] text-slate-500 mb-6">Could not load factory profile for {factoryId}. Please try again.</p>
          <button onClick={onClose} className="px-4 py-2 bg-white/10 hover:bg-white/15 rounded-lg text-[13px]">Close</button>
        </motion.div>
      </motion.div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'production', label: 'Production', icon: Wrench },
    { id: 'compliance', label: 'Compliance', icon: Shield },
    { id: 'environmental', label: 'Environment', icon: Leaf },
    { id: 'social', label: 'Social', icon: Users },
    { id: 'supplychain', label: 'Supply Chain', icon: GitBranch },
    { id: 'customers', label: 'Customers', icon: Star },
    { id: 'dpp', label: 'DPP & EPR', icon: QrCode },
    { id: 'trade', label: 'Trade', icon: Truck },
    { id: 'financial', label: 'Financial', icon: CreditCard },
  ];

  const toggle = (key: string) => setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  const isOpen = (key: string) => expanded[key] ?? false;

  const Badge = ({ children, color = 'slate' }: { children: React.ReactNode; color?: 'green' | 'amber' | 'red' | 'blue' | 'violet' | 'slate' }) => {
    const colors = {
      green: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      red: 'bg-red-500/10 text-red-400 border-red-500/20',
      blue: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
      violet: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
      slate: 'bg-white/5 text-slate-400 border-white/10',
    };
    return <span className={`px-2 py-0.5 rounded text-[10px] border ${colors[color]}`}>{children}</span>;
  };

  const DataRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex items-start justify-between py-1.5 border-b border-white/[0.03] last:border-0">
      <span className="text-[11px] text-slate-500">{label}</span>
      <span className="text-[11px] text-slate-300 text-right">{value}</span>
    </div>
  );

  const Section = ({ title, icon: Icon, children, defaultOpen = false }: { title: string; icon: any; children: React.ReactNode; defaultOpen?: boolean }) => {
    const open = isOpen(title) || defaultOpen;
    return (
      <div className="border border-white/5 rounded-xl overflow-hidden mb-3">
        <button onClick={() => toggle(title)} className="w-full flex items-center justify-between p-3 bg-white/[0.02] hover:bg-white/[0.04] transition">
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-slate-400" />
            <span className="text-[13px] font-medium">{title}</span>
          </div>
          {open ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
        </button>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
              <div className="p-3 pt-0">{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const renderOverview = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-start gap-3 mb-3">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${profile.status === 'green' ? 'bg-emerald-500/10 border-emerald-500/20' : profile.status === 'yellow' ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
            <Factory className={`w-6 h-6 ${profile.status === 'green' ? 'text-emerald-500' : profile.status === 'yellow' ? 'text-amber-500' : 'text-red-500'}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[16px] font-[600]">{profile.name}</h2>
              <Badge color={profile.status === 'green' ? 'green' : profile.status === 'yellow' ? 'amber' : 'red'}>
                {profile.status === 'green' ? 'Verified' : profile.status === 'yellow' ? 'Watch' : 'Risk'}
              </Badge>
              <Badge color="blue">Tier {profile.tier}</Badge>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">{profile.legalName} • Est. {profile.founded}</p>
            <p className="text-[11px] text-slate-500">{profile.facilityType} • {profile.ownership} {profile.groupName ? `• ${profile.groupName}` : ''}</p>
          </div>
          <div className="text-right">
            <div className={`text-[24px] font-mono font-[600] leading-none ${profile.complianceScore >= 85 ? 'text-emerald-400' : profile.complianceScore >= 70 ? 'text-amber-400' : 'text-red-400'}`}>{profile.complianceScore}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Compliance</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {profile.products.map(p => <span key={p} className="px-2 py-0.5 bg-white/5 rounded text-[10px] text-slate-300 border border-white/5">{p}</span>)}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Workers</div>
            <div className="text-[14px] font-mono font-[600]">{profile.workersTotal.toLocaleString()}</div>
            <div className="text-[9px] text-slate-600">{profile.workersFemale}F / {profile.workersMale}M</div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Capacity</div>
            <div className="text-[14px] font-mono font-[600]">{(profile.monthlyCapacity / 1000).toFixed(0)}k</div>
            <div className="text-[9px] text-slate-600">units/month</div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Utilization</div>
            <div className="text-[14px] font-mono font-[600]">{profile.currentUtilization}%</div>
            <div className="w-full h-1 bg-white/5 rounded-full mt-1">
              <div className={`h-full rounded-full ${profile.currentUtilization >= 80 ? 'bg-emerald-500' : profile.currentUtilization >= 60 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${profile.currentUtilization}%` }} />
            </div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Lines</div>
            <div className="text-[14px] font-mono font-[600]">{profile.productionLines}</div>
            <div className="text-[9px] text-slate-600">{profile.sewingMachines} machines</div>
          </div>
        </div>
      </div>

      <Section title="Contact Information" icon={Phone}>
        <div className="space-y-2">
          <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
            <div className="text-[12px] font-medium text-amber-400">{profile.contact.name}</div>
            <div className="text-[11px] text-slate-500">{profile.contact.title} • {profile.contact.department}</div>
            <div className="flex flex-wrap gap-2 mt-2">
              <a href={`mailto:${profile.contact.email}`} className="flex items-center gap-1 text-[10px] text-sky-400 hover:text-sky-300">
                <Mail className="w-3 h-3" /> {profile.contact.email}
              </a>
              <span className="text-[10px] text-slate-500 flex items-center gap-1"><Phone className="w-3 h-3" /> {profile.contact.phone}</span>
            </div>
          </div>
          {profile.contacts.map((c, i) => (
            <div key={i} className="p-2.5 rounded-lg bg-white/[0.02]">
              <div className="text-[11px] font-medium">{c.name}</div>
              <div className="text-[10px] text-slate-500">{c.role}</div>
              <div className="flex gap-2 mt-1">
                <span className="text-[10px] text-slate-400">{c.email}</span>
                <span className="text-[10px] text-slate-500">{c.phone}</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Location & Address" icon={MapPin}>
        <div className="grid grid-cols-2 gap-2">
          <DataRow label="Address" value={profile.address} />
          <DataRow label="City" value={profile.city} />
          <DataRow label="State" value={profile.state} />
          <DataRow label="Postal Code" value={profile.postalCode} />
          <DataRow label="Country" value={`${profile.country} (${profile.countryCode})`} />
          <DataRow label="Region" value={profile.region} />
          <DataRow label="Coordinates" value={`${profile.lat.toFixed(4)}, ${profile.lng.toFixed(4)}`} />
          <DataRow label="Nearest Port" value={profile.trade.nearestPort} />
          <DataRow label="Port Distance" value={`${profile.trade.portDistance} km`} />
        </div>
      </Section>

      <Section title="Company Details" icon={Building2}>
        <div className="grid grid-cols-2 gap-2">
          <DataRow label="Legal Name" value={profile.legalName} />
          <DataRow label="DBA" value={profile.dba} />
          <DataRow label="OGS ID" value={profile.ogsId} />
          <DataRow label="Founded" value={profile.founded} />
          <DataRow label="Ownership" value={profile.ownership} />
          <DataRow label="Group" value={profile.groupName || 'N/A'} />
          <DataRow label="No. of Facilities" value={profile.numberOfFacilities} />
          <DataRow label="OEM/ODM/CMT" value={`${profile.isOem ? 'OEM ' : ''}${profile.isOdm ? 'ODM ' : ''}${profile.isCmt ? 'CMT' : ''}`} />
          <DataRow label="Facility Type" value={profile.facilityType} />
          <DataRow label="Sub-contractor" value={profile.isSubcontractor ? 'Yes' : 'No'} />
        </div>
        <div className="mt-2 p-2 rounded-lg bg-white/[0.02]">
          <a href={`https://${profile.website}`} target="_blank" rel="noopener noreferrer" className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1">
            <Globe className="w-3 h-3" /> {profile.website}
          </a>
        </div>
      </Section>
    </div>
  );

  const renderProduction = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Production & Manufacturing</h3>
          <Badge color="blue">{profile.productionLines} Lines</Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
          {[
            { label: 'Sewing Machines', value: profile.sewingMachines },
            { label: 'Cutting Tables', value: profile.cuttingTables },
            { label: 'Printing', value: profile.printingMachines },
            { label: 'Embroidery Heads', value: profile.embroideryHeads },
            { label: 'Washing', value: profile.washingMachines },
            { label: 'Finishing', value: profile.finishingLines },
          ].map(m => (
            <div key={m.label} className="p-2 rounded-lg bg-white/[0.02]">
              <div className="text-[10px] text-slate-500">{m.label}</div>
              <div className="text-[14px] font-mono font-[600]">{m.value}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <DataRow label="Monthly Capacity" value={`${(profile.monthlyCapacity / 1000).toFixed(0)}k units`} />
          <DataRow label="Annual Capacity" value={`${(profile.annualCapacity / 1000000).toFixed(1)}M units`} />
          <DataRow label="Current Utilization" value={`${profile.currentUtilization}%`} />
          <DataRow label="Peak Season" value={profile.peakSeason} />
          <DataRow label="Off-Peak Season" value={profile.offPeakSeason} />
          <DataRow label="Working Schedule" value={`${profile.workingDays} days × ${profile.workingHours}h`} />
          <DataRow label="Shifts" value={`${profile.shifts} × ${profile.shiftDuration}h`} />
          <DataRow label="Overtime" value={profile.overtimeAllowed ? `Max ${profile.maxOvertimeHours}h` : 'No'} />
          <DataRow label="MOQ" value={`${profile.moq.toLocaleString()} ${profile.moqUnit}`} />
          <DataRow label="Sample Lead Time" value={`${profile.sampleLeadTime} days`} />
          <DataRow label="Production Lead Time" value={`${profile.productionLeadTime} days`} />
          <DataRow label="Sample Cost" value={`$${profile.sampleCost} ${profile.sampleRefundable ? '(refundable)' : ''}`} />
        </div>
      </div>

      <Section title="Machinery & Equipment" icon={Cpu}>
        <div className="space-y-1">
          {profile.machinery.map((m, i) => (
            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
              <div className="flex items-center gap-2">
                <Wrench className="w-3.5 h-3.5 text-slate-500" />
                <div>
                  <div className="text-[11px] text-slate-300">{m.brand} {m.type}</div>
                  <div className="text-[10px] text-slate-500">{m.model} • {m.year}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-mono">{m.count} units</div>
                <Badge color={m.status === 'operational' ? 'green' : 'amber'}>{m.status}</Badge>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Product Categories" icon={Shirt}>
        <div className="flex flex-wrap gap-1.5">
          {profile.productCategories.map((cat, i) => <span key={i} className="px-2 py-1 bg-sky-500/5 text-sky-400 border border-sky-500/10 rounded text-[10px]">{cat}</span>)}
        </div>
      </Section>

      <Section title="Specialties" icon={Sparkles}>
        <div className="flex flex-wrap gap-1.5">
          {profile.specialties.map((spec, i) => <span key={i} className="px-2 py-1 bg-amber-500/5 text-amber-400 border border-amber-500/10 rounded text-[10px]">{spec}</span>)}
        </div>
      </Section>
    </div>
  );

  const renderCompliance = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Compliance Overview</h3>
          <Badge color={profile.compliance.riskLevel === 'low' ? 'green' : profile.compliance.riskLevel === 'medium' ? 'amber' : 'red'}>
            {profile.compliance.riskLevel.toUpperCase()} RISK
          </Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
          {[
            { label: 'Overall', value: profile.compliance.overallScore, icon: Target },
            { label: 'Labor', value: profile.compliance.laborScore, icon: Users },
            { label: 'Environment', value: profile.compliance.environmentScore, icon: Leaf },
            { label: 'Health & Safety', value: profile.compliance.healthSafetyScore, icon: Shield },
            { label: 'Business Ethics', value: profile.compliance.businessEthicsScore, icon: Award },
            { label: 'Management', value: profile.compliance.managementScore, icon: Building2 },
          ].map(s => (
            <div key={s.label} className="p-2 rounded-lg bg-white/[0.02]">
              <div className="flex items-center gap-1.5 mb-1">
                <s.icon className="w-3 h-3 text-slate-500" />
                <span className="text-[10px] text-slate-500">{s.label}</span>
              </div>
              <div className={`text-[14px] font-mono font-[600] ${s.value >= 85 ? 'text-emerald-400' : s.value >= 70 ? 'text-amber-400' : 'text-red-400'}`}>{s.value}</div>
              <div className="w-full h-1 bg-white/5 rounded-full mt-1">
                <div className={`h-full rounded-full ${s.value >= 85 ? 'bg-emerald-500' : s.value >= 70 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${s.value}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <DataRow label="Last Audit" value={profile.compliance.lastAudit} />
          <DataRow label="Audit Type" value={profile.compliance.lastAuditType} />
          <DataRow label="Auditor" value={profile.compliance.lastAuditor} />
          <DataRow label="Next Audit" value={profile.compliance.nextAuditDate} />
          <DataRow label="Frequency" value={profile.compliance.auditFrequency} />
          <DataRow label="Status" value={profile.compliance.status} />
        </div>
      </div>

      <Section title="Certifications" icon={Award}>
        <div className="space-y-2">
          {profile.certifications.map((cert, i) => (
            <div key={i} className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-medium">{cert.name}</span>
                    <Badge color={cert.status === 'valid' ? 'green' : cert.status === 'pending' ? 'amber' : 'red'}>{cert.status}</Badge>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{cert.standard}</div>
                </div>
                {cert.score && <div className={`text-[14px] font-mono font-[600] ${cert.score >= 90 ? 'text-emerald-400' : cert.score >= 75 ? 'text-amber-400' : 'text-red-400'}`}>{cert.score}</div>}
              </div>
              <div className="grid grid-cols-2 gap-1 mt-2">
                <div className="text-[10px] text-slate-500">Certifier: <span className="text-slate-300">{cert.certifier}</span></div>
                <div className="text-[10px] text-slate-500">Cert #: <span className="text-slate-300 font-mono">{cert.certNumber}</span></div>
                <div className="text-[10px] text-slate-500">Issued: <span className="text-slate-300">{cert.issueDate}</span></div>
                <div className="text-[10px] text-slate-500">Expires: <span className="text-slate-300">{cert.expiryDate}</span></div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Non-Conformities" icon={AlertTriangle}>
        <div className="space-y-2">
          {profile.compliance.nonConformities.map((nc, i) => (
            <div key={i} className={`p-3 rounded-lg border ${nc.severity === 'critical' ? 'bg-red-500/5 border-red-500/10' : nc.severity === 'major' ? 'bg-amber-500/5 border-amber-500/10' : 'bg-white/[0.02] border-white/5'}`}>
              <div className="flex items-center gap-2 mb-1">
                <Badge color={nc.severity === 'critical' ? 'red' : nc.severity === 'major' ? 'amber' : 'slate'}>{nc.severity.toUpperCase()}</Badge>
                <span className="text-[11px] text-slate-400">{nc.category}</span>
                <Badge color={nc.status === 'closed' ? 'green' : 'amber'}>{nc.status}</Badge>
              </div>
              <div className="text-[11px] text-slate-300 mb-1">{nc.description}</div>
              <div className="text-[10px] text-slate-500">Due: {nc.dueDate} • Evidence: {nc.evidence}</div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );

  const renderEnvironmental = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Environmental Performance</h3>
          <Badge color={profile.environmental.chemicalManagement === 'ZDHC' ? 'green' : 'amber'}>{profile.environmental.chemicalManagement}</Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
          {[
            { label: 'Water/Unit', value: `${profile.environmental.waterUsage}L` },
            { label: 'Water Recycled', value: `${profile.environmental.waterRecycled}%` },
            { label: 'Energy/Unit', value: `${profile.environmental.energyPerUnit}kWh` },
            { label: 'Renewable Energy', value: `${profile.environmental.renewableEnergy}%` },
            { label: 'CO2/Unit', value: `${profile.environmental.carbonFootprint}kg` },
            { label: 'Waste Recycled', value: `${profile.environmental.wasteRecycled}%` },
          ].map(m => (
            <div key={m.label} className="p-2 rounded-lg bg-white/[0.02]">
              <div className="text-[10px] text-slate-500">{m.label}</div>
              <div className="text-[14px] font-mono">{m.value}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <DataRow label="Carbon Scope 1" value={`${profile.environmental.carbonScope1} kg CO2e`} />
          <DataRow label="Carbon Scope 2" value={`${profile.environmental.carbonScope2} kg CO2e`} />
          <DataRow label="Carbon Scope 3" value={`${profile.environmental.carbonScope3} kg CO2e`} />
          <DataRow label="Waste to Landfill" value={`${profile.environmental.wasteToLandfill}%`} />
          <DataRow label="Water Source" value={profile.environmental.waterSource} />
          <DataRow label="Effluent Treatment" value={profile.environmental.effluentTreatment} />
        </div>
      </div>

      <Section title="Restricted Substances (MRSL)" icon={Shield}>
        <div className="flex flex-wrap gap-1.5">
          {profile.environmental.restrictedSubstances.map((sub, i) => (
            <span key={i} className="px-2 py-1 bg-emerald-500/5 text-emerald-400 border border-emerald-500/10 rounded text-[10px]">
              <CheckCircle2 className="w-3 h-3 inline mr-1" />{sub}
            </span>
          ))}
        </div>
      </Section>

      <Section title="Sustainability Goals" icon={Target}>
        <div className="space-y-1">
          {profile.environmental.sustainabilityGoals.map((goal, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.02]">
              <Leaf className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-[11px] text-slate-300">{goal}</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );

  const renderSocial = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Social & Labor Performance</h3>
          <Badge color={profile.social.livingWage ? 'green' : 'amber'}>{profile.social.livingWage ? 'Living Wage Paid' : 'Living Wage Goal'}</Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
          {[
            { label: 'Living Wage %', value: `${profile.social.livingWagePercentage}%` },
            { label: 'Avg Wage', value: `${profile.social.averageWage.toLocaleString()} ${profile.social.wageCurrency}` },
            { label: 'Min Age', value: `${profile.social.minimumAge}` },
            { label: 'Worker Turnover', value: `${profile.social.workerTurnover}%` },
            { label: 'Absenteeism', value: `${profile.social.absenteeism}%` },
            { label: 'Satisfaction', value: `${profile.social.workerSatisfaction}/100` },
          ].map(m => (
            <div key={m.label} className="p-2 rounded-lg bg-white/[0.02]">
              <div className="text-[10px] text-slate-500">{m.label}</div>
              <div className="text-[14px] font-mono">{m.value}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <DataRow label="Unionized" value={profile.social.unionized ? 'Yes' : 'No'} />
          <DataRow label="Worker Committee" value={profile.social.workerCommittee ? 'Yes' : 'No'} />
          <DataRow label="Grievance Mechanism" value={profile.social.grievanceMechanism ? 'Yes' : 'No'} />
          <DataRow label="Grievances (12mo)" value={`${profile.social.grievanceCount} (${profile.social.grievanceResolved}% resolved)`} />
          <DataRow label="Training Hours/Worker" value={`${profile.social.trainingHours}h/year`} />
          <DataRow label="Fire Drills/Year" value={profile.social.fireDrills} />
          <DataRow label="Health Insurance" value={profile.social.healthInsurance ? 'Yes' : 'No'} />
          <DataRow label="Accident Insurance" value={profile.social.accidentInsurance ? 'Yes' : 'No'} />
          <DataRow label="Maternity Leave" value={profile.social.maternityLeave ? 'Yes' : 'No'} />
          <DataRow label="Paternity Leave" value={profile.social.paternityLeave ? 'Yes' : 'No'} />
          <DataRow label="Childcare" value={profile.social.childcare ? 'Yes' : 'No'} />
          <DataRow label="OSHA Compliant" value={profile.social.oshaCompliant ? 'Yes' : 'No'} />
        </div>
      </div>

      <Section title="Worker Demographics" icon={Users}>
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500 mb-1">Age Distribution</div>
            {profile.social.workerDemographics.ageGroups.map((g, i) => (
              <div key={i} className="flex items-center justify-between text-[10px] mb-0.5">
                <span className="text-slate-400">{g.range}</span>
                <span className="text-slate-300">{g.percentage}%</span>
              </div>
            ))}
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500 mb-1">Tenure</div>
            {profile.social.workerDemographics.tenure.map((g, i) => (
              <div key={i} className="flex items-center justify-between text-[10px] mb-0.5">
                <span className="text-slate-400">{g.range}</span>
                <span className="text-slate-300">{g.percentage}%</span>
              </div>
            ))}
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500 mb-1">Education</div>
            {profile.social.workerDemographics.education.map((g, i) => (
              <div key={i} className="flex items-center justify-between text-[10px] mb-0.5">
                <span className="text-slate-400">{g.level}</span>
                <span className="text-slate-300">{g.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Training Programs" icon={Award}>
        <div className="flex flex-wrap gap-1.5">
          {profile.social.trainingPrograms.map((prog, i) => <span key={i} className="px-2 py-1 bg-sky-500/5 text-sky-400 border border-sky-500/10 rounded text-[10px]">{prog}</span>)}
        </div>
      </Section>
    </div>
  );

  const renderSupplyChain = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Supply Chain Relationships</h3>
          <div className="text-[10px] text-slate-500">Sub-contractors: {profile.supplyChain.subContractorPercentage}%</div>
        </div>

        {profile.supplyChain.tier1Suppliers.length > 0 && (
          <div className="mb-3">
            <div className="text-[11px] text-slate-500 mb-2 flex items-center gap-1"><Badge color="blue">T1</Badge> Direct Suppliers (Upstream)</div>
            <div className="space-y-1">
              {profile.supplyChain.tier1Suppliers.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="flex items-center gap-2">
                    <Factory className="w-3.5 h-3.5 text-sky-500" />
                    <div>
                      <div className="text-[11px] font-medium">{s.name}</div>
                      <div className="text-[10px] text-slate-500">{s.type} • {s.relationship}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400">{s.share}% supply</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {profile.supplyChain.tier2Suppliers.length > 0 && (
          <div className="mb-3">
            <div className="text-[11px] text-slate-500 mb-2 flex items-center gap-1"><Badge color="violet">T2</Badge> Sub-Suppliers</div>
            <div className="space-y-1">
              {profile.supplyChain.tier2Suppliers.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="flex items-center gap-2">
                    <Factory className="w-3.5 h-3.5 text-violet-500" />
                    <div>
                      <div className="text-[11px] font-medium">{s.name}</div>
                      <div className="text-[10px] text-slate-500">{s.type} • {s.relationship}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400">{s.share}% supply</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {profile.supplyChain.tier3Suppliers.length > 0 && (
          <div className="mb-3">
            <div className="text-[11px] text-slate-500 mb-2 flex items-center gap-1"><Badge color="amber">T3</Badge> Sub-Sub-Suppliers</div>
            <div className="space-y-1">
              {profile.supplyChain.tier3Suppliers.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="flex items-center gap-2">
                    <Factory className="w-3.5 h-3.5 text-amber-500" />
                    <div>
                      <div className="text-[11px] font-medium">{s.name}</div>
                      <div className="text-[10px] text-slate-500">{s.type} • {s.relationship}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400">{s.share}% supply</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {profile.supplyChain.tier4Suppliers.length > 0 && (
          <div className="mb-3">
            <div className="text-[11px] text-slate-500 mb-2 flex items-center gap-1"><Badge color="slate">T4</Badge> Raw Material Sources</div>
            <div className="space-y-1">
              {profile.supplyChain.tier4Suppliers.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="flex items-center gap-2">
                    <Factory className="w-3.5 h-3.5 text-slate-500" />
                    <div>
                      <div className="text-[11px] font-medium">{s.name}</div>
                      <div className="text-[10px] text-slate-500">{s.type} • {s.relationship}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400">{s.share}% supply</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <Section title="Raw Material Sources" icon={Layers}>
        <div className="space-y-1">
          {profile.supplyChain.rawMaterialSources.map((src, i) => (
            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
              <div className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                <div>
                  <div className="text-[11px] text-slate-300">{src.material}</div>
                  <div className="text-[10px] text-slate-500">{src.country} • {src.supplier}</div>
                </div>
              </div>
              <Badge color={src.traceable ? 'green' : 'amber'}>{src.traceable ? 'Traceable' : 'In Progress'}</Badge>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Sub-contractors" icon={Users}>
        <div className="space-y-1">
          {profile.supplyChain.subContractors.map((sub, i) => (
            <div key={i} className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium">{sub.name}</span>
                <Badge color="amber">{sub.relationship}</Badge>
              </div>
              <div className="text-[10px] text-slate-500">{sub.type} • Capacity: {sub.capacity.toLocaleString()} units • Oversight: {sub.oversight}</div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );

  const renderCustomers = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Brand Customers</h3>
          <span className="text-[10px] text-slate-500">{profile.customers.filter(c => c.status === 'active').length} active</span>
        </div>
        <div className="space-y-2">
          {profile.customers.map((customer, i) => (
            <div key={i} className={`p-3 rounded-lg border ${customer.status === 'active' ? 'bg-white/[0.02] border-white/5' : 'bg-white/[0.01] border-white/[0.03] opacity-60'}`}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <Star className={`w-4 h-4 ${customer.status === 'active' ? 'text-amber-500' : 'text-slate-600'}`} />
                  <span className="text-[12px] font-medium">{customer.brandName}</span>
                </div>
                <Badge color={customer.status === 'active' ? 'green' : customer.status === 'former' ? 'slate' : 'amber'}>{customer.status}</Badge>
              </div>
              <div className="text-[10px] text-slate-500 mb-1">{customer.productType} • {customer.relationship} relationship • {customer.years} years</div>
              <div className="text-[11px] text-slate-300">Volume: {customer.volume.toLocaleString()} {customer.volumeUnit}</div>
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
          <h3 className="text-[13px] font-medium">Digital Product Passport (DPP)</h3>
          <Badge color={profile.dpp.status === 'published' || profile.dpp.status === 'linked' ? 'green' : 'amber'}>{profile.dpp.status.toUpperCase()}</Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Completeness</div>
            <div className="text-[14px] font-mono">{profile.dpp.completeness}%</div>
            <div className="w-full h-1 bg-white/5 rounded-full mt-1">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${profile.dpp.completeness}%` }} />
            </div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Data Points</div>
            <div className="text-[14px] font-mono">{profile.dpp.dataPoints}</div>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02]">
            <div className="text-[10px] text-slate-500">Last Updated</div>
            <div className="text-[14px] font-mono">{profile.dpp.lastUpdated}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <DataRow label="DPP ID" value={profile.dpp.dppId} />
          <DataRow label="EPR Registered" value={profile.dpp.eprRegistered ? 'Yes' : 'No'} />
          <DataRow label="EPR Scheme" value={profile.dpp.eprScheme} />
          <DataRow label="Blockchain Verified" value={profile.dpp.blockchainVerified ? 'Yes' : 'No'} />
          <DataRow label="EU Taxonomy" value={profile.dpp.euTaxonomy ? 'Compliant' : 'In Progress'} />
          <DataRow label="ESPR Compliant" value={profile.dpp.esprCompliant ? 'Yes' : 'No'} />
        </div>
        <div className="mt-3 p-3 rounded-lg bg-white/[0.02] border border-white/5">
          <div className="text-[10px] text-slate-500 mb-1">DPP QR Code</div>
          <div className="flex items-center gap-2">
            <QrCode className="w-8 h-8 text-slate-500" />
            <div className="text-[11px] text-slate-400 font-mono">{profile.dpp.qrCode}</div>
          </div>
        </div>
      </div>

      <Section title="Issues & Alerts" icon={AlertTriangle}>
        <div className="space-y-2">
          {profile.issues.map((issue, i) => (
            <div key={i} className={`p-3 rounded-lg border ${issue.severity === 'critical' || issue.severity === 'high' ? 'bg-red-500/5 border-red-500/10' : issue.severity === 'medium' ? 'bg-amber-500/5 border-amber-500/10' : 'bg-white/[0.02] border-white/5'}`}>
              <div className="flex items-center gap-2 mb-1">
                <Badge color={issue.severity === 'critical' || issue.severity === 'high' ? 'red' : issue.severity === 'medium' ? 'amber' : 'slate'}>{issue.severity.toUpperCase()}</Badge>
                <span className="text-[11px] text-slate-400">{issue.type}</span>
                <Badge color={issue.status === 'resolved' ? 'green' : 'amber'}>{issue.status}</Badge>
              </div>
              <div className="text-[11px] text-slate-300 mb-1">{issue.description}</div>
              <div className="text-[10px] text-slate-500">Date: {issue.date} • Due: {issue.dueDate} • Responsible: {issue.responsible}</div>
              {issue.resolution && <div className="text-[10px] text-emerald-400 mt-1">Resolution: {issue.resolution}</div>}
            </div>
          ))}
        </div>
      </Section>
    </div>
  );

  const renderTrade = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Trade & Logistics</h3>
          <Badge color="blue">{profile.trade.exportPercentage}% Export</Badge>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <DataRow label="Nearest Port" value={profile.trade.nearestPort} />
          <DataRow label="Port Distance" value={`${profile.trade.portDistance} km`} />
          <DataRow label="Logistics Provider" value={profile.trade.logisticsProvider} />
          <DataRow label="Customs Broker" value={profile.trade.customsBroker} />
          <DataRow label="Container Type" value={profile.trade.containerType} />
          <DataRow label="Avg Container Load" value={`${profile.trade.avgContainerLoad.toLocaleString()} units`} />
        </div>
        <div className="mt-2">
          <div className="text-[10px] text-slate-500 mb-1">Average Shipping Time</div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'To EU', value: profile.trade.avgShippingTime.toEU },
              { label: 'To UK', value: profile.trade.avgShippingTime.toUK },
              { label: 'To US', value: profile.trade.avgShippingTime.toUS },
              { label: 'To Other', value: profile.trade.avgShippingTime.toOther },
            ].map(s => (
              <div key={s.label} className="p-2 rounded-lg bg-white/[0.02] text-center">
                <div className="text-[10px] text-slate-500">{s.label}</div>
                <div className="text-[13px] font-mono">{s.value}d</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Section title="Import Duty Rates" icon={Receipt}>
        <div className="space-y-1">
          {profile.trade.importDutyRates.map((rate, i) => (
            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02]">
              <div className="flex items-center gap-2">
                <Flag className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-[11px] text-slate-300">{rate.market}</span>
              </div>
              <div className="text-right">
                <div className={`text-[13px] font-mono font-[600] ${rate.rate === 0 ? 'text-emerald-400' : 'text-amber-400'}`}>{rate.rate}%</div>
                <div className="text-[10px] text-slate-500">{rate.agreement}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Export Markets" icon={Globe}>
        <div className="flex flex-wrap gap-1.5">
          {profile.trade.mainExportMarkets.map((market, i) => <span key={i} className="px-2 py-1 bg-sky-500/5 text-sky-400 border border-sky-500/10 rounded text-[10px]">{market}</span>)}
        </div>
      </Section>

      <Section title="Trade Agreements" icon={Users}>
        <div className="flex flex-wrap gap-1.5">
          {profile.trade.tradeAgreements.map((agreement, i) => <span key={i} className="px-2 py-1 bg-emerald-500/5 text-emerald-400 border border-emerald-500/10 rounded text-[10px]">{agreement}</span>)}
        </div>
      </Section>
    </div>
  );

  const renderFinancial = () => (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-medium">Financial Information</h3>
          <Badge color={profile.financial.creditRating.startsWith('A') ? 'green' : 'amber'}>Credit: {profile.financial.creditRating}</Badge>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <DataRow label="Annual Revenue" value={formatCurrencyCompact(profile.financial.annualRevenue || 0)} />
          <DataRow label="Revenue Currency" value={profile.financial.revenueCurrency} />
          <DataRow label="Tax ID" value={profile.financial.taxId} />
          <DataRow label="VAT Number" value={profile.financial.vatNumber} />
          <DataRow label="Registration" value={profile.financial.registrationNumber} />
          <DataRow label="Insurance" value={profile.financial.insurance ? profile.financial.insuranceType : 'No'} />
          <DataRow label="Preferred Payment" value={profile.financial.preferredPayment} />
        </div>
      </div>

      <Section title="Payment Terms Accepted" icon={CreditCard}>
        <div className="flex flex-wrap gap-1.5">
          {profile.financial.paymentTermsAccepted.map((term, i) => <span key={i} className="px-2 py-1 bg-amber-500/5 text-amber-400 border border-amber-500/10 rounded text-[10px]">{term}</span>)}
        </div>
      </Section>

      <Section title="Bank References" icon={Landmark}>
        <div className="space-y-1">
          {profile.financial.bankReferences.map((bank, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.02]">
              <Landmark className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] text-slate-300">{bank}</span>
            </div>
          ))}
        </div>
      </Section>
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
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3 h-3" /> {profile.city}, {profile.country}
                <span className="text-slate-700">•</span>
                <Badge color={profile.tier === 1 ? 'amber' : profile.tier === 2 ? 'blue' : profile.tier === 3 ? 'violet' : 'slate'}>Tier {profile.tier}</Badge>
                <span className="text-slate-700">•</span>
                <Badge color={profile.status === 'green' ? 'green' : 'amber'}>{profile.compliance.status === 'green' ? 'Verified' : 'Watch'}</Badge>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => window.print()} className="p-2 hover:bg-white/5 rounded-lg transition" title="Print Profile"><Printer className="w-4 h-4 text-slate-400" /></button>
            <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/factory/${profile.slug}`); }} className="p-2 hover:bg-white/5 rounded-lg transition" title="Copy Link"><Share2 className="w-4 h-4 text-slate-400" /></button>
            <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4 text-slate-400" /></button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 py-2 border-b border-white/5 shrink-0 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition flex items-center gap-1.5 whitespace-nowrap ${activeTab === tab.id ? 'bg-white/10 text-white border border-white/10' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`}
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
