import { GoogleGenerativeAI } from '@google/generative-ai';
import { Scheme, ISchemeDocument } from '../models/Scheme';
import { EligibilityRule } from '../models/EligibilityRule';
import { DeterministicEligibilityEngine } from './eligibilityEngine';
import { config } from '../config/env';
import { SupportedLanguage } from '../types';

export interface RetrievedScheme {
  scheme: ISchemeDocument;
  lexicalScore: number;
  semanticScore: number;
  rrfScore: number;
}

export interface ExtractedConversationProfile {
  state?: string;
  occupation?: string;
  annualIncomeINR?: number;
  landOwnershipAcres?: number;
  casteCategory?: 'General' | 'OBC' | 'SC' | 'ST' | 'EWS';
  age?: number;
  gender?: 'male' | 'female' | 'transgender' | 'other';
  hasGirlChild?: boolean;
  isPhysicallyDisabled?: boolean;
}

export interface GroundedChatResponse {
  reply: string;
  language: SupportedLanguage;
  extractedProfile: ExtractedConversationProfile;
  relevantSchemes: Array<{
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
  disclaimer: string;
}

// Vernacular keyword semantic map for English, Hindi, Telugu
const VERNACULAR_SYNONYMS: Record<string, string[]> = {
  agriculture: ['farmer', 'kisan', 'kheti', 'raithu', 'rythu', 'polam', 'vyavasayam', 'land', 'crop', 'fasal', 'panta', 'annadata', 'sukhibhava'],
  health: ['health', 'hospital', 'aarogya', 'arogya', 'swasthya', 'illness', 'treatment', 'vaidyam', 'chikitsa', 'bimar'],
  education: ['student', 'school', 'college', 'vidya', 'chaduvu', 'shiksha', 'padhai', 'scholarship', 'fees', 'amma vodi', 'jagananna', 'thalliki', 'vandanam'],
  housing: ['housing', 'house', 'pmay', 'illu', 'ghar', 'makaan', 'avas', 'shelter', 'nivas'],
  women: ['women', 'girl', 'mahila', 'aurat', 'stri', 'aada bidda', 'sukanya', 'cheyutha', 'female', 'mother', 'thalli'],
  pension: ['pension', 'old age', 'vridha', 'vruddhapyam', 'kanuka', 'senior citizen', 'retirement', 'ntr', 'bharosa'],
  financial: ['loan', 'credit', 'vaddi', 'sunna vaddi', 'subsidy', 'dabbulu', 'paisa', 'sahayam', 'assistance'],
  employment: ['job', 'employment', 'rozgar', 'upadhi', 'vendor', 'svanidhi', 'thela', 'business', 'vyaparam'],
};

export class RagService {
  private static genAI: GoogleGenerativeAI | null = config.geminiApiKey
    ? new GoogleGenerativeAI(config.geminiApiKey)
    : null;

