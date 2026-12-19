import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../services/api';
import { Link } from 'react-router-dom';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  Bot,
  User,
  ExternalLink,
  HelpCircle,
  ShieldAlert,
  Languages,
  ArrowRight
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  schemes?: Array<{
    id: string;
    slug: string;
    name: string;
    category: string;
    level: string;
    officialPortalUrl: string;
    verdict?: string;
    explanation?: string;
  }>;
  suggestedFollowUp?: string;
  timestamp: Date;
}

export const ChatAssistantPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { token, user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeLang, setActiveLang] = useState<'en' | 'hi' | 'te'>((i18n.language as any) || 'en');
  const [isListening, setIsListening] = useState(false);
  const [liveExtractedProfile, setLiveExtractedProfile] = useState<any>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const chatStorageKey = `yojana_chat_${user?.id || 'guest'}`;

  // Initialize from MongoDB /api/v1/chat/history when authenticated, else localStorage guest fallback
  useEffect(() => {
    let active = true;
    const welcomeTexts: Record<'en' | 'hi' | 'te', string> = {
      en: `Namaste${user ? ' ' + user.name : ''}! I am your YojanaSahayak AI Assistant. Tell me about your life situation (e.g. your occupation, state, annual income, land ownership), and I will search verified Central and Andhra Pradesh government schemes for you.`,
      hi: `नमस्ते${user ? ' ' + user.name : ''}! मैं आपका योजनासहायक एआई सहायक हूँ। मुझे अपनी स्थिति (जैसे आपका व्यवसाय, राज्य, वार्षिक आय, भूमि स्वामित्व) बताएं, और मैं आपके लिए केंद्र और आंध्र प्रदेश सरकार की सत्यापित योजनाओं की जानकारी दूंगा।`,
      te: `నమస్కారం${user ? ' ' + user.name : ''}! నేను మీ యోజనాసహాయక్ AI సహాయకుడిని. మీ వృత్తి, రాష్ట్రం, వార్షిక ఆదాయం, లేదా భూమి వివరాలను తెలియజేయండి; నేను మీ కోసం కేంద్ర మరియు ఆంధ్రప్రదేశ్ ప్రభుత్వ సంక్షేమ పథకాలను శోధిస్తాను.`,
    };

    const loadHistory = async () => {
      if (token && user) {
        try {
          const res = await fetch(`${API_BASE_URL}/chat/history`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok && active) {
            const data = await res.json();
            if (Array.isArray(data.messages) && data.messages.length > 0) {
              setMessages(
                data.messages.map((m: any) => ({
                  id: m.id,
                  sender: m.role === 'user' ? 'user' : 'assistant',
                  text: m.content,
                  schemes: m.schemes,
                  suggestedFollowUp: m.suggestedFollowUp,
                  timestamp: new Date(m.timestamp),
                }))
              );
              if (data.extractedProfile) setLiveExtractedProfile(data.extractedProfile);
              return;
            }
          }
        } catch {
          // Fallback to localStorage below
        }
      }

      if (!active) return;
      const savedRaw = localStorage.getItem(chatStorageKey);
      if (savedRaw) {
        try {
          const parsed = JSON.parse(savedRaw);
          if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
            setMessages(parsed.messages);
            if (parsed.extractedProfile) setLiveExtractedProfile(parsed.extractedProfile);
            return;
          }
        } catch {
          // Ignore malformed storage
        }
      }

      setMessages([
        {
          id: 'welcome-1',
          sender: 'assistant',
          text: welcomeTexts[activeLang],
          timestamp: new Date(),
        },
      ]);
    };

    loadHistory();
    return () => {
      active = false;
    };
  }, [activeLang, user, token, chatStorageKey]);

  // Persist guest fallback in localStorage
  useEffect(() => {
    if (messages.some((m) => m.id !== 'welcome-1')) {
      localStorage.setItem(
        chatStorageKey,
        JSON.stringify({ messages, extractedProfile: liveExtractedProfile })
      );
    }
  }, [messages, liveExtractedProfile, chatStorageKey]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Web Speech API: Speech-to-Text
  const startVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = activeLang === 'te' ? 'te-IN' : activeLang === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);

    recognition.onresult = (event: any) => {
      const speechToText = event.results[0][0].transcript;
      setInputText(speechToText);
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  // Web Speech API: Text-to-Speech
  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel(); // Stop prior audio
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = activeLang === 'te' ? 'te-IN' : activeLang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const handleSendMessage = async (customText?: string) => {
    const query = customText || inputText;
    if (!query.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: query,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE_URL}/chat/message`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: query,
          language: activeLang,
          currentProfile: liveExtractedProfile,
        }),
      });

      const data = await res.json();

      if (res.ok && data.data) {
        const assistantMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: data.data.reply,
          schemes: data.data.relevantSchemes,
          suggestedFollowUp: data.data.suggestedFollowUp,
          timestamp: new Date(),
        };

        // Update live extracted profile parameters
        if (data.data.extractedProfile && Object.keys(data.data.extractedProfile).length > 0) {
          setLiveExtractedProfile((prev: any) => ({
            ...prev,
            ...data.data.extractedProfile,
          }));
        }

        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        throw new Error(data.error || 'Server error occurred');
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: 'Apologies, we encountered an issue contacting the scheme retrieval service. Please try again.',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const starterPrompts: Record<'en' | 'hi' | 'te', string[]> = {
    en: [
      'I am a small farmer in AP with 2 acres of land. What schemes are available for me?',
      'Are there scholarship schemes for college students from rural areas?',
      'What are the housing assistance schemes under Central and AP Governments?',
      'What welfare schemes exist for senior citizens with low income?',
    ],
    hi: [
      'मैं आंध्र प्रदेश का छोटा किसान हूँ, 2 एकड़ जमीन है। मेरे लिए कौन सी योजनाएं हैं?',
      'कॉलेज के छात्रों के लिए छात्रवृत्ति योजनाएं क्या हैं?',
      'कम आय वाले परिवारों के लिए पक्का मकान योजना की जानकारी दें।',
      'वरिष्ठ नागरिकों और विधवाओं के लिए पेंशन योजनाएं क्या हैं?',
    ],
    te: [
      'నేను ఆంధ్రప్రదేశ్ లో 2 ఎకరాల భూమి ఉన్న చిన్న రైతును. నాకు ఏ పథకాలు వర్తిస్తాయి?',
      'కాలేజీ విద్యార్థుల కోసం ఫీజు రీయింబర్స్‌మెంట్ మరియు స్కాలర్‌షిప్ పథకాలు ఏమిటి?',
      'గ్రామీణ ప్రాంతాల్లో ఇళ్ల నిర్మాణానికి లభించే ప్రభుత్వ సహాయం ఏమిటి?',
      'వృద్ధాప్య పింఛన్లు మరియు వైఎస్సార్ కానుక పథకాల వివరాలు చెప్పండి.',
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 flex flex-col justify-between">
      <div className="max-w-5xl mx-auto w-full space-y-6 flex-1 flex flex-col">
        {/* Header with Language Selector & Statutory Alert */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-md shadow-amber-500/20">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {t('nav.assistant') || 'Conversational AI Assistant'}
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Hybrid RAG
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Grounded on verified Central & AP Government scheme statutes
              </p>
            </div>
          </div>

          {/* Language Switcher */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl text-xs font-bold">
            <Languages className="w-4 h-4 text-slate-500 ml-1.5 mr-0.5" />
            {(['en', 'hi', 'te'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => {
                  setActiveLang(lang);
                  i18n.changeLanguage(lang);
                }}
                className={`px-3 py-1.5 rounded-xl transition-all ${activeLang === lang
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                {lang === 'en' ? 'English' : lang === 'hi' ? 'हिन्दी' : 'తెలుగు'}
              </button>
            ))}
          </div>
        </div>

        {/* Live Detected Profile Attributes Drawer */}
        {Object.keys(liveExtractedProfile).length > 0 && (
          <div className="bg-gradient-to-r from-amber-50 via-amber-100/50 to-emerald-50 border border-amber-200/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-amber-900 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Detected Demographics:
              </span>
              {liveExtractedProfile.state && (
                <span className="bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-slate-700 font-semibold">
                  State: {liveExtractedProfile.state}
                </span>
              )}
              {liveExtractedProfile.occupation && (
                <span className="bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-slate-700 font-semibold">
                  Role: {liveExtractedProfile.occupation}
                </span>
              )}
              {liveExtractedProfile.landOwnershipAcres !== undefined && (
                <span className="bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-slate-700 font-semibold">
                  Land: {liveExtractedProfile.landOwnershipAcres} Acres
                </span>
              )}
              {liveExtractedProfile.annualIncomeINR && (
                <span className="bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-emerald-700 font-bold">
                  Income: ₹{liveExtractedProfile.annualIncomeINR.toLocaleString('en-IN')}
                </span>
              )}
              {liveExtractedProfile.casteCategory && (
                <span className="bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-slate-700 font-semibold">
                  Caste: {liveExtractedProfile.casteCategory}
                </span>
              )}
            </div>

            <Link
              to="/eligibility"
              className="font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1 shrink-0 underline"
            >
              <span>Calculate Formal Eligibility</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Chat Message Window */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-stone-200 flex-1 min-h-[460px] max-h-[600px] overflow-y-auto space-y-6">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${isUser
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-100 text-amber-700 border border-stone-200'
                    }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`space-y-3 max-w-2xl ${isUser
                    ? 'bg-amber-600 text-white rounded-xl rounded-tr-sm p-4'
                    : 'bg-slate-50 text-slate-800 border border-stone-200/80 rounded-xl rounded-tl-sm p-5'
                    }`}
                >
                  <div className="text-sm whitespace-pre-wrap leading-relaxed font-normal">
                    {msg.text}
                  </div>

                  {/* Text to Speech Button for Assistant messages */}
                  {!isUser && (
                    <button
                      onClick={() => speakText(msg.text)}
                      className="text-xs font-semibold text-slate-500 hover:text-amber-600 flex items-center gap-1.5 transition-colors pt-1"
                      title="Read aloud"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </button>
                  )}

                  {/* Relevant Scheme Cards */}
                  {msg.schemes && msg.schemes.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-stone-200">
                      <div className="text-xs font-bold text-slate-600">
                        Referenced Statutory Welfare Schemes:
                      </div>
                      <div className="grid grid-cols-1 gap-2.5">
                        {msg.schemes.map((s) => (
                          <div
                            key={s.id}
                            className="bg-white rounded-2xl p-3.5 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xs"
                          >
                            <div className="space-y-0.5">
                              <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                                <span>{s.name}</span>
                                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                                  {s.level}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">{s.category}</div>
                              {s.explanation && (
                                <div className="text-[11px] text-emerald-700 font-medium">
                                  {s.explanation}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <a
                                href={s.officialPortalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200"
                              >
                                <span>Official Portal</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Follow up prompt pill */}
                  {msg.suggestedFollowUp && (
                    <div className="bg-amber-100/60 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900 font-medium flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{msg.suggestedFollowUp}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex gap-3.5">
              <div className="w-9 h-9 rounded-2xl bg-slate-100 text-amber-700 border border-stone-200 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-50 border border-stone-200 rounded-2xl p-4 flex items-center gap-2 text-xs text-slate-500">
                <div className="w-3 h-3 border-2 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
                <span>Searching statutory scheme catalog & evaluating eligibility rules...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Starter Prompts */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="font-semibold text-slate-400 shrink-0">Suggested:</span>
          {starterPrompts[activeLang].map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(prompt)}
              className="px-3.5 py-1.5 rounded-full bg-white border border-stone-200 hover:border-amber-400 text-slate-700 hover:text-amber-700 whitespace-nowrap transition-colors shadow-2xs font-medium"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Message Input Bar */}
        <div className="bg-white rounded-xl p-3 shadow-md border border-stone-200 space-y-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                activeLang === 'te'
                  ? 'మీ ప్రశ్న లేదా వివరాలను ఇక్కడ టైప్ చేయండి...'
                  : activeLang === 'hi'
                    ? 'अपना प्रश्न या विवरण यहाँ लिखें...'
                    : 'Type your life situation or ask about a welfare scheme...'
              }
              className="flex-1 px-4 py-2.5 rounded-2xl border-none outline-none text-sm text-slate-900 placeholder:text-slate-400 bg-transparent font-normal"
            />

            {/* Voice Input Toggle */}
            <button
              type="button"
              onClick={startVoiceInput}
              className={`p-2.5 rounded-2xl transition-all ${isListening
                ? 'bg-red-500 text-white animate-pulse'
                : 'bg-slate-100 text-slate-600 hover:text-amber-600 hover:bg-slate-200'
                }`}
              title={isListening ? 'Listening...' : 'Voice Input (STT)'}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Send Button */}
            <button
              type="submit"
              disabled={!inputText.trim() || loading}
              className="py-2.5 px-5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow-md shadow-amber-600/20 disabled:opacity-40 transition-all flex items-center gap-1.5"
            >
              <span>Send</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Statutory Footer Disclaimer */}
          <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 font-medium px-2 text-center">
            <ShieldAlert className="w-3 h-3 text-slate-400 shrink-0" />
            <span>
              Statutory Disclaimer: Final eligibility is decided exclusively by deterministic rules. AI does not decide your qualification.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
