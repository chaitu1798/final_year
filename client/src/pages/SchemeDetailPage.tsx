import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiRequest } from '../services/api';
import { 
  ExternalLink, 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  ArrowLeft, 
  Scale
} from 'lucide-react';

export const SchemeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { i18n } = useTranslation();

  const [scheme, setScheme] = useState<any>(null);
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await apiRequest(`/schemes/${id}`);
        setScheme(res.scheme);
        setRules(res.rules || []);
      } catch (err) {
        setError('Failed to load scheme details.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-sm font-semibold text-slate-500">Loading verified government scheme specifications...</p>
      </div>
    );
  }

  if (error || !scheme) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="p-6 bg-red-50 text-red-700 rounded-2xl border border-red-200">
          {error || 'Scheme not found.'}
        </div>
        <Link to="/schemes" className="inline-flex items-center space-x-1.5 text-amber-600 font-bold text-sm">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Schemes Catalog</span>
        </Link>
      </div>
    );
  }

  const currentLang = i18n.language as 'en' | 'hi' | 'te';
  const localizedName = scheme.name[currentLang] || scheme.name.en;
  const localizedDesc = scheme.shortDescription[currentLang] || scheme.shortDescription.en;
  const localizedBenefit = scheme.financialBenefitDetails[currentLang] || scheme.financialBenefitDetails.en;
  const localizedProcedure = scheme.applicationProcedure[currentLang] || scheme.applicationProcedure.en;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumb */}
      <Link to="/schemes" className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-amber-600">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to All Schemes</span>
      </Link>

      {/* Main Header Card */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-stone-200 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <span className={`text-xs font-bold px-3 py-1 rounded-md uppercase tracking-wider ${
              scheme.state === 'Andhra Pradesh'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-blue-50 text-blue-700 border border-blue-200'
            }`}>
              {scheme.level === 'State' ? 'Andhra Pradesh State Flagship' : 'Central Government Scheme'}
            </span>
            <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md">
              {scheme.category}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            {scheme.status === 'HISTORICAL' ? (
              <span className="text-xs font-extrabold text-purple-800 bg-purple-50 border border-purple-200 px-3 py-1 rounded-md uppercase">
                Historical Scheme
              </span>
            ) : scheme.status === 'UNDER_VERIFICATION' ? (
              <span className="text-xs font-extrabold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-md uppercase">
                Under Verification
              </span>
            ) : (
              <div className="flex items-center space-x-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-md">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Verified Active Scheme</span>
              </div>
            )}
          </div>
        </div>

        {scheme.status === 'HISTORICAL' && (
          <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 text-xs space-y-2">
            <div className="font-bold text-sm flex items-center space-x-1.5">
              <span>⚠️ Historical Scheme Status</span>
            </div>
            <p className="leading-relaxed">
              This programme was implemented under the previous state administration (2019–2024) and is not currently accepting new applications.
            </p>
            {scheme.successorSchemeId && (
              <div className="pt-2 border-t border-purple-200/60 font-semibold">
                Official Current Successor Programme:{' '}
                <Link to={`/schemes/${scheme.successorSchemeId}`} className="font-bold underline text-purple-700 hover:text-purple-900">
                  View {scheme.successorSchemeId} Details &rarr;
                </Link>
              </div>
            )}
          </div>
        )}

        {scheme.status === 'UNDER_VERIFICATION' && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
            <div className="font-bold text-sm">
              <span>⏳ Status: Under Administrative Verification</span>
            </div>
            <p className="leading-relaxed">
              Current official government evidence or continuation guidelines are awaiting publication. Displayed eligibility criteria reflect draft or historical data and have not been confirmed as active law.
            </p>
          </div>
        )}

        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {localizedName}
          </h1>
          {currentLang !== 'en' && (
            <p className="text-sm font-semibold text-slate-400 mt-1">
              {scheme.name.en}
            </p>
          )}
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            {localizedDesc}
          </p>
        </div>

        {/* Benefits Highlight Box */}
        <div className="bg-gradient-to-tr from-amber-50 to-amber-100/60 p-6 rounded-2xl border border-amber-200/80 space-y-3">
          <div className="text-xs font-bold text-amber-800 uppercase tracking-wider">
            Entitled Benefits & Financial Support
          </div>
          <div className="text-2xl font-black text-amber-900">
            {scheme.benefitAmountINR ? `₹${scheme.benefitAmountINR.toLocaleString('en-IN')}` : scheme.benefitType}
          </div>
          <p className="text-xs text-amber-950 leading-relaxed">
            {localizedBenefit}
          </p>

          {scheme.benefitDiscrepancy?.status === 'CONFLICTING' && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 text-xs space-y-2">
              <div className="font-extrabold uppercase tracking-wide text-rose-800">
                ⚠️ Benefit Tier Status: CONFLICTING
              </div>
              <p className="leading-relaxed">{scheme.benefitDiscrepancy.note}</p>
              <ul className="list-disc pl-4 space-y-1 text-[11px]">
                {scheme.benefitDiscrepancy.conflictingSources?.map((src: any, i: number) => (
                  <li key={i}>
                    <strong>₹{src.amountINR.toLocaleString('en-IN')}/mo</strong> — {src.source} (
                    <a href={src.url} target="_blank" rel="noreferrer" className="underline text-rose-700">
                      Source
                    </a>
                    )
                  </li>
                ))}
              </ul>
            </div>
          )}

          {Array.isArray(scheme.interestRateHistory) && scheme.interestRateHistory.length > 0 && (
            <div className="p-4 rounded-xl bg-white/80 border border-amber-200 text-xs space-y-2">
              <div className="font-bold text-slate-800 uppercase tracking-wide">
                Quarterly Interest Rate Schedule (Time-Bound)
              </div>
              <div className="space-y-1">
                {scheme.interestRateHistory.map((item: any, i: number) => (
                  <div key={i} className="flex justify-between text-[11px] text-slate-700 border-b border-slate-100 pb-1 last:border-0">
                    <span>{item.period}</span>
                    <span className="font-bold text-amber-800">{item.ratePercent}% p.a. ({item.notificationRef})</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* CTA Group */}
        <div className="flex flex-wrap gap-4 pt-2">
          {scheme.status === 'HISTORICAL' ? (
            <div className="flex items-center space-x-2 px-6 py-3 rounded-xl text-sm font-bold text-slate-500 bg-slate-100 border border-slate-200 cursor-not-allowed">
              <span>Applications Closed (Historical Programme)</span>
            </div>
          ) : scheme.status === 'UNDER_VERIFICATION' ? (
            <div className="flex items-center space-x-2 px-6 py-3 rounded-xl text-sm font-bold text-amber-800 bg-amber-50 border border-amber-200 cursor-not-allowed">
              <span>Under Verification (Pending Gazette)</span>
            </div>
          ) : (
            <a
              href={scheme.officialPortalUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center space-x-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-600/20 transition-all hover:scale-105"
            >
              <span>Apply on Official Portal</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          )}

          <Link
            to={`/eligibility?schemeId=${scheme.schemeId}`}
            className="flex items-center space-x-2 px-6 py-3 rounded-xl text-sm font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
          >
            <Scale className="w-4 h-4 text-amber-600" />
            <span>Check My Eligibility</span>
          </Link>
        </div>
      </div>

      {/* Grid: Approved Rules & Requirements */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Approved Eligibility Rules */}
        <div className="bg-white rounded-xl p-6 border border-stone-200 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2 pb-3 border-b border-slate-100">
            <Scale className="w-5 h-5 text-amber-600" />
            <span>Approved Deterministic Rules ({rules.length})</span>
          </h2>

          {rules.length === 0 ? (
            <p className="text-xs text-slate-500">No approved eligibility clauses registered yet.</p>
          ) : (
            <div className="space-y-4">
              {rules.map((rule, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex justify-between items-start gap-2 flex-wrap">
                    <span className="text-[11px] font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      Clause {rule.clauseId}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {rule.requiresOfficialVerification && (
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded uppercase">
                          External Verification: {rule.verificationAgency || 'Dept DB'}
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded uppercase">
                        {rule.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                    "{rule.clauseText.en}"
                  </p>
                  <p className="text-[11px] text-slate-500 italic">
                    Legal Citation: {rule.legalSourceReference}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Required Documents Checklist */}
        <div className="bg-white rounded-xl p-6 border border-stone-200 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2 pb-3 border-b border-slate-100">
            <FileText className="w-5 h-5 text-amber-600" />
            <span>Required Documents</span>
          </h2>

          <div className="space-y-2.5">
            {scheme.requiredDocuments?.map((doc: string, idx: number) => (
              <div key={idx} className="flex items-center space-x-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-semibold text-slate-800">{doc}</span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-700 uppercase mb-2">Application Procedure</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {localizedProcedure}
            </p>
          </div>
        </div>
      </div>

      {/* Official Provenance Details */}
      <div className="bg-[#0F2942] text-white rounded-xl p-6 sm:p-8 border border-[#1e3a5f] space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">
          Official Government Source Provenance
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          The information and deterministic rules for this scheme were verified by our civic engineering team directly from official gazettes and portals.
        </p>
        <div className="pt-2 flex flex-wrap gap-4 text-xs font-mono text-slate-300">
          <div>
            <strong className="text-slate-400">Scheme Status:</strong>{' '}
            <span className={`px-2 py-0.5 rounded font-bold ${
              scheme.status === 'HISTORICAL'
                ? 'bg-purple-900 text-purple-200'
                : scheme.status === 'UNDER_VERIFICATION'
                ? 'bg-amber-900 text-amber-200'
                : 'bg-emerald-900 text-emerald-200'
            }`}>
              {scheme.status || 'ACTIVE'}
            </span>
          </div>
          {scheme.successorSchemeId && (
            <div>
              <strong className="text-slate-400">Successor Scheme:</strong>{' '}
              <Link to={`/schemes/${scheme.successorSchemeId}`} className="text-amber-400 underline font-bold">
                {scheme.successorSchemeId}
              </Link>
            </div>
          )}
          {scheme.ruleEffectivePeriod && (
            <div>
              <strong className="text-slate-400">Rule Effective Period:</strong>{' '}
              <span className="text-slate-200">{scheme.ruleEffectivePeriod}</span>
            </div>
          )}
          {scheme.effectiveFrom && (
            <div>
              <strong className="text-slate-400">Effective From:</strong>{' '}
              <span className="text-slate-200">{scheme.effectiveFrom}</span>
            </div>
          )}
          {scheme.effectiveTo && (
            <div>
              <strong className="text-slate-400">Effective To:</strong>{' '}
              <span className="text-slate-200">{scheme.effectiveTo}</span>
            </div>
          )}
          {scheme.sourceDocumentReference && (
            <div className="w-full">
              <strong className="text-slate-400">Source Document Reference:</strong>{' '}
              <span className="text-amber-200 font-sans">{scheme.sourceDocumentReference}</span>
            </div>
          )}
          <div>
            <strong className="text-slate-400">Official Portal:</strong>{' '}
            <a href={scheme.officialPortalUrl} target="_blank" rel="noreferrer" className="underline hover:text-amber-400">
              {scheme.officialPortalUrl}
            </a>
          </div>
          <div>
            <strong className="text-slate-400">Source Gazette:</strong>{' '}
            <a href={scheme.officialSourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-amber-400">
              {scheme.officialSourceUrl}
            </a>
          </div>
          <div>
            <strong className="text-slate-400">Last Verified Date:</strong>{' '}
            {new Date(scheme.lastVerifiedDate).toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  );
};