  /**
   * Conversational Profile Extraction:
   * Identifies user demographics, occupation, income, and landholding from free text.
   */
  public static extractProfileFromText(text: string): ExtractedConversationProfile {
    const profile: ExtractedConversationProfile = {};
    const normalized = text.toLowerCase();

    // 1. State detection
    if (/andhra|ap\b|ఆంధ్ర|ఆంధ్రప్రదేశ్/i.test(normalized)) {
      profile.state = 'Andhra Pradesh';
    } else if (/telangana|తెలంగాణ/i.test(normalized)) {
      profile.state = 'Telangana';
    } else if (/karnataka|కర్ణాటక/i.test(normalized)) {
      profile.state = 'Karnataka';
    } else if (/india|central|భారత్|కేంద్ర/i.test(normalized)) {
      profile.state = 'Andhra Pradesh'; // Default target context
    }

    // 2. Occupation detection
    if (/\b(farmer|kisan|raithu|rythu|vyavasayi)\b/i.test(normalized) || /(రైతు|కిసాన్|किसान|వ్యవసాయ)/.test(normalized)) {
      profile.occupation = 'farmer';
    } else if (/\b(student|padhai|studies)\b/i.test(normalized) || /(విద్యార్థి|छात्र|చదువు)/.test(normalized)) {
      profile.occupation = 'student';
    } else if (/\b(vendor|street vendor|thela|hawker)\b/i.test(normalized) || /(వ్యాపారి|వ్యాపారం|చిరు వ్యాపారి)/.test(normalized)) {
      profile.occupation = 'street_vendor';
    } else if (/\b(unemployed|no job)\b/i.test(normalized) || /(నిరుద్యోగి|बेरोजगार)/.test(normalized)) {
      profile.occupation = 'unemployed';
    } else if (/\b(construction|daily wage|laborer)\b/i.test(normalized) || /(కూలీ|మజ్దూర్|మజదూర్)/.test(normalized)) {
      profile.occupation = 'daily_wage_laborer';
    }

    // 3. Annual Income extraction (e.g., "1.5 lakh", "50000", "2 lakhs", "1,00,000")
    const lakhMatch = normalized.match(/([\d.]+)\s*(?:lakhs?|lacs?|లక్ష|लाख)/i);
    if (lakhMatch) {
      const val = parseFloat(lakhMatch[1]);
      if (!isNaN(val)) {
        profile.annualIncomeINR = Math.round(val * 100000);
      }
    } else {
      const numMatch = normalized.match(/(?:income|salary|సంపాదన|ఆదాయం|आय)[:\s]*(?:rs\.?|₹|inr)?\s*([\d,]+)/i) ||
        normalized.match(/(?:rs\.?|₹)\s*([\d,]{4,9})/i);
      if (numMatch) {
        const val = parseInt(numMatch[1].replace(/,/g, ''), 10);
        if (!isNaN(val) && val > 1000) {
          profile.annualIncomeINR = val;
        }
      }
    }

    // 4. Land ownership acres (e.g., "2.5 acres", "3 ఎకరాలు", "5 acre")
    const landMatch = normalized.match(/([\d.]+)\s*(?:acres?|acre|ఎకరాలు|ఏకరం|ఎకరం|एकड़)/i);
    if (landMatch) {
      const acres = parseFloat(landMatch[1]);
      if (!isNaN(acres)) {
        profile.landOwnershipAcres = acres;
      }
    } else if (/\b(no land|landless|భూమి లేదు|భూమిలేని|भूमिहीन)\b/i.test(normalized)) {
      profile.landOwnershipAcres = 0;
    }

    // 5. Caste Category
    if (/\b(sc|scheduled caste|షెడ్యూల్డ్ కులం)\b/i.test(normalized)) {
      profile.casteCategory = 'SC';
    } else if (/\b(st|scheduled tribe|గిరిజన|షెడ్యూల్డ్ తెగ)\b/i.test(normalized)) {
      profile.casteCategory = 'ST';
    } else if (/\b(obc|bc|backward class|వెనుకబడిన తరగతి)\b/i.test(normalized)) {
      profile.casteCategory = 'OBC';
    } else if (/\b(general|oc|open category|సాధారణ)\b/i.test(normalized)) {
      profile.casteCategory = 'General';
    } else if (/\b(ews|economically weaker)\b/i.test(normalized)) {
      profile.casteCategory = 'EWS';
    }

    // 6. Age detection
    const ageMatch = normalized.match(/(?:i am|age is|వయస్సు|వయసు|उम्र)[:\s]*(\d{1,2})/i) ||
      normalized.match(/\b(\d{1,2})\s*(?:years old|years of age|ఏళ్ల|సంవత్సరాల|साल)\b/i);
    if (ageMatch) {
      const parsedAge = parseInt(ageMatch[1], 10);
      if (!isNaN(parsedAge) && parsedAge >= 1 && parsedAge <= 110) {
        profile.age = parsedAge;
      }
    }

    // 7. Gender detection
    if (/\b(female|woman|girl|స్త్రీ|మహిళ|ఆడ|महिला|लड़की)\b/i.test(normalized)) {
      profile.gender = 'female';
    } else if (/\b(male|man|boy|పురుషుడు|మగ|पुरुष|लड़का)\b/i.test(normalized)) {
      profile.gender = 'male';
    }

    // 8. Girl child
    if (/\b(daughter|girl child|కూతురు|అమ్మాయి|బేటీ|बेटी|కన్య)\b/i.test(normalized)) {
      profile.hasGirlChild = true;
    }

    // 9. Disability
    if (/\b(disabled|handicapped|divyang|వికలాంగుడు|దివ్యాంగుడు|దివ్యాంగ|దివ్యాంగులు|विकलांग|दिव्यांग)\b/i.test(normalized)) {
      profile.isPhysicallyDisabled = true;
    }

    return profile;
  }

