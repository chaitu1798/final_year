import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { 
  Building2, 
  ExternalLink, 
  CheckCircle2, 
  X, 
  ArrowLeft,
  ChevronRight
} from 'lucide-react';

export const ComparePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [allSchemes, setAllSchemes] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [comparedSchemes, setComparedSchemes] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const res = await apiRequest('/schemes?limit=50');
        setAllSchemes(res.schemes || []);

        const idsFromParam = searchParams.get('ids');
        if (idsFromParam) {
          const list = idsFromParam.split(',').filter(Boolean);
          setSelectedIds(list);
          loadComparison(list);
        } else if (res.schemes && res.schemes.length >= 2) {
          const defaultList = [res.schemes[0].schemeId, res.schemes[1].schemeId];
          setSelectedIds(defaultList);
          loadComparison(defaultList);
        }
      } catch (err) {
        console.error('Failed to load schemes', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, []);

  const loadComparison = async (ids: string[]) => {
    if (ids.length === 0) {
      setComparedSchemes([]);
      return;
    }
    try {
      const res = await apiRequest('/schemes/compare', {
        method: 'POST',
        body: JSON.stringify({ schemeIds: ids }),
      });
      setComparedSchemes(res.comparison || []);
    } catch (err) {
      console.error('Failed to compare schemes', err);
    }
  };

  const addScheme = (schemeId: string) => {
    if (selectedIds.includes(schemeId)) return;
    if (selectedIds.length >= 3) {
      alert('You can compare at most 3 schemes simultaneously.');
      return;
    }
    const updated = [...selectedIds, schemeId];
    setSelectedIds(updated);
    loadComparison(updated);
  };

  const removeScheme = (schemeId: string) => {
    const updated = selectedIds.filter((id) => id !== schemeId);
    setSelectedIds(updated);
    loadComparison(updated);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-6 border-b border-slate-200">
        <div>
          <Link to="/schemes" className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-amber-600 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Schemes Catalog</span>
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Side-by-Side Scheme Comparison Matrix
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Compare benefits, approved eligibility conditions, and application procedures across Central and AP Government schemes.
          </p>
        </div>

        {/* Add Scheme Dropdown */}
        {selectedIds.length < 3 && (
          <div className="flex items-center space-x-2">
            <select
              onChange={(e) => {
                if (e.target.value) {
                  addScheme(e.target.value);
                  e.target.value = '';
                }
              }}
              defaultValue=""
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
            >
              <option value="" disabled>+ Add Scheme to Compare</option>
              {allSchemes
                .filter((s) => !selectedIds.includes(s.schemeId))
                .map((s) => (
                  <option key={s.schemeId} value={s.schemeId}>
                    {s.name.en} ({s.state})
                  </option>
                ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm font-semibold text-slate-500">Loading comparison matrix...</p>
        </div>
      ) : comparedSchemes.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-slate-800">No schemes selected</h3>
          <p className="text-xs text-slate-500">Select at least 2 schemes from the catalog to compare them side by side.</p>
        </div>
      ) : (
        <div className="overflow-x-auto pb-6">
          <table className="w-full bg-white rounded-xl border border-stone-200 overflow-hidden text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-5 font-bold text-slate-500 uppercase tracking-wider w-44">Feature</th>
                {comparedSchemes.map((s) => (
                  <th key={s.schemeId} className="p-5 font-bold text-slate-900 border-l border-slate-200 relative min-w-[280px]">
                    <button
                      onClick={() => removeScheme(s.schemeId)}
                      className="absolute top-3 right-3 p-1 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Remove from comparison"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                        s.state === 'Andhra Pradesh' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {s.level} ({s.state})
                      </span>
                      {s.status === 'HISTORICAL' && (
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200 uppercase">
                          Historical
                        </span>
                      )}
                      {s.status === 'UNDER_VERIFICATION' && (
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 uppercase">
                          Under Verification
                        </span>
                      )}
                      {(!s.status || s.status === 'ACTIVE') && (
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                          Active
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 mt-2">{s.name.en}</h3>
                    <div className="text-lg font-black text-amber-700 mt-1 flex items-center gap-1.5 flex-wrap">
                      <span>{s.benefitAmountINR ? `₹${s.benefitAmountINR.toLocaleString('en-IN')}` : s.benefitType}</span>
                      {s.benefitDiscrepancy?.status === 'CONFLICTING' && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 uppercase">
                          Tier Conflict
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* Category & Department */}
              <tr>
                <td className="p-5 font-bold text-slate-700 bg-slate-50/50">Category & Department</td>
                {comparedSchemes.map((s) => (
                  <td key={s.schemeId} className="p-5 border-l border-slate-200 space-y-1">
                    <span className="font-bold text-slate-800 block">{s.category}</span>
                    <span className="text-slate-500 text-[11px] block">{s.department}</span>
                  </td>
                ))}
              </tr>

              {/* Financial Benefit Details */}
              <tr>
                <td className="p-5 font-bold text-slate-700 bg-slate-50/50">Financial Assistance</td>
                {comparedSchemes.map((s) => (
                  <td key={s.schemeId} className="p-5 border-l border-slate-200 text-slate-700 leading-relaxed">
                    {s.financialBenefitDetails.en}
                  </td>
                ))}
              </tr>

              {/* Target Beneficiaries */}
              <tr>
                <td className="p-5 font-bold text-slate-700 bg-slate-50/50">Target Beneficiaries</td>
                {comparedSchemes.map((s) => (
                  <td key={s.schemeId} className="p-5 border-l border-slate-200">
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">
                      {s.targetBeneficiaries?.map((b: string, i: number) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>

              {/* Approved Deterministic Eligibility Criteria */}
              <tr>
                <td className="p-5 font-bold text-slate-700 bg-slate-50/50">Approved Eligibility Rules</td>
                {comparedSchemes.map((s) => (
                  <td key={s.schemeId} className="p-5 border-l border-slate-200 space-y-2">
                    {s.approvedRules?.length === 0 ? (
                      <span className="text-slate-400">Desk verification only</span>
                    ) : (
                      s.approvedRules?.map((r: any, idx: number) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                          <strong className="text-amber-700 font-mono block">Clause {r.clauseId}</strong>
                          <span className="text-slate-800">{r.clauseText.en}</span>
                        </div>
                      ))
                    )}
                  </td>
                ))}
              </tr>

              {/* Required Documents */}
              <tr>
                <td className="p-5 font-bold text-slate-700 bg-slate-50/50">Required Documents</td>
                {comparedSchemes.map((s) => (
                  <td key={s.schemeId} className="p-5 border-l border-slate-200">
                    <div className="space-y-1">
                      {s.requiredDocuments?.map((doc: string, idx: number) => (
                        <div key={idx} className="flex items-center space-x-1.5 text-[11px] text-slate-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{doc}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Application Mode & Portal */}
              <tr>
                <td className="p-5 font-bold text-slate-700 bg-slate-50/50">Official Application</td>
                {comparedSchemes.map((s) => (
                  <td key={s.schemeId} className="p-5 border-l border-slate-200">
                    {s.status === 'HISTORICAL' ? (
                      <div className="space-y-2">
                        <span className="inline-block px-3 py-1.5 rounded-lg text-xs font-bold text-slate-500 bg-slate-100 border border-slate-200 cursor-not-allowed">
                          Applications Closed (Historical)
                        </span>
                        {s.successorSchemeId && (
                          <div>
                            <Link
                              to={`/schemes/${s.successorSchemeId}`}
                              className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1"
                            >
                              <span>View Successor Scheme</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        )}
                      </div>
                    ) : s.status === 'UNDER_VERIFICATION' ? (
                      <span className="inline-block px-3 py-1.5 rounded-lg text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200">
                        Under Verification (Awaiting G.O.)
                      </span>
                    ) : (
                      <a
                        href={s.officialPortalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700"
                      >
                        <span>Apply Online</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
