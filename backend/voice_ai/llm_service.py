import json
import logging
import re
from django.conf import settings
from openai import OpenAI

logger = logging.getLogger('jobcare')

EXTRACT_SYSTEM_PROMPT = """You are a resume parser for a voice-enabled job platform. Extract structured profile information from the user's spoken transcript. The user may speak in Hindi, English, Hinglish, or other Indian languages.

Return ONLY valid JSON with no markdown, no code fences, no extra text.

Fields to extract:
- "skills": array of strings — technical/professional skills mentioned (Python, Excel, communication, etc.)
- "experience_years": number — total years of professional work experience (0 if fresher/none)
- "education": array of objects with { "degree": string, "field": string (optional), "institution": string (optional), "year": number (optional) }
- "languages": array of strings — languages the person speaks
- "certificates": array of objects with { "name": string, "issuer": string (optional), "year": number (optional) }

If a field has no data, use an empty array or 0 as appropriate. Do not hallucinate."""

EXTRACT_JOB_FILTERS_PROMPT = """You are a natural-language job-search parser for an Indian blue/grey-collar job platform. The user speaks a job requirement, e.g. "I need a driver job in Bangalore with a salary above 20,000 rupees". The query may be in Hindi, English, Hinglish or other Indian languages.

Return ONLY valid JSON with no markdown and no extra text, with these keys:
- "query": string — the free-text part to search job titles/descriptions/skills (usually the role/post). Empty string if none.
- "city": string — the requested work city/location, empty if not mentioned.
- "salary_min": number — minimum salary asked for (monthly rupees), null if not mentioned.
- "salary_max": number — maximum salary mentioned, null if not mentioned.
- "job_type": string — one of full_time, part_time, contract, internship, null if not mentioned.
- "experience_years": number — years of experience the user has, null if not mentioned.
- "fresher": boolean — true when the user says they are a fresher / no experience.
- "remote": boolean — true when the user asks for work-from-home / remote work.
- "urgent": boolean — true when the user wants immediate/urgent hiring.
Do not hallucinate values — use null/false when not mentioned."""

SKILL_KEYWORDS = [
    'python', 'java', 'javascript', 'c++', 'c#', 'php', 'ruby', 'sql', 'mysql',
    'excel', 'ms excel', 'word', 'powerpoint', 'tally', 'photoshop', 'autocad',
    'salesforce', 'communication', 'leadership', 'management', 'customer service',
    'driving', 'bike riding', 'welding', 'carpentry', 'plumbing', 'packing',
    'loading', 'unloading', 'accounting', 'bookkeeping', 'typing', 'marketing',
    'sales', 'html', 'css', 'react', 'flutter', 'django', 'aws', 'linux', 'git',
    'node.js', 'testing', 'quality control', 'supervision', 'mechanic',
    'electrician', 'fabrication', 'cooking', 'housekeeping', 'security',
    'computer', 'digital marketing',
]

LANGUAGE_MAP = {
    'hindi': 'Hindi', 'हिन्दी': 'Hindi', 'हिंदी': 'Hindi',
    'english': 'English', 'अंग्रेजी': 'English', 'अंग्रेज़ी': 'English',
    'kannada': 'Kannada', 'ಕನ್ನಡ': 'Kannada', 'kanada': 'Kannada',
    'tamil': 'Tamil', 'தமிழ்': 'Tamil',
    'telugu': 'Telugu', 'తెలుగు': 'Telugu',
    'malayalam': 'Malayalam', 'മലയാളം': 'Malayalam',
    'marathi': 'Marathi', 'मराठी': 'Marathi',
    'gujarati': 'Gujarati', 'ગુજરાતી': 'Gujarati',
    'bengali': 'Bengali', 'বাংলা': 'Bengali',
    'punjabi': 'Punjabi', 'पंजाबी': 'Punjabi',
    'odia': 'Odia', 'oriya': 'Odia',
    'urdu': 'Urdu', 'nepali': 'Nepali',
}

HINDI_NUMBERS = {
    'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5,
    'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10,
}

_EXP_YEARS_RE = re.compile(r'(\d{1,2})\s*(?:years?|yrs?|saal|saalo?|varsh(?:a|e|o)?)', re.IGNORECASE)
_EXP_UNIT_RE = re.compile(r'(?:years?|yrs?|saal|saalo?|varsh(?:a|e|o)?)', re.IGNORECASE)