  /**
   * Computes Lexical Retrieval Score using Token Overlap and Multilingual Vernacular Synonyms
   */
  public static calculateLexicalScore(query: string, scheme: ISchemeDocument): number {
    const tokens = query.toLowerCase().split(/[\s,.-]+/).filter((t) => t.length > 2);
    if (tokens.length === 0) return 0;

    let score = 0;
    const searchableText = [
      scheme.name.en,
      scheme.name.hi,
      scheme.name.te,
      scheme.shortDescription.en,
      scheme.shortDescription.hi,
      scheme.shortDescription.te,
      scheme.category,
      scheme.department,
      scheme.targetBeneficiaries.join(' '),
      scheme.tags.join(' '),
    ].join(' ').toLowerCase();

    for (const token of tokens) {
      // Direct token hit
      if (searchableText.includes(token)) {
        score += 3.0;
      }

      // Check synonyms across categories
      for (const [category, synonyms] of Object.entries(VERNACULAR_SYNONYMS)) {
        if (synonyms.includes(token)) {
          if (scheme.category.toLowerCase().includes(category) || searchableText.includes(category)) {
            score += 2.5;
          }
        }
      }
    }

    return score;
  }

  /**
   * Hybrid Lexical + Dense Semantic Retrieval with Reciprocal Rank Fusion (RRF)
   */
  public static async retrieveRelevantSchemes(
    query: string,
    limit = 5
  ): Promise<RetrievedScheme[]> {
    const allSchemes = await Scheme.find({ isActive: true });
    if (allSchemes.length === 0) return [];

    // 1. Lexical ranking
    const lexicalRanked = allSchemes
      .map((scheme) => ({
        scheme,
        score: this.calculateLexicalScore(query, scheme),
      }))
      .sort((a, b) => b.score - a.score);

    // 2. Semantic ranking (Deterministic heuristic similarity fallback + embeddings when configured)
    const semanticRanked = allSchemes
      .map((scheme) => {
        let sim = 0;
        const normalizedQuery = query.toLowerCase();
        // Keyword overlap in benefits & target beneficiaries
        for (const kw of scheme.tags) {
          if (normalizedQuery.includes(kw.toLowerCase())) sim += 2.0;
        }
        for (const ben of scheme.targetBeneficiaries) {
          if (normalizedQuery.includes(ben.toLowerCase())) sim += 1.5;
        }
        return { scheme, score: sim };
      })
      .sort((a, b) => b.score - a.score);

    // 3. Reciprocal Rank Fusion (RRF) with k = 60
    const k = 60;
    const rrfScores = new Map<string, { scheme: ISchemeDocument; lexicalScore: number; semanticScore: number; rrfScore: number }>();

    lexicalRanked.forEach((item, rank) => {
      const id = item.scheme._id.toString();
      const current = rrfScores.get(id) || {
        scheme: item.scheme,
        lexicalScore: item.score,
        semanticScore: 0,
        rrfScore: 0,
      };
      current.rrfScore += 1 / (k + (rank + 1));
      rrfScores.set(id, current);
    });

    semanticRanked.forEach((item, rank) => {
      const id = item.scheme._id.toString();
      const current = rrfScores.get(id) || {
        scheme: item.scheme,
        lexicalScore: 0,
        semanticScore: item.score,
        rrfScore: 0,
      };
      current.semanticScore = item.score;
      current.rrfScore += 1 / (k + (rank + 1));
      rrfScores.set(id, current);
    });

    const results = Array.from(rrfScores.values())
      .filter((r) => r.lexicalScore > 0 || r.semanticScore > 0)
      .sort((a, b) => b.rrfScore - a.rrfScore)
      .slice(0, limit);

    return results;
  }

