# AI & Hybrid RAG Architecture Design

## 1. Principles of Grounded Generation

In public welfare technology, AI hallucination carries severe real-world harm: misleading an impoverished family into believing they qualify for housing aid wastes their time and creates false expectations.

To eliminate hallucination, our system employs a **Closed-World Hybrid RAG Pipeline**:
1. Semantic search never directly grants eligibility.
2. The language model receives strictly grounded, verbatim scheme excerpts and the deterministic eligibility verdict.
3. The prompt explicitly prohibits introducing unreferenced schemes or fabricating criteria.

---

## 2. Hybrid Retrieval Architecture

Single-modality retrieval fails in the Indian welfare domain:
- **Vector Embeddings alone** struggle with exact alphanumeric acronyms (e.g. *PM-KISAN*, *PMAY-G*, *YSR-JVD*).
- **Keyword Search (BM25) alone** fails on vernacular descriptions of life circumstances (*"nenu polam unna chinna raithuni"*, *"ghar banana chahta hoon"*).

Therefore, we implement a **Hybrid Lexical + Dense Semantic Retriever** with **Reciprocal Rank Fusion (RRF)**:

```
                          Citizen Query
                                │
                 ┌──────────────┴──────────────┐
                 ▼                             ▼
       BM25 Inverted Index             Dense Embeddings
       (Keywords & Acronyms)       (Gemini text-embedding-004)
                 │                             │
          Ranked List $R_{BM25}$         Ranked List $R_{Dense}$
                 │                             │
                 └──────────────┬──────────────┘
                                ▼
                   Reciprocal Rank Fusion (RRF)
                                ▼
                       Top-K Verified Excerpts
                                ▼
                   Prompt Grounding & Gemini 2.5
```

### 2.1 Reciprocal Rank Fusion (RRF) Formula

For each candidate scheme $d$:
$$\text{RRF\_Score}(d) = \sum_{m \in \{\text{BM25}, \text{Dense}\}} \frac{1}{k + r_m(d)}$$
where $k = 60$ (smoothing constant) and $r_m(d)$ is the 1-based rank of document $d$ in retrieval system $m$.

---

## 3. Multi-Turn Conversational Intake Agent

The intake agent interacts with citizens across three modalities:
- English
- Hindi (Devanagari & Hinglish)
- Telugu (Telugu script & Telugu-English transliteration)

### 3.1 Prompt Strategy & Schema Enforcement

The intake agent operates with dual output requirements:
1. A warm, empathetic conversational reply in the citizen's language.
2. A structured JSON delta containing newly identified profile parameters.

```json
{
  "conversationalReply": "నమస్కారం! మీరు చిన్న రైతు అని అర్థమైంది. మీ కుటుంబానికి సంబంధించి ఈ క్రింది వివరాలను తెలుసుకోవచ్చా...",
  "extractedFields": {
    "state": "Andhra Pradesh",
    "occupation": "farmer",
    "landOwnershipAcres": 2.5
  },
  "isReadyForEvaluation": true,
  "suggestedNextField": "annualIncomeINR"
}
```

---

## 4. Trilingual Grounding Templates

When generating explanations of eligibility verdicts, the system feeds the deterministic rule results directly into the prompt:

```markdown
SYSTEM CONTEXT:
You are the AI Assistant for the Government Scheme Portal.
You must explain the citizen's eligibility based SOLELY on the verified facts below.
NEVER contradict the Deterministic Engine Verdict.
Quote the exact reason provided by the rule engine.

DETERMINISTIC VERDICT:
- Scheme: YSR Rythu Bharosa
- Status: ELIGIBLE
- Satisfied Conditions: 
  * Resident of Andhra Pradesh
  * Farmer with land ownership <= 5.0 acres (Citizen has: 2.5 acres)
- Official Benefit: Rs. 13,500 per year
- Official Portal: https://ysrrythubharosa.ap.gov.in
```

This ensures the generated response is 100% truthful, empathetic, and auditable.