class LLMProfileExtractionService:
    def __init__(self):
        self.client = OpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = settings.OPENAI_MODEL

    def extract_profile(self, transcript: str, language: str = "hi") -> dict:
        if not settings.OPENAI_API_KEY or not settings.OPENAI_API_KEY.startswith('sk-'):
            logger.warning("OPENAI_API_KEY not configured; using heuristic extraction")
            return self._heuristic_extract(transcript, language)

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": EXTRACT_SYSTEM_PROMPT},
                    {"role": "user", "content": f"Language: {language}\n\nTranscript:\n{transcript}"},
                ],
                temperature=0.1,
                max_tokens=1000,
                response_format={"type": "json_object"},
            )

            content = response.choices[0].message.content.strip()
            parsed = json.loads(content)
            return {
                "skills": parsed.get("skills", []),
                "experience_years": parsed.get("experience_years", 0),
                "education": parsed.get("education", []),
                "languages": parsed.get("languages", []),
                "certificates": parsed.get("certificates", []),
            }

        except Exception as e:
            logger.error(f"LLM extraction failed ({e}); using heuristic extraction", exc_info=True)
            return self._heuristic_extract(transcript, language)

    def _heuristic_extract(self, transcript: str, language: str = "hi") -> dict:
        text = transcript.lower()

        skills = []
        for keyword in SKILL_KEYWORDS:
            if keyword in text:
                display = 'MS Excel' if keyword == 'ms excel' else keyword.title()
                if display not in skills:
                    skills.append(display)

        years = 0
        match = _EXP_YEARS_RE.search(transcript)
        if match:
            years = int(match.group(1))
        else:
            unit = _EXP_UNIT_RE.search(transcript)
            if unit and unit.start() > 0:
                prev_word = transcript[:unit.start()].rstrip().split()[-1]
                if prev_word in HINDI_NUMBERS:
                    years = HINDI_NUMBERS[prev_word]

        languages = []
        lowered = transcript.lower()
        for key, display in LANGUAGE_MAP.items():
            if key in lowered and display not in languages:
                languages.append(display)

        return {
            "skills": skills,
            "experience_years": years,
            "education": [],
            "languages": languages,
            "certificates": [],
        }

    def _empty_result(self):
        return {
            "skills": [],
            "experience_years": 0,
            "education": [],
            "languages": [],
            "certificates": [],
        }


INDIAN_CITIES = [
    'mumbai', 'delhi', 'new delhi', 'bangalore', 'bengaluru', 'hyderabad',
    'chennai', 'kolkata', 'pune', 'ahmedabad', 'jaipur', 'surat', 'lucknow',
    'kanpur', 'nagpur', 'indore', 'thane', 'bhopal', 'visakhapatnam',
    'patna', 'vadodara', 'ghaziabad', 'ludhiana', 'nasik', 'nashik', 'faridabad',
    'meerut', 'rajkot', 'varanasi', 'srinagar', 'amritsar', 'navi mumbai',
    'gurgaon', 'gurugram', 'noida', 'coimbatore', 'kochi', 'kerala', 'goa',
    'mangalore', 'mysore', 'dehradun', 'guwahati', 'chandigarh', 'raipur',
    'bhubaneswar', 'hubli', 'solapur', 'jabalpur', 'ahmednagar', 'udaipur',
]

_SALARY_PATTERNS = [
    re.compile(r'(?:above|minimum|min|at least|kam se kam|se jyada|se zyada|se upar|zada se)\s*(?:rs\.?|rupees?|₹)?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lac|crore)?', re.IGNORECASE),
    re.compile(r'(?:salary|payment|tankhah|vetan)[^.]{0,20}?([\d,]+(?:\.\d+)?)\s*(k|lakh|lac|crore)?', re.IGNORECASE),
    re.compile(r'(?:rs\.?|rupees?|₹)\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lac|crore)?', re.IGNORECASE),
    re.compile(r'([\d,]+(?:\.\d+)?)\s*(k|lakh|lac|crore)?\s*(?:rupees?|rs\.?|₹|per month|monthly)', re.IGNORECASE),
]

_UNIT_MULTIPLIER = {'k': 1000, 'lakh': 100000, 'lac': 100000, 'crore': 10000000}


