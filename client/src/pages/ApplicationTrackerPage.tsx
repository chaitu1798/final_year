import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../services/api';
import { 
  Layers, 
  Plus, 
  Search, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Trash2,
  ArrowUpRight
} from 'lucide-react';

interface ApplicationItem {
  _id: string;
  schemeId: {
    _id: string;
    schemeId: string;
    name: { en: string; hi: string; te: string };
    category: string;
    level: string;
    officialPortalUrl: string;
  };
  applicationReferenceNumber: string;
  submissionDate: string;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'disbursed';
  statusHistory: Array<{
    status: string;
    timestamp: string;
    note?: string;
  }>;
  deadlineDate?: string;
  appliedThrough: string;
  notes?: string;
  createdAt: string;
}

const STAGES = [
  { key: 'draft', label: 'Draft' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'disbursed', label: 'Disbursed' },
];

export const ApplicationTrackerPage: React.FC = () => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [schemes, setSchemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    schemeId: '',
    applicationReferenceNumber: '',
    status: 'submitted',
    appliedThrough: 'Village / Ward Sachivalayam',
    deadlineDate: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/applications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setApplications(data.applications || []);
      }
    } catch (err) {
      console.error('Failed to load applications', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSchemes = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes`);
      const data = await res.json();
      if (res.ok) {
        setSchemes(data.schemes || []);
      }
    } catch (err) {
      console.error('Failed to fetch schemes', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchApplications();
      fetchSchemes();
    }
  }, [token]);

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.schemeId || !formData.applicationReferenceNumber) {
      alert('Please select a scheme and enter reference number');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`${API_BASE_URL}/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create application');
      }

      setShowModal(false);
      setFormData({
        schemeId: '',
        applicationReferenceNumber: '',
        status: 'submitted',
        appliedThrough: 'Village / Ward Sachivalayam',
        deadlineDate: '',
        notes: '',
      });
      await fetchApplications();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceStatus = async (appId: string, currentStatus: string) => {
    const stageOrder = ['draft', 'submitted', 'under_review', 'approved', 'disbursed'];
    const currIdx = stageOrder.indexOf(currentStatus);
    if (currIdx === -1 || currIdx >= stageOrder.length - 1) return;

    const nextStatus = stageOrder[currIdx + 1];
    try {
      const res = await fetch(`${API_BASE_URL}/applications/${appId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: nextStatus,
          note: `Advanced to ${nextStatus.replace('_', ' ').toUpperCase()}`,
        }),
      });

      if (res.ok) {
        await fetchApplications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (appId: string) => {
    if (!confirm('Remove this application from tracking?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/applications/${appId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setApplications(applications.filter((a) => a._id !== appId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredApps = applications.filter((app) => {
    const matchesSearch =
      app.applicationReferenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.schemeId?.name?.en?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStageIndex = (status: string) => {
    if (status === 'rejected') return -1;
    return STAGES.findIndex((s) => s.key === status);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Banner */}
        <div className="bg-[#0F2942] border border-[#1e3a5f] rounded-xl p-8 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-200 text-xs font-semibold">
              <Clock className="w-3.5 h-3.5" />
              Automated Deadline & Status Alerts
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              {t('nav.tracker') || 'Application Lifecycle Tracker'}
            </h1>
            <p className="text-amber-100/80 text-sm max-w-xl">
              Track your central and state scheme applications through the 5-stage lifecycle. Get scheduled notifications before crucial deadlines.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-slate-900 font-bold text-sm hover:bg-amber-50 shadow-lg shadow-black/10 transition-all hover:scale-105 shrink-0"
          >
            <Plus className="w-4 h-4 text-amber-600" />
            <span>Track New Application</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reference # or scheme..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
            {['all', 'submitted', 'under_review', 'approved', 'disbursed', 'rejected'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Applications List */}
        {loading ? (
          <div className="py-20 text-center text-slate-400 space-y-3">
            <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <div className="text-sm">Loading applications...</div>
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-stone-200 space-y-4">
            <Layers className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="font-bold text-slate-800 text-lg">No Applications Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              You are not currently tracking any applications under this filter. Click &quot;Track New Application&quot; to begin.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredApps.map((app) => {
              const currentStageIdx = getStageIndex(app.status);
              const isRejected = app.status === 'rejected';

              // Deadline days calculation
              let deadlineDaysLeft: number | null = null;
              if (app.deadlineDate) {
                const diff = new Date(app.deadlineDate).getTime() - Date.now();
                deadlineDaysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));
              }

              return (
                <div
                  key={app._id}
                  className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-6 hover:border-slate-300 transition-all"
                >
                  {/* Top Bar: Scheme Info & Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                          {app.schemeId?.level || 'Govt Scheme'}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                          Ref: <strong className="text-slate-800">{app.applicationReferenceNumber}</strong>
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {app.schemeId?.name?.en || 'Government Scheme Application'}
                      </h2>
                      <div className="text-xs text-slate-500 flex items-center gap-3">
                        <span>Channel: {app.appliedThrough}</span>
                        <span>•</span>
                        <span>Submitted: {new Date(app.submissionDate).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {deadlineDaysLeft !== null && deadlineDaysLeft >= 0 && (
                        <div
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                            deadlineDaysLeft <= 3
                              ? 'bg-red-50 text-red-700 border border-red-200 animate-pulse'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Deadline: {deadlineDaysLeft} days left</span>
                        </div>
                      )}

                      {/* Advance Stage button */}
                      {app.status !== 'disbursed' && !isRejected && (
                        <button
                          onClick={() => handleAdvanceStatus(app._id, app.status)}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <span>Next Stage</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(app._id)}
                        className="p-2 text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition-colors"
                        title="Delete application"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* 5-Stage Visual Progress Timeline */}
                  {!isRejected ? (
                    <div className="py-4">
                      <div className="grid grid-cols-5 relative">
                        {/* Connecting Line */}
                        <div className="absolute top-4 left-[10%] right-[10%] h-1 bg-slate-100 -z-0">
                          <div
                            className="h-full bg-emerald-500 transition-all duration-500"
                            style={{
                              width: `${(Math.max(0, currentStageIdx) / (STAGES.length - 1)) * 100}%`,
                            }}
                          ></div>
                        </div>

                        {STAGES.map((st, idx) => {
                          const isCompleted = idx <= currentStageIdx;
                          const isCurrent = idx === currentStageIdx;

                          return (
                            <div key={st.key} className="flex flex-col items-center relative z-10 space-y-2">
                              <div
                                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                                  isCompleted
                                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 ring-4 ring-emerald-50'
                                    : 'bg-white text-slate-400 border-2 border-stone-200'
                                }`}
                              >
                                {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                              </div>
                              <span
                                className={`text-xs font-semibold text-center ${
                                  isCurrent
                                    ? 'text-emerald-700 font-bold'
                                    : isCompleted
                                    ? 'text-slate-800'
                                    : 'text-slate-400'
                                }`}
                              >
                                {st.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-700 text-sm">
                      <XCircle className="w-5 h-5 shrink-0" />
                      <div>
                        <strong>Application Rejected:</strong> Please review officer remarks in the timeline below or contact your local Sachivalayam.
                      </div>
                    </div>
                  )}

                  {/* Status History Timeline Audit */}
                  <div className="bg-slate-50/80 rounded-2xl p-4 text-xs space-y-2 border border-slate-100">
                    <div className="font-bold text-slate-700">Milestone Audit Log:</div>
                    <div className="space-y-1.5">
                      {app.statusHistory.map((h, i) => (
                        <div key={i} className="flex items-center justify-between text-slate-600">
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                            <span className="font-semibold uppercase tracking-wider text-[10px] text-slate-800">
                              {h.status.replace('_', ' ')}:
                            </span>
                            <span>{h.note || 'Status updated'}</span>
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {new Date(h.timestamp).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal: Track New Application */}
        {showModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-lg border border-stone-200 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-900 text-lg">Track New Scheme Application</h3>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateApplication} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Welfare Scheme *
                  </label>
                  <select
                    value={formData.schemeId}
                    onChange={(e) => setFormData({ ...formData, schemeId: e.target.value })}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-slate-50 font-medium"
                  >
                    <option value="">-- Choose Scheme --</option>
                    {schemes.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name.en} ({s.level})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Application Reference Number *
                  </label>
                  <input
                    type="text"
                    value={formData.applicationReferenceNumber}
                    onChange={(e) => setFormData({ ...formData, applicationReferenceNumber: e.target.value })}
                    placeholder="e.g. AP-YSRRB-2026-98124"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-slate-50 font-medium"
                  >
                    <option value="submitted">Submitted</option>
                    <option value="draft">Draft</option>
                    <option value="under_review">Under Review</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Submission Channel
                  </label>
                  <input
                    type="text"
                    value={formData.appliedThrough}
                    onChange={(e) => setFormData({ ...formData, appliedThrough: e.target.value })}
                    placeholder="e.g. Village Secretariat, MeeSeva, Online Portal"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Application Deadline Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={formData.deadlineDate}
                    onChange={(e) => setFormData({ ...formData, deadlineDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Notes / Remarks
                  </label>
                  <textarea
                    rows={2}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="e.g. Handed physical patta documents to VRO"
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow-md shadow-amber-600/20 disabled:opacity-50"
                  >
                    {submitting ? 'Registering...' : 'Register Application'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
