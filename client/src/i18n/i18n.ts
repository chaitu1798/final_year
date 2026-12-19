import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      appName: 'YojanaSahayak AI',
      tagline: 'AI-Powered Government Scheme Eligibility Assistant',
      nav: {
        home: 'Home',
        schemes: 'Explore Schemes',
        checkEligibility: 'Check Eligibility',
        assistant: 'AI Assistant',
        vault: 'Document Vault',
        tracker: 'Application Tracker',
        saved: 'Saved Schemes',
        compare: 'Compare',
        admin: 'Admin',
        login: 'Login',
        register: 'Sign Up',
        logout: 'Logout',
        dashboard: 'Dashboard',
        profile: 'My Profile',
      },
      hero: {
        badge: '🇮🇳 Central & Andhra Pradesh Welfare Schemes',
        title: 'Discover Every Government Benefit You Are Entitled To',
        subtitle: 'Empowering citizens with deterministic eligibility verification, multilingual AI assistance, and secure document intelligence.',
        ctaCheck: 'Check Your Eligibility',
        ctaExplore: 'Explore All Schemes',
        ctaChat: 'Talk with AI Assistant',
      },
      stats: {
        schemesCount: '150+ Verified Schemes',
        states: 'Central & AP Coverage',
        languages: 'English, Hindi, Telugu',
        engine: '100% Deterministic Rules',
      },
      profile: {
        title: 'Citizen Profile',
        completeness: 'Profile Completeness',
        demographics: 'Demographic Information',
        economic: 'Economic & Employment',
        agriculture: 'Agricultural & Land Details',
        save: 'Save Profile',
      },
    },
  },
  hi: {
    translation: {
      appName: 'योजना सहायक AI',
      tagline: 'एआई-संचालित सरकारी योजना पात्रता सहायक',
      nav: {
        home: 'होम',
        schemes: 'योजनाएं खोजें',
        checkEligibility: 'पात्रता जांचें',
        assistant: 'एआई सहायक',
        vault: 'दस्तावेज़ वॉल्ट',
        tracker: 'आवेदन ट्रैकर',
        saved: 'सहेजी गई योजनाएं',
        compare: 'तुलना करें',
        admin: 'व्यवस्थापक',
        login: 'लॉग इन',
        register: 'पंजीकरण',
        logout: 'लॉग आउट',
        dashboard: 'डैशबोर्ड',
        profile: 'मेरी प्रोफ़ाइल',
      },
      hero: {
        badge: '🇮🇳 केंद्र एवं आंध्र प्रदेश कल्याणकारी योजनाएं',
        title: 'जानिए वे सभी सरकारी लाभ जिनके आप हक़दार हैं',
        subtitle: 'सटीक नियम-आधारित पात्रता सत्यापन, बहुभाषी एआई सहायता और सुरक्षित दस्तावेज़ प्रबंधन के साथ नागरिकों का सशक्तिकरण।',
        ctaCheck: 'अपनी पात्रता जांचें',
        ctaExplore: 'सभी योजनाएं देखें',
        ctaChat: 'एआई से बात करें',
      },
      stats: {
        schemesCount: '150+ सत्यापित योजनाएं',
        states: 'केंद्रीय एवं आंध्र प्रदेश कवरेज',
        languages: 'अंग्रेजी, हिंदी, तेलुगु',
        engine: '100% सटीक नियम',
      },
      profile: {
        title: 'नागरिक प्रोफ़ाइल',
        completeness: 'प्रोफ़ाइल पूर्णता',
        demographics: 'जनसांख्यिकीय विवरण',
        economic: 'आर्थिक एवं रोज़गार स्थिति',
        agriculture: 'कृषि एवं भूमि विवरण',
        save: 'प्रोफ़ाइल सहेजें',
      },
    },
  },
  te: {
    translation: {
      appName: 'యోజన సహాయక్ AI',
      tagline: 'ప్రభుత్వ పథకాల అర్హత తనిఖీ సహాయకుడు',
      nav: {
        home: 'హోమ్',
        schemes: 'పథకాలు',
        checkEligibility: 'అర్హత తనిఖీ',
        assistant: 'ఏఐ అసిస్టెంట్',
        vault: 'డాక్యుమెంట్ వాల్ట్',
        tracker: 'దరఖాస్తు ట్రాకర్',
        saved: 'సేవ్ చేసిన పథకాలు',
        compare: 'పోల్చండి',
        admin: 'అడ్మిన్',
        login: 'లాగిన్',
        register: 'రిజిస్ట్రేషన్',
        logout: 'లాగౌట్',
        dashboard: 'డాష్‌బోర్డ్',
        profile: 'నా ప్రొఫైల్',
      },
      hero: {
        badge: '🇮🇳 కేంద్ర మరియు ఆంధ్రప్రదేశ్ సంక్షేమ పథకాలు',
        title: 'మీరు అర్హులైన ప్రతి ప్రభుత్వ పథకాన్ని సులభంగా తెలుసుకోండి',
        subtitle: 'ఖచ్చితమైన అర్హత గణన, తెలుగు/హిందీ/ఇంగ్లీష్ వాయిస్ అసిస్టెంట్ మరియు సురక్షిత ధ్రువీకరణతో పౌరులకు తోడ్పాటు.',
        ctaCheck: 'మీ అర్హతను తనిఖీ చేయండి',
        ctaExplore: 'పథకాలను చూడండి',
        ctaChat: 'ఏఐతో మాట్లాడండి',
      },
      stats: {
        schemesCount: '150+ ధృవీకరించిన పథకాలు',
        states: 'కేంద్ర & ఆంధ్రప్రదేశ్ పరిధి',
        languages: 'ఇంగ్లీష్, హిందీ, తెలుగు',
        engine: '100% స్పష్టమైన నియమాలు',
      },
      profile: {
        title: 'పౌరుని ప్రొఫైల్',
        completeness: 'ప్రొఫైల్ పూర్తి శాతం',
        demographics: 'వ్యక్తిగత వివరాలు',
        economic: 'ఆర్థిక & వృత్తి వివరాలు',
        agriculture: 'వ్యవసాయ & భూమి వివరాలు',
        save: 'ప్రొఫైల్ భద్రపరచండి',
      },
    },
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;