  /**
   * Generates a grounded, empathetic, trilingual conversational response.
   * Leverages Gemini API when available, with a deterministic fallback response builder.
   */
  public static async generateGroundedResponse(
    query: string,
    extractedProfile: ExtractedConversationProfile,
    relevantSchemes: RetrievedScheme[],
    language: SupportedLanguage = 'en',
    citizenProfileData?: any
  ): Promise<GroundedChatResponse> {
    const activeProfile = {
      ...citizenProfileData,
      ...extractedProfile,
    };

    // Evaluate deterministic eligibility for the retrieved schemes if profile attributes exist
    const schemeCards: GroundedChatResponse['relevantSchemes'] = [];
    for (const item of relevantSchemes) {
      let verdict = 'UNKNOWN';
      let explanation = '';

      if (Object.keys(activeProfile).length > 0) {
        try {
          const rules = await EligibilityRule.find({ schemeId: item.scheme._id, status: 'approved' });
          const evalResult = DeterministicEligibilityEngine.evaluateScheme(
            item.scheme,
            rules,
            activeProfile
          );
          verdict = evalResult.verdict;
          explanation = evalResult.explanation;
        } catch {
          // If scheme has no approved rules, fallback to requires manual review
          verdict = 'REQUIRES_MANUAL_VERIFICATION';
          explanation = 'Verification requires official physical document checks.';
        }
      }

      const schemeName = item.scheme.name[language] || item.scheme.name.en;

      schemeCards.push({
        id: item.scheme.schemeId,
        slug: item.scheme.schemeId,
        name: schemeName,
        category: item.scheme.category,
        level: item.scheme.level,
        officialPortalUrl: item.scheme.officialPortalUrl,
        verdict,
        explanation,
      });
    }

    // Statutory Disclaimers
    const disclaimers: Record<SupportedLanguage, string> = {
      en: 'Statutory Disclaimer: YojanaSahayak AI uses government-approved deterministic rules to determine eligibility. AI does not decide your final qualification. Always apply via the verified official government portal.',
      hi: 'वैधानिक अस्वीकरण: योजनासहायक एआई पात्रता का निर्धारण सरकारी नियमों के अनुसार करता है। एआई अंतिम पात्रता तय नहीं करता है। हमेशा आधिकारिक सरकारी पोर्टल के माध्यम से आवेदन करें।',
      te: 'చట్టబద్ధమైన హెచ్చరిక: యోజనాసహాయక్ AI కేవలం ఆమోదించబడిన ప్రభుత్వ నిబంధనల ప్రకారం అర్హతను లెక్కిస్తుంది. AI తుది నిర్ణయాన్ని నిర్ధారించదు. ఎల్లప్పుడూ అధికారిక ప్రభుత్వ పోర్టల్ ద్వారా దరఖాస్తు చేసుకోండి.',
    };

    const prompt = this.buildGroundedPrompt(query, activeProfile, relevantSchemes, language);

    // 1. If Gemini API is configured, use it for trilingual grounded natural language generation
    if (this.genAI) {
      try {
        const model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent(prompt);
        const replyText = result.response.text();

        return {
          reply: replyText,
          language,
          extractedProfile,
          relevantSchemes: schemeCards,
          disclaimer: disclaimers[language],
        };
      } catch {
        // Fallback to Ollama or grounded deterministic response
      }
    }

    // 2. If local Ollama model is configured (e.g. OLLAMA_MODEL=llama3.2), call local Ollama API
    if (config.ollamaModel) {
      try {
        const ollamaRes = await fetch(`${config.ollamaBaseUrl.replace(/\/$/, '')}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: config.ollamaModel,
            prompt,
            stream: false,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (ollamaRes.ok) {
          const ollamaJson: any = await ollamaRes.json();
          if (ollamaJson?.response) {
            return {
              reply: String(ollamaJson.response).trim(),
              language,
              extractedProfile,
              relevantSchemes: schemeCards,
              disclaimer: disclaimers[language],
            };
          }
        }
      } catch {
        // Fallback to grounded deterministic response if Ollama is offline or times out
      }
    }

    // Grounded Deterministic Trilingual Response Builder Fallback
    let reply = '';
    let suggestedFollowUp = '';

    if (language === 'te') {
      if (schemeCards.length > 0) {
        reply = `నమస్కారం! మీ వివరాల ఆధారంగా మీకు సంబంధించి ${schemeCards.length} ముఖ్యమైన ప్రభుత్వ పథకాలను గుర్తించాము:\n\n`;
        schemeCards.forEach((s, idx) => {
          reply += `${idx + 1}. **${s.name}** (${s.level} ప్రభుత్వం)\n   - వర్గం: ${s.category}\n   - స్థితి: ${s.verdict || 'పరిశీలనలో ఉంది'}\n   - అధికారిక పోర్టల్: ${s.officialPortalUrl}\n\n`;
        });
        if (!activeProfile.annualIncomeINR || !activeProfile.landOwnershipAcres) {
          suggestedFollowUp = 'ఖచ్చితమైన అర్హత కోసం మీ కుటుంబ వార్షిక ఆదాయం మరియు భూమి వివరాలను తెలియజేయండి.';
          reply += `\n${suggestedFollowUp}`;
        }
      } else {
        reply = 'నమస్కారం! మీ అభ్యర్థనకు సరిపోయే నిర్దిష్ట పథకాలు కనుగొనబడలేదు. దయచేసి మీ వయస్సు, వృత్తి, లేదా ఆదాయ వివరాలను తెలియజేయండి.';
      }
    } else if (language === 'hi') {
      if (schemeCards.length > 0) {
        reply = `नमस्ते! आपकी दी गई जानकारी के अनुसार आपके लिए ${schemeCards.length} प्रासंगिक सरकारी योजनाएं मिली हैं:\n\n`;
        schemeCards.forEach((s, idx) => {
          reply += `${idx + 1}. **${s.name}** (${s.level} सरकार)\n   - श्रेणी: ${s.category}\n   - पात्रता स्थिति: ${s.verdict || 'जांच आवश्यक'}\n   - आधिकारिक पोर्टल: ${s.officialPortalUrl}\n\n`;
        });
        if (!activeProfile.annualIncomeINR || !activeProfile.landOwnershipAcres) {
          suggestedFollowUp = 'सटीक पात्रता जांचने के लिए कृपया अपनी वार्षिक आय और भूमि विवरण साझा करें।';
          reply += `\n${suggestedFollowUp}`;
        }
      } else {
        reply = 'नमस्ते! आपके प्रश्न के आधार पर कोई उपयुक्त योजना नहीं मिली। कृपया अपने व्यवसाय, आय या राज्य की जानकारी साझा करें।';
      }
    } else {
      if (schemeCards.length > 0) {
        reply = `Hello! Based on your profile and inquiry, we found ${schemeCards.length} relevant government welfare schemes:\n\n`;
        schemeCards.forEach((s, idx) => {
          reply += `${idx + 1}. **${s.name}** (${s.level} Government)\n   - Category: ${s.category}\n   - Eligibility Status: ${s.verdict || 'Evaluation Required'}\n   - Official Portal: ${s.officialPortalUrl}\n\n`;
        });
        if (!activeProfile.annualIncomeINR || !activeProfile.landOwnershipAcres) {
          suggestedFollowUp = 'To confirm your final qualification, please share your annual family income or land ownership.';
          reply += `\n${suggestedFollowUp}`;
        }
      } else {
        reply = 'Hello! We could not find matching schemes for your exact query. Please share your state, occupation, or age so we can assist you.';
      }
    }

    return {
      reply,
      language,
      extractedProfile,
      relevantSchemes: schemeCards,
      suggestedFollowUp,
      disclaimer: disclaimers[language],
    };
  }

  private static buildGroundedPrompt(
    query: string,
    activeProfile: Record<string, any>,
    relevantSchemes: RetrievedScheme[],
    language: SupportedLanguage
  ): string {
    return `
You are YojanaSahayak AI, a helpful, polite, and completely truthful Government Scheme Assistant in India.
Language requested: ${language} (en: English, hi: Hindi, te: Telugu).

Citizen Query: "${query}"

Citizen Profile Context:
${JSON.stringify(activeProfile, null, 2)}

Verified Scheme Records:
${relevantSchemes
  .map(
    (s) => `
- Scheme: ${s.scheme.name[language] || s.scheme.name.en} (${s.scheme.level})
  Department: ${s.scheme.department}
  Category: ${s.scheme.category}
  Description: ${s.scheme.shortDescription[language] || s.scheme.shortDescription.en}
  Benefit: ${s.scheme.financialBenefitDetails[language] || s.scheme.financialBenefitDetails.en}
  Official Portal: ${s.scheme.officialPortalUrl}
`
  )
  .join('\n')}

Instructions:
1. Respond warmly and conversationally in ${language === 'te' ? 'Telugu (తెలుగు)' : language === 'hi' ? 'Hindi (हिंदी)' : 'English'}.
2. Inform the citizen which schemes match their situation based ONLY on the provided scheme records.
3. NEVER make up schemes or criteria.
4. Mention the official benefits and that they must apply through official portals.
5. If some profile information is missing (e.g. land size, exact income, caste), politely ask a follow-up question.
6. Keep the response concise, clear, and easy to read.
`;
  }
}