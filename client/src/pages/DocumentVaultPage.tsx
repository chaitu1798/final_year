import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../services/api';
import { 
  FileLock2, 
  UploadCloud, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Trash2, 
  Download, 
  FileText, 
  Lock, 
  Sparkles,
  Info
} from 'lucide-react';

interface VaultDoc {
  id: string;
  documentType: string;
  originalFileName: string;
  fileSizeBytes: number;
  mimeType: string;
  ocrConfidence: number;
  rawExtractedText?: string;
  extractedFields: {
    fullName?: string;
    dob?: string;
    gender?: string;
    idLast4?: string;
    incomeReportedINR?: number;
    casteCategory?: string;
    landAcres?: number;
    issuingAuthority?: string;
  };
  isCitizenConfirmed: boolean;
  confirmedAt?: string;
  createdAt: string;
}

export const DocumentVaultPage: React.FC = () => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const [documents, setDocuments] = useState<VaultDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Upload Form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState('aadhaar');
  const [ocrLanguage, setOcrLanguage] = useState<'eng' | 'hin' | 'tel'>('eng');

  // Verification Gate Modal State
  const [verifyingDoc, setVerifyingDoc] = useState<VaultDoc | null>(null);
  const [editFields, setEditFields] = useState<any>({});
  const [confirming, setConfirming] = useState(false);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/vault`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setDocuments((data.documents || []).map((d: any) => ({ ...d, id: d.id || d._id })));
      }
    } catch {
      setError('Could not connect to document vault API');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDocuments();
    }
  }, [token]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a document file to upload');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setSuccessMsg(null);

      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('documentType', documentType);
      formData.append('ocrLanguage', ocrLanguage);

      const res = await fetch(`${API_BASE_URL}/vault/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload document');
      }

      setSuccessMsg('Document successfully uploaded & encrypted with AES-256-GCM. Please verify extracted fields.');
      setSelectedFile(null);
      await fetchDocuments();

      // Open the mandatory verification gate immediately for the uploaded document
      if (data.document) {
        setVerifyingDoc(data.document);
        setEditFields(data.document.extractedFields || {});
      }
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmVerification = async () => {
    if (!verifyingDoc) return;
    try {
      setConfirming(true);
      const res = await fetch(`${API_BASE_URL}/vault/${verifyingDoc.id}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ confirmedFields: editFields }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Verification failed');
      }

      setSuccessMsg('Verification confirmed! Your citizen profile has been synchronized with the verified document details.');
      setVerifyingDoc(null);
      await fetchDocuments();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setConfirming(false);
    }
  };

  const handleDownload = async (doc: VaultDoc) => {
    try {
      const res = await fetch(`${API_BASE_URL}/vault/${doc.id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalFileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err: any) {
      alert(err.message || 'Could not download decrypted file');
    }
  };

  const handleDelete = async (docId: string) => {
    if (!confirm('Are you sure you want to permanently delete this document from your vault?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/vault/${docId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setDocuments(documents.filter((d) => d.id !== docId));
        setSuccessMsg('Document securely removed.');
      }
    } catch {
      alert('Delete failed');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Banner */}
        <div className="bg-[#0F2942] border border-[#1e3a5f] rounded-xl p-8 text-white shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold tracking-wide border border-amber-500/30">
                <Lock className="w-3.5 h-3.5" />
                Zero-Trust Cryptographic Vault (AES-256-GCM)
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight">
                {t('nav.vault') || 'Citizen Document Vault'}
              </h1>
              <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
                Upload Aadhaar, caste certificates, income proofs, and land records. Our OCR automatically sanitizes sensitive identifiers and requests your confirmation before syncing to your welfare profile.
              </p>
            </div>
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md px-5 py-4 rounded-2xl border border-white/10">
              <ShieldCheck className="w-8 h-8 text-emerald-400 shrink-0" />
              <div className="text-xs space-y-0.5">
                <div className="font-bold text-white">Statutory Privacy Guard</div>
                <div className="text-slate-300">Aadhaar 12-digits masked to last 4</div>
              </div>
            </div>
          </div>
        </div>

        {/* Notifications */}
        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl text-sm">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Two Column Layout: Upload Card & Document List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Upload Form Card */}
          <div className="lg:col-span-1 bg-white rounded-xl p-6 shadow-sm border border-stone-200 space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">Upload New Document</h2>
                <p className="text-xs text-slate-500">Auto-OCR & encrypted storage</p>
              </div>
            </div>

            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Document Type
                </label>
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none bg-slate-50 font-medium"
                >
                  <option value="aadhaar">Aadhaar Card (UIDAI)</option>
                  <option value="income_certificate">Income Certificate (Revenue / Tahsildar)</option>
                  <option value="caste_certificate">Caste / Community Certificate</option>
                  <option value="land_record">AP Meebhoomi / Land Patta (Extent in Acres)</option>
                  <option value="pan">PAN Card (Income Tax Dept)</option>
                  <option value="bank_passbook">Bank Passbook (Account)</option>
                  <option value="ration_card">Rice / Ration Card (BPL/AAY)</option>
                  <option value="other">Other Official Document</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  OCR Text Language
                </label>
                <select
                  value={ocrLanguage}
                  onChange={(e) => setOcrLanguage(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none bg-slate-50 font-medium"
                >
                  <option value="eng">English (Standard)</option>
                  <option value="tel">Telugu (తెలుగు)</option>
                  <option value="hin">Hindi (हिन्दी)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Document File (PNG, JPG, PDF - Max 5MB)
                </label>
                <div className="border-2 border-dashed border-stone-200 hover:border-amber-500 transition-colors rounded-2xl p-6 text-center bg-slate-50/50 cursor-pointer">
                  <input
                    type="file"
                    id="docFile"
                    onChange={handleFileChange}
                    accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf"
                    className="hidden"
                  />
                  <label htmlFor="docFile" className="cursor-pointer space-y-2 block">
                    <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                    <div className="text-xs font-medium text-slate-600">
                      {selectedFile ? (
                        <span className="text-amber-600 font-bold">{selectedFile.name}</span>
                      ) : (
                        <span>Click to browse or drag file here</span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400">Protected by AES-256-GCM</div>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="w-full py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow-md shadow-amber-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Processing OCR & Encrypting...</span>
                  </>
                ) : (
                  <>
                    <FileLock2 className="w-4 h-4" />
                    <span>Upload & Encrypt</span>
                  </>
                )}
              </button>
            </form>

            <div className="bg-amber-50/70 border border-amber-200/60 rounded-2xl p-3.5 text-xs text-amber-900 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Info className="w-4 h-4 text-amber-700 shrink-0" />
                Citizen Verification Gate:
              </div>
              <p className="text-[11px] leading-relaxed text-amber-800">
                Extracted data is never applied blindly. You will be prompted to verify and edit every field before syncing.
              </p>
            </div>
          </div>

          {/* Vault Document List */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-stone-200 space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="font-bold text-slate-900 text-lg">Stored Encrypted Documents</h2>
                  <p className="text-xs text-slate-500">
                    {documents.length} document{documents.length === 1 ? '' : 's'} secured in vault
                  </p>
                </div>
                <div className="text-xs font-semibold px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
                  AES-GCM Authenticated
                </div>
              </div>

              {loading ? (
                <div className="py-12 text-center text-slate-400 space-y-3">
                  <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <div className="text-sm">Accessing encrypted vault...</div>
                </div>
              ) : documents.length === 0 ? (
                <div className="py-16 text-center space-y-3 text-slate-400">
                  <FileLock2 className="w-12 h-12 mx-auto stroke-1 text-slate-300" />
                  <div className="text-sm font-semibold text-slate-600">Your vault is currently empty</div>
                  <p className="text-xs max-w-sm mx-auto text-slate-400">
                    Upload your identity or income documents to unlock instant eligibility checks and 1-click profile pre-filling.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {documents.map((doc) => {
                    const isConfirmed = doc.isCitizenConfirmed;
                    return (
                      <div
                        key={doc.id}
                        className="p-4 rounded-2xl border border-stone-200/80 hover:border-slate-300 transition-all bg-white hover:shadow-sm space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                              <FileText className="w-5 h-5 text-amber-600" />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                                <span>{doc.originalFileName}</span>
                                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                  {doc.documentType.replace('_', ' ')}
                                </span>
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-3">
                                <span>{(doc.fileSizeBytes / 1024).toFixed(1)} KB</span>
                                <span>•</span>
                                <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                                <span>•</span>
                                <span>OCR Confidence: {doc.ocrConfidence}%</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {isConfirmed ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Verified & Synced
                              </span>
                            ) : (
                              <button
                                onClick={() => {
                                  setVerifyingDoc(doc);
                                  setEditFields(doc.extractedFields || {});
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 transition-colors"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                Verify Fields
                              </button>
                            )}

                            <button
                              onClick={() => handleDownload(doc)}
                              className="p-2 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-slate-100 transition-colors"
                              title="Download Decrypted File"
                            >
                              <Download className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handleDelete(doc.id)}
                              className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                              title="Delete from Vault"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Extracted preview tags */}
                        {doc.extractedFields && Object.keys(doc.extractedFields).length > 0 && (
                          <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {doc.extractedFields.fullName && (
                              <div>
                                <span className="text-slate-400 block text-[10px]">Name</span>
                                <span className="font-semibold text-slate-800">{doc.extractedFields.fullName}</span>
                              </div>
                            )}
                            {doc.extractedFields.idLast4 && (
                              <div>
                                <span className="text-slate-400 block text-[10px]">Masked ID</span>
                                <span className="font-semibold text-slate-800">XXXX-XXXX-{doc.extractedFields.idLast4}</span>
                              </div>
                            )}
                            {doc.extractedFields.incomeReportedINR && (
                              <div>
                                <span className="text-slate-400 block text-[10px]">Reported Income</span>
                                <span className="font-semibold text-emerald-700">₹{doc.extractedFields.incomeReportedINR.toLocaleString('en-IN')}</span>
                              </div>
                            )}
                            {doc.extractedFields.landAcres !== undefined && (
                              <div>
                                <span className="text-slate-400 block text-[10px]">Land Area</span>
                                <span className="font-semibold text-slate-800">{doc.extractedFields.landAcres} Acres</span>
                              </div>
                            )}
                            {doc.extractedFields.casteCategory && (
                              <div>
                                <span className="text-slate-400 block text-[10px]">Caste Category</span>
                                <span className="font-semibold text-slate-800">{doc.extractedFields.casteCategory}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mandatory Citizen Verification Gate Modal */}
        {verifyingDoc && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-lg border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">Citizen Verification Gate</h3>
                    <p className="text-xs text-slate-500">
                      Verify & correct OCR extracted data before updating your profile
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setVerifyingDoc(null)}
                  className="text-slate-400 hover:text-slate-600 p-2 text-sm font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                <div className="bg-slate-50 border border-stone-200 rounded-2xl p-4 text-xs space-y-1">
                  <div className="font-bold text-slate-700">Document Source:</div>
                  <div className="text-slate-600">
                    {verifyingDoc.originalFileName} ({verifyingDoc.documentType.toUpperCase()}) • OCR Confidence: {verifyingDoc.ocrConfidence}%
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={editFields.fullName || ''}
                      onChange={(e) => setEditFields({ ...editFields, fullName: e.target.value })}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth (DD/MM/YYYY)</label>
                    <input
                      type="text"
                      value={editFields.dob || ''}
                      onChange={(e) => setEditFields({ ...editFields, dob: e.target.value })}
                      placeholder="DD/MM/YYYY"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                    <select
                      value={editFields.gender || ''}
                      onChange={(e) => setEditFields({ ...editFields, gender: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other / Transgender</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Masked Identifier (Last 4 Digits Only)
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={editFields.idLast4 || ''}
                      onChange={(e) => setEditFields({ ...editFields, idLast4: e.target.value })}
                      placeholder="e.g. 1234"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Income (INR)</label>
                    <input
                      type="number"
                      value={editFields.incomeReportedINR || ''}
                      onChange={(e) => setEditFields({ ...editFields, incomeReportedINR: parseFloat(e.target.value) || 0 })}
                      placeholder="e.g. 75000"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none font-semibold text-emerald-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Caste Category</label>
                    <select
                      value={editFields.casteCategory || ''}
                      onChange={(e) => setEditFields({ ...editFields, casteCategory: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                    >
                      <option value="">Select Category</option>
                      <option value="General">General / OC</option>
                      <option value="OBC">OBC / BC</option>
                      <option value="SC">SC (Scheduled Caste)</option>
                      <option value="ST">ST (Scheduled Tribe)</option>
                      <option value="EWS">EWS</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Land Ownership (Acres)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={editFields.landAcres !== undefined ? editFields.landAcres : ''}
                      onChange={(e) => setEditFields({ ...editFields, landAcres: parseFloat(e.target.value) || 0 })}
                      placeholder="e.g. 2.5"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Issuing Authority</label>
                    <input
                      type="text"
                      value={editFields.issuingAuthority || ''}
                      onChange={(e) => setEditFields({ ...editFields, issuingAuthority: e.target.value })}
                      placeholder="e.g. Tahsildar / Revenue Dept"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setVerifyingDoc(null)}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmVerification}
                  disabled={confirming}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2"
                >
                  {confirming ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Updating Profile...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm & Sync to My Profile</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