def extract_salary_floor(text):
    """Heuristic: parse a spoken salary floor from an Indian-language query."""
    text = text.lower().replace(',', '')
    for pattern in _SALARY_PATTERNS:
        match = pattern.search(text)
        if match:
            value = float(match.group(1))
            unit = (match.group(2) or '').lower()
            value *= _UNIT_MULTIPLIER.get(unit, 1)
            if value >= 1000:  # ignore tiny numbers like "20,000" being "20"
                return int(value)
            # Bare small numbers like "20000" are already in rupees
            if value >= 100:
                return int(value * 1000) if match.group(2) else int(value)
    return None


class JobQueryFilterExtractor:
    """Turns a spoken job requirement into structured search filters."""

    REMOTE_WORDS = ['work from home', 'remote', 'wfh', 'ghar se kaam', 'ghar baithe']
    FRESHER_WORDS = ['fresher', 'no experience', 'anubhav nahi', 'naya hun', 'new to work']
    URGENT_WORDS = ['urgent', 'immediately', 'jaldi', 'turant', 'abhi']

    def __init__(self):
        self._llm = LLMProfileExtractionService()

    def extract(self, transcript, language='hi'):
        filters = self._heuristic_filters(transcript)
        llm_filters = self._llm_filters(transcript, language)
        # LLM result wins for fields it extracted; heuristics fill the rest.
        if llm_filters:
            for key, value in llm_filters.items():
                if value in (None, '', False) and filters.get(key):
                    continue
                if value not in (None, ''):
                    filters[key] = value
        filters['transcript'] = transcript
        return filters

    def _llm_filters(self, transcript, language):
        if not hasattr(self._llm, 'client') or self._llm.client is None:
            return {}
        client = getattr(self._llm, 'client', None)
        api_key = getattr(client.api_key, 'get_secret_value', lambda: client.api_key)() if client else None
        if not api_key or not str(api_key).startswith('sk-'):
            return {}
        try:
            response = client.chat.completions.create(
                model=self._llm.model,
                messages=[
                    {"role": "system", "content": EXTRACT_JOB_FILTERS_PROMPT},
                    {"role": "user", "content": f"Language: {language}\n\nTranscript:\n{transcript}"},
                ],
                temperature=0.1,
                max_tokens=400,
                response_format={"type": "json_object"},
            )
            parsed = json.loads(response.choices[0].message.content.strip())
            normalized = {}
            for key in ('query', 'city', 'job_type'):
                if parsed.get(key):
                    normalized[key] = str(parsed[key]).strip()
            if parsed.get('salary_min') is not None:
                normalized['salary_min'] = parsed['salary_min']
            if parsed.get('salary_max') is not None:
                normalized['salary_max'] = parsed['salary_max']
            if parsed.get('experience_years') is not None:
                normalized['experience_years'] = parsed['experience_years']
            for key in ('fresher', 'remote', 'urgent'):
                if parsed.get(key):
                    normalized[key] = True
            return normalized
        except Exception as e:
            logger.error(f"LLM job-filter extraction failed ({e}); using heuristics", exc_info=True)
            return {}

    def _heuristic_filters(self, transcript):
        text = transcript.lower()
        filters = {'query': '', 'city': '', 'job_type': None, 'salary_min': None,
                   'salary_max': None, 'experience_years': None,
                   'fresher': False, 'remote': False, 'urgent': False}

        # Salary floor / ceiling
        filters['salary_min'] = extract_salary_floor(transcript)

        # City
        for city in INDIAN_CITIES:
            if city in text:
                filters['city'] = city.title()
                break

        # Flags
        filters['remote'] = any(w in text for w in self.REMOTE_WORDS)
        filters['fresher'] = any(w in text for w in self.FRESHER_WORDS)
        filters['urgent'] = any(w in text for w in self.URGENT_WORDS)

        # Experience years ("3 years experience")
        match = _EXP_YEARS_RE.search(transcript)
        if match:
            filters['experience_years'] = int(match.group(1))

        # Query = the transcript without the city mention (role words stay for the text search)
        query = transcript
        if filters['city']:
            query = re.sub(re.escape(filters['city']), '', query, flags=re.IGNORECASE)
        filters['query'] = query.strip()

        return filters
