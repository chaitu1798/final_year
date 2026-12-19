import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { 
  Scale, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  XCircle, 
  ArrowRight, 
  ExternalLink, 
  RefreshCw
} from 'lucide-react';

export const EligibilityPage: React.FC = () => {
  const { user } = useAuth();

  const [mode, setMode] = useState<'saved' | 'custom'>(user ? 'saved' : 'custom');
  const [profile, setProfile] = useState<any>({
    age: 42,
    gender: 'male',
    state: 'Andhra Pradesh',
    occupation: 'farmer',
    isFarmer: true,
    landOwnershipAcres: 2.5,
    annualIncomeINR: 120000,
    isBPLCardHolder: true,
    casteCategory: 'OBC',
    isIncomeTaxPayer: false,
    hasGirlChild: true,
    girlChildAge: 9,
  });

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && mode === 'saved') {
      const loadProfile = async () => {
        try {
          const res = await apiRequest('/profile');
          if (res.data.profile) {
            setProfile(res.data.profile);
            runEvaluation(res.data.profile);
          }
        } catch (err) {
          console.warn('Could not load saved profile, falling back to ad-hoc', err);
        }
      };
      loadProfile();
    } else {
      runEvaluation(profile);
    }
  }, [mode]);

  const runEvaluation = async (evalProfile: any) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/eligibility/evaluate', {
        method: 'POST',
        body: JSON.stringify(evalProfile),
      });
      setResults(res);
    } catch (err) {
      setError((err as Error).message || 'Failed to evaluate eligibility');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runEvaluation(profile);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-md bg-stone-100 text-stone-700 text-[11px] font-mono font-bold uppercase tracking-wider mb-2 border border-stone-200">
            <Scale className="w-3.5 h-3.5 text-[#0F2942]" />
            <span>Deterministic Rule Engine</span>
          </div>
          <h1 className="text-3xl font-extrabold text-stone-950 tracking-[-0.025em]">
            Government Scheme Eligibility Verification
          </h1>
          <p className="text-sm text-stone-600 mt-1 max-w-2xl">
            Kleene 3-valued boolean rule evaluation against approved statutory clauses. An AI model never decides your financial eligibility.
          </p>
        </div>

        {/* Toggle Mode */}
        {user && (
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setMode('saved')}
              className={`px-4 py-2 rounded-lg transition-all ${
                mode === 'saved' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              My Saved Profile
            </button>
            <button
              onClick={() => setMode('custom')}
              className={`px-4 py-2 rounded-lg transition-all ${
                mode === 'custom' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Ad-Hoc Evaluation
            </button>
          </div>
        )}
      </div>

      {/* Ad-Hoc Parameter Controls (Visible if mode === 'custom') */}
      {mode === 'custom' && (
        <form onSubmit={handleCustomSubmit} className="bg-white rounded-xl p-6 border border-stone-200 space-y-6">
          <div className="flex justify-between items-center pb-3 border-b border-stone-100">
            <h2 className="text-sm font-bold text-stone-950 uppercase tracking-wide">
              Interactive Profile Parameters
            </h2>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center space-x-2 px-5 py-2 rounded-lg text-xs font-bold text-white bg-[#0F2942] hover:bg-[#163a5c] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Re-Evaluate Rules</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">State</label>
              <select
                value={profile.state}
                onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="Andhra Pradesh">Andhra Pradesh</option>
                <option value="Telangana">Telangana</option>
                <option value="All">Other State</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Age</label>
              <input
                type="number"
                value={profile.age}
                onChange={(e) => setProfile({ ...profile, age: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Occupation</label>
              <select
                value={profile.occupation}
                onChange={(e) => {
                  const occ = e.target.value;
                  setProfile({ ...profile, occupation: occ, isFarmer: occ === 'farmer' });
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="farmer">Farmer</option>
                <option value="daily_wage">Daily Wage Worker</option>
                <option value="student">Student</option>
                <option value="self_employed">Self Employed / Vendor</option>
                <option value="unemployed">Unemployed</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Annual Income (₹)</label>
              <input
                type="number"
                value={profile.annualIncomeINR}
                onChange={(e) => setProfile({ ...profile, annualIncomeINR: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>

            {profile.isFarmer && (
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Land (Acres)</label>
                <input
                  type="number"
                  step="0.1"
                  value={profile.landOwnershipAcres}
                  onChange={(e) => setProfile({ ...profile, landOwnershipAcres: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Caste Category</label>
              <select
                value={profile.casteCategory}
                onChange={(e) => setProfile({ ...profile, casteCategory: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="General">General / OC</option>
                <option value="OBC">BC / OBC</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Gender</label>
              <select
                value={profile.gender}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            <div className="flex items-center space-x-3 pt-5">
              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.isBPLCardHolder}
                  onChange={(e) => setProfile({ ...profile, isBPLCardHolder: e.target.checked })}
                  className="rounded text-amber-600 focus:ring-amber-500"
                />
                <span className="font-semibold text-slate-700">BPL Card</span>
              </label>

              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.isIncomeTaxPayer}
                  onChange={(e) => setProfile({ ...profile, isIncomeTaxPayer: e.target.checked })}
                  className="rounded text-amber-600 focus:ring-amber-500"
                />
                <span className="font-semibold text-slate-700">Tax Payer</span>
              </label>
            </div>
          </div>
        </form>
      )}

      {/* Summary Scoreboard */}
      {results && results.summary && (
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-4">
          <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200 text-center">
            <span className="text-2xl font-black text-emerald-700 block">
              {results.summary.totalEligible}
            </span>
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
              Verified Eligible
            </span>
          </div>

          <div className="bg-indigo-50 rounded-2xl p-4 border border-indigo-200 text-center">
            <span className="text-2xl font-black text-indigo-700 block">
              {results.summary.totalOfficialVerificationRequired ?? 0}
            </span>
            <span className="text-xs font-bold text-indigo-800 uppercase tracking-wide">
              Official Check Req
            </span>
          </div>

          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 text-center">
            <span className="text-2xl font-black text-amber-700 block">
              {results.summary.totalPotentiallyEligible}
            </span>
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wide">
              Potentially Eligible
            </span>
          </div>

          <div className="bg-slate-100 rounded-2xl p-4 border border-slate-200 text-center">
            <span className="text-2xl font-black text-slate-700 block">
              {results.summary.totalNotEligible}
            </span>
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">
              Not Eligible
            </span>
          </div>

          <div className="bg-blue-50 rounded-2xl p-4 border border-blue-200 text-center">
            <span className="text-2xl font-black text-blue-700 block">
              {results.summary.totalManualVerification}
            </span>
            <span className="text-xs font-bold text-blue-800 uppercase tracking-wide">
              Manual Check
            </span>
          </div>

          <div className="bg-purple-50 rounded-2xl p-4 border border-purple-200 text-center col-span-2 sm:col-span-1">
            <span className="text-2xl font-black text-purple-700 block">
              {results.summary.totalEvaluated}
            </span>
            <span className="text-xs font-bold text-purple-800 uppercase tracking-wide">
              Total Inspected
            </span>
          </div>
        </div>
      )}

      {/* Results Listing */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm font-semibold text-slate-500">Evaluating deterministic AST rules against active catalog...</p>
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 text-red-700 rounded-2xl text-center text-sm font-semibold border border-red-200">
          {error}
        </div>
      ) : results && results.results ? (
        <div className="space-y-12">
          {/* 1. Eligible Schemes */}
          {results.results.eligible.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center space-x-2 pb-2 border-b border-emerald-200">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                <h2 className="text-xl font-bold text-slate-900">
                  Qualifying Schemes ({results.results.eligible.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {results.results.eligible.map((s: any) => (
                  <div
                    key={s.schemeId}
                    className="bg-white rounded-3xl p-6 border-2 border-emerald-300 shadow-sm hover:shadow-md transition-shadow space-y-4"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wide">
                            ELIGIBLE (100% Deterministic Match)
                          </span>
                          {s.status === 'HISTORICAL' && (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 uppercase">
                              Historical (Closed)
                            </span>
                          )}
                          {s.status === 'UNDER_VERIFICATION' && (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 uppercase">
                              Under Verification
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mt-1">
                          {s.name.en}
                        </h3>
                        <p className="text-xs text-slate-500">{s.department}</p>
                        {s.successorSchemeId && (
                          <p className="text-[11px] text-purple-700 font-semibold mt-0.5">
                            Successor Scheme:{' '}
                            <Link to={`/schemes/${s.successorSchemeId}`} className="underline font-bold">
                              {s.successorSchemeId}
                            </Link>
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-black text-emerald-700 block">
                          {s.benefitAmountINR ? `₹${s.benefitAmountINR.toLocaleString('en-IN')}` : s.benefitType}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-emerald-50/70 rounded-xl space-y-1 text-xs text-emerald-950">
                      <div className="font-bold flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Satisfied Conditions:</span>
                      </div>
                      <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                        {s.conditionsSatisfied.map((cond: string, idx: number) => (
                          <li key={idx}>{cond}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <Link
                        to={`/schemes/${s.schemeId}`}
                        className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center space-x-1"
                      >
                        <span>View Scheme Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>

                      {s.status === 'HISTORICAL' ? (
                        <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">
                          Applications Closed (Historical)
                        </span>
                      ) : s.status === 'UNDER_VERIFICATION' ? (
                        <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                          Under Verification
                        </span>
                      ) : (
                        <a
                          href={s.officialPortalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center space-x-1 text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                        >
                          <span>Official Portal</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 1B. Official Verification Required Schemes */}
          {results.results.officialVerificationRequired?.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center space-x-2 pb-2 border-b border-indigo-200">
                <AlertCircle className="w-6 h-6 text-indigo-600" />
                <h2 className="text-xl font-bold text-slate-900">
                  Official External Verification Required ({results.results.officialVerificationRequired.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {results.results.officialVerificationRequired.map((s: any) => (
                  <div
                    key={s.schemeId}
                    className="bg-white rounded-3xl p-6 border-2 border-indigo-200 shadow-sm space-y-4"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 uppercase tracking-wide">
                            OFFICIAL VERIFICATION REQUIRED
                          </span>
                          {s.benefitDiscrepancy?.status === 'CONFLICTING' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 uppercase">
                              Benefit Tier Conflicting
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mt-1">{s.name.en}</h3>
                        <p className="text-xs text-slate-500">{s.department}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-black text-indigo-700 block">
                          {s.benefitAmountINR ? `₹${s.benefitAmountINR.toLocaleString('en-IN')}` : s.benefitType}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-indigo-50/70 rounded-xl space-y-1 text-xs text-indigo-950">
                      <div className="font-bold">Pending External Departmental Verification:</div>
                      <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                        {s.conditionsRequiringOfficialVerification?.map((cond: string, idx: number) => (
                          <li key={idx}>{cond}</li>
                        ))}
                      </ul>
                    </div>

                    {s.benefitDiscrepancy?.status === 'CONFLICTING' && (
                      <p className="text-[11px] text-rose-800 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                        {s.benefitDiscrepancy.note}
                      </p>
                    )}

                    <div className="pt-2 flex items-center justify-between">
                      <Link
                        to={`/schemes/${s.schemeId}`}
                        className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center space-x-1"
                      >
                        <span>View Scheme & Citations</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. Potentially Eligible Schemes (With Follow-Up Questions!) */}
          {results.results.potentiallyEligible.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center space-x-2 pb-2 border-b border-amber-200">
                <AlertCircle className="w-6 h-6 text-amber-600" />
                <h2 className="text-xl font-bold text-slate-900">
                  Potentially Qualifying Schemes ({results.results.potentiallyEligible.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {results.results.potentiallyEligible.map((s: any) => (
                  <div
                    key={s.schemeId}
                    className="bg-white rounded-3xl p-6 border-2 border-amber-200 shadow-sm space-y-4"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 uppercase tracking-wide">
                          POTENTIALLY ELIGIBLE
                        </span>
                        <h3 className="text-lg font-bold text-slate-900 mt-1">
                          {s.name.en}
                        </h3>
                        <p className="text-xs text-slate-500">{s.department}</p>
                      </div>
                    </div>

                    {s.followUpQuestion && (
                      <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 space-y-1">
                        <span className="text-[10px] font-bold text-amber-800 uppercase flex items-center space-x-1">
                          <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Missing Profile Information Needed</span>
                        </span>
                        <p className="text-xs font-semibold text-amber-950">
                          {s.followUpQuestion}
                        </p>
                      </div>
                    )}

                    <div className="space-y-1 text-[11px] text-slate-600">
                      <p><strong>Missing Parameters:</strong> {s.missingFields.join(', ')}</p>
                    </div>

                    <div className="pt-2 flex justify-between items-center">
                      <Link
                        to="/profile"
                        className="text-xs font-bold text-amber-600 hover:text-amber-700"
                      >
                        Complete Profile &rarr;
                      </Link>
                      <Link
                        to={`/schemes/${s.schemeId}`}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        Inspect Criteria
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Ineligible Schemes */}
          {results.results.notEligible.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center space-x-2 pb-2 border-b border-slate-200">
                <XCircle className="w-5 h-5 text-slate-400" />
                <h2 className="text-lg font-bold text-slate-700">
                  Disqualified Schemes ({results.results.notEligible.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {results.results.notEligible.map((s: any) => (
                  <div key={s.schemeId} className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                    <h3 className="font-bold text-slate-800">{s.name.en}</h3>
                    <p className="text-red-700 text-[11px] font-semibold">
                      Reason: {s.conditionsViolated[0] || 'Condition criteria not met'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
