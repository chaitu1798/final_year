import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { 
  ShieldCheck, 
  Plus, 
  Upload, 
  History, 
  AlertCircle, 
  CheckCircle2, 
  ExternalLink
} from 'lucide-react';

export const AdminPage: React.FC = () => {
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'schemes' | 'ingest' | 'logs'>('schemes');
  const [schemes, setSchemes] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Form state for creating a new scheme
  const [newScheme, setNewScheme] = useState({
    schemeId: '',
    nameEn: '',
    nameHi: '',
    nameTe: '',
    level: 'State',
    state: 'Andhra Pradesh',
    department: '',
    category: 'Social Welfare',
    benefitType: 'Direct Benefit Transfer',
    benefitAmountINR: 10000,
    descEn: '',
    officialPortalUrl: '',
    officialSourceUrl: '',
    requiredDocs: 'Aadhaar Card, Bank Passbook',
  });

  // CSV ingest input
  const [csvData, setCsvData] = useState('');

  const loadData = async () => {
    setActionMsg(null);
    try {
      const [sRes, lRes] = await Promise.all([
        apiRequest('/schemes?limit=50'),
        apiRequest('/admin/audit-logs'),
      ]);
      setSchemes(sRes.schemes || []);
      setLogs(lRes.logs || []);
    } catch (err) {
      console.error('Failed to load admin data', err);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadData();
    }
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Administrator Privileges Required</h1>
        <p className="text-xs text-slate-500">
          This governance portal is restricted to authorized welfare department administrators. Please log in with your administrative credentials.
        </p>
      </div>
    );
  }

  const handleCreateScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        schemeId: newScheme.schemeId.trim().toLowerCase(),
        name: {
          en: newScheme.nameEn,
          hi: newScheme.nameHi || newScheme.nameEn,
          te: newScheme.nameTe || newScheme.nameEn,
        },
        shortDescription: {
          en: newScheme.descEn,
          hi: newScheme.descEn,
          te: newScheme.descEn,
        },
        level: newScheme.level,
        state: newScheme.state,
        department: newScheme.department,
        category: newScheme.category,
        benefitType: newScheme.benefitType,
        financialBenefitDetails: {
          en: `Financial benefit of ₹${newScheme.benefitAmountINR}`,
          hi: `वित्तीय लाभ ₹${newScheme.benefitAmountINR}`,
          te: `ఆర్థిక సాయం ₹${newScheme.benefitAmountINR}`,
        },
        benefitAmountINR: Number(newScheme.benefitAmountINR),
        requiredDocuments: newScheme.requiredDocs.split(',').map((d) => d.trim()),
        applicationMode: 'Online',
        applicationProcedure: {
          en: 'Apply through official portal or Village/Ward Sachivalayam.',
          hi: 'आधिकारिक पोर्टल या सचिवालय के माध्यम से आवेदन करें।',
          te: 'అధికారిక పోర్టల్ లేదా సచివాలయం ద్వారా దరఖాస్తు చేసుకోవచ్చు.',
        },
        officialPortalUrl: newScheme.officialPortalUrl,
        officialSourceUrl: newScheme.officialSourceUrl,
        verificationStatus: 'verified',
        isActive: true,
      };

      await apiRequest('/admin/schemes', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setActionMsg(`Scheme ${newScheme.schemeId} created and verified successfully.`);
      loadData();
    } catch (err) {
      alert((err as Error).message || 'Failed to create scheme');
    }
  };

  const handleVerifySource = async (schemeId: string) => {
    try {
      await apiRequest(`/admin/schemes/${schemeId}/verify`, { method: 'POST' });
      setActionMsg(`Scheme ${schemeId} marked as verified against official government source.`);
      loadData();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleIngestCSV = async () => {
    if (!csvData.trim()) return;
    try {
      const res = await apiRequest('/admin/ingest', {
        method: 'POST',
        body: JSON.stringify({
          format: 'csv',
          csvContent: csvData,
        }),
      });
      setActionMsg(res.message);
      setCsvData('');
      loadData();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-6 border-b border-stone-200">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-md bg-purple-50 text-purple-800 text-xs font-bold uppercase tracking-wider mb-2 border border-purple-200">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Administrator Governance Console</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Scheme Catalog & Rule Verification Portal
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Authorize government welfare schemes, inspect official source links, and audit deterministic eligibility rules.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
          <button
            onClick={() => setActiveTab('schemes')}
            className={`px-3.5 py-2 rounded-lg transition-all ${
              activeTab === 'schemes' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Schemes ({schemes.length})
          </button>
          <button
            onClick={() => setActiveTab('ingest')}
            className={`px-3.5 py-2 rounded-lg transition-all ${
              activeTab === 'ingest' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Bulk Ingestion
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-3.5 py-2 rounded-lg transition-all ${
              activeTab === 'logs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Audit Logs ({logs.length})
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center space-x-2 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Tab 1: Schemes List & Create Form */}
      {activeTab === 'schemes' && (
        <div className="space-y-8">
          {/* Create Scheme Accordion / Card */}
          <div className="bg-white rounded-xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2 pb-3 border-b border-slate-100">
              <Plus className="w-5 h-5 text-amber-600" />
              <span>Add Verified Government Scheme</span>
            </h2>

            <form onSubmit={handleCreateScheme} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Scheme ID / Slug</label>
                  <input
                    type="text"
                    required
                    value={newScheme.schemeId}
                    onChange={(e) => setNewScheme({ ...newScheme, schemeId: e.target.value })}
                    placeholder="e.g. ysr-kalyanamasthu"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Name (English)</label>
                  <input
                    type="text"
                    required
                    value={newScheme.nameEn}
                    onChange={(e) => setNewScheme({ ...newScheme, nameEn: e.target.value })}
                    placeholder="Scheme title in English"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Name (Telugu)</label>
                  <input
                    type="text"
                    value={newScheme.nameTe}
                    onChange={(e) => setNewScheme({ ...newScheme, nameTe: e.target.value })}
                    placeholder="పథకం పేరు (తెలుగు)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Level & State</label>
                  <select
                    value={newScheme.state}
                    onChange={(e) => setNewScheme({ ...newScheme, state: e.target.value, level: e.target.value === 'All' ? 'Central' : 'State' })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Andhra Pradesh">Andhra Pradesh (State Flagship)</option>
                    <option value="All">All India (Central Government)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Department</label>
                  <input
                    type="text"
                    required
                    value={newScheme.department}
                    onChange={(e) => setNewScheme({ ...newScheme, department: e.target.value })}
                    placeholder="e.g. Social Welfare Department"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Category</label>
                  <select
                    value={newScheme.category}
                    onChange={(e) => setNewScheme({ ...newScheme, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Agriculture and Farmers">Agriculture and Farmers</option>
                    <option value="Education and Scholarships">Education and Scholarships</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Housing">Housing</option>
                    <option value="Women Empowerment">Women Empowerment</option>
                    <option value="Financial Assistance">Financial Assistance</option>
                    <option value="Social Welfare">Social Welfare</option>
                    <option value="Senior Citizens">Senior Citizens</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 uppercase mb-1">Official Portal URL</label>
                  <input
                    type="url"
                    required
                    value={newScheme.officialPortalUrl}
                    onChange={(e) => setNewScheme({ ...newScheme, officialPortalUrl: e.target.value })}
                    placeholder="https://...gov.in"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Source Provenance URL</label>
                  <input
                    type="url"
                    required
                    value={newScheme.officialSourceUrl}
                    onChange={(e) => setNewScheme({ ...newScheme, officialSourceUrl: e.target.value })}
                    placeholder="https://myscheme.gov.in/..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Description (English)</label>
                <textarea
                  rows={2}
                  required
                  value={newScheme.descEn}
                  onChange={(e) => setNewScheme({ ...newScheme, descEn: e.target.value })}
                  placeholder="Summary of welfare benefits and target beneficiaries..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-md"
                >
                  Create & Verify Scheme
                </button>
              </div>
            </form>
          </div>

          {/* Scheme Table */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-base font-bold text-slate-900">
                Active Scheme Repository ({schemes.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-stone-200 text-slate-500 uppercase font-bold tracking-wider">
                    <th className="p-4">Scheme</th>
                    <th className="p-4">State</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Version</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Last Verified</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schemes.map((s) => (
                    <tr key={s.schemeId} className="hover:bg-slate-50">
                      <td className="p-4 font-bold text-slate-900">
                        <div>{s.name.en}</div>
                        <span className="text-[10px] font-mono text-slate-400">{s.schemeId}</span>
                      </td>
                      <td className="p-4 font-semibold text-slate-700">{s.state}</td>
                      <td className="p-4 text-slate-600">{s.category}</td>
                      <td className="p-4 font-mono font-bold text-amber-700">v{s.version || 1}</td>
                      <td className="p-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 uppercase">
                          {s.verificationStatus}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500">
                        {new Date(s.lastVerifiedDate).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => handleVerifySource(s.schemeId)}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 font-semibold text-[11px]"
                        >
                          Verify Source
                        </button>
                        <a
                          href={s.officialSourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center text-amber-600 hover:text-amber-700"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Bulk Ingestion (CSV / JSON) */}
      {activeTab === 'ingest' && (
        <div className="bg-white rounded-xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <Upload className="w-5 h-5 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">
              Bulk CSV Government Scheme Importer
            </h2>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Paste structured CSV data containing scheme records. Required header format:
            <br />
            <code className="text-amber-800 bg-amber-50 px-2 py-1 rounded font-mono text-[11px] block mt-1">
              schemeId,name_en,description_en,level,state,department,category,benefitType,benefitAmountINR,officialSourceUrl
            </code>
          </p>

          <textarea
            rows={8}
            value={csvData}
            onChange={(e) => setCsvData(e.target.value)}
            placeholder="schemeId,name_en,description_en,level,state,department,category,benefitType,benefitAmountINR,officialSourceUrl..."
            className="w-full p-4 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-amber-500"
          />

          <div className="flex justify-end">
            <button
              onClick={handleIngestCSV}
              disabled={!csvData.trim()}
              className="px-6 py-2.5 rounded-xl font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50"
            >
              Parse & Ingest CSV Records
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Immutable Audit Logs */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <History className="w-5 h-5 text-amber-600" />
              <span>Administrative Audit Trail ({logs.length})</span>
            </h2>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {logs.map((log, idx) => (
              <div key={idx} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-purple-700 uppercase bg-purple-50 px-2 py-0.5 rounded text-[10px]">
                      {log.action}
                    </span>
                    <strong className="text-slate-800">{log.targetResource || 'System'}</strong>
                  </div>
                  {log.details && (
                    <p className="text-slate-500 text-[11px] mt-1">
                      {JSON.stringify(log.details)}
                    </p>
                  )}
                </div>
                <span className="text-slate-400 text-[11px] shrink-0">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
