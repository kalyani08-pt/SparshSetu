
import re
import unicodedata


# DOCUMENT CLASSIFICATION RULES

DOCUMENT_RULES = {

    "aadhaar_card": {
        r"\baadhaar\b": 5,
        r"\buidai\b": 5,
        r"unique identification authority": 6,
        r"आधार": 5,
        r"मेरा आधार": 4,
        r"\b\d{4}\s\d{4}\s\d{4}\b": 2
    },

    "pan_card": {
        r"permanent account number": 6,
        r"\bpan card\b": 5,
        r"income tax department": 3,
        r"आयकर विभाग": 3,
        r"\b[a-z]{5}\d{4}[a-z]\b": 3
    },

    "bonafide_certificate": {
        r"bonafide certificate": 6,
        r"bona fide certificate": 6,
        r"student details certificate": 6,
        r"bonafide student": 4,
        r"bona fide student": 4,
        r"this is to certify": 1,
        r"academic year": 1,
        r"बोनाफाईड": 5
    },

    "student_id": {
        r"student identity card": 6,
        r"student id card": 6,
        r"college identity card": 6,
        r"student identification card": 6,
        r"student id": 3,
        r"\bprn\b": 1,
        r"valid upto": 1,
        r"valid until": 1
    },

    "income_certificate": {
        r"income certificate": 6,
        r"annual income": 3,
        r"family income": 3,
        r"\btahsildar\b": 1,
        r"उत्पन्नाचा दाखला": 6,
        r"आय प्रमाण पत्र": 6,
        r"उत्पन्न प्रमाणपत्र": 6
    },

    "birth_certificate": {
        r"birth certificate": 6,
        r"registration of birth": 5,
        r"place of birth": 2,
        r"name of child": 2,
        r"जन्म प्रमाणपत्र": 6,
        r"जन्म दाखला": 6
    },

    "medical_certificate": {
        r"medical certificate": 6,
        r"medical fitness certificate": 6,
        r"fitness certificate": 5,
        r"medical officer": 2,
        r"patient name": 2,
        r"diagnosis": 2,
        r"वैद्यकीय प्रमाणपत्र": 6
    },

    "marksheet": {
        r"\bmarksheet\b": 6,
        r"mark sheet": 6,
        r"statement of marks": 6,
        r"grade card": 5,
        r"grade sheet": 5,
        r"\bsgpa\b": 2,
        r"\bcgpa\b": 2,
        r"total marks": 2,
        r"गुणपत्रिका": 6
    },

    "application_form": {
        r"application form": 6,
        r"registration form": 5,
        r"admission form": 6,
        r"applicant name": 2,
        r"name of applicant": 2,
        r"signature of applicant": 2,
        r"अर्जाचा नमुना": 5,
        r"आवेदन पत्र": 5
    }
}


# NORMALIZE DOCUMENT TEXT

def normalize_document_text(text):

    if not isinstance(text, str):
        return ""

    text = unicodedata.normalize("NFKC", text)

    text = text.casefold()

    text = re.sub(r"[\s_]+", " ", text)

    return text.strip()


# AUTOMATIC DOCUMENT CLASSIFICATION

def classify_document(text):

    normalized_text = normalize_document_text(text)

    if not normalized_text:

        return {
            "document_type": "unknown",
            "match_score": 0,
            "matched_keywords": []
        }

    results = []

    for document_type, rules in DOCUMENT_RULES.items():

        score = 0
        matched_keywords = []

        for pattern, weight in rules.items():

            match = re.search(
                pattern,
                normalized_text,
                re.IGNORECASE
            )

            if match:

                score += weight

                matched_keywords.append(
                    match.group()
                )

        results.append({
            "document_type": document_type,
            "match_score": score,
            "matched_keywords": matched_keywords
        })

    results.sort(
        key=lambda item: item["match_score"],
        reverse=True
    )

    best_match = results[0]
    second_match = results[1]

    # Reject weak or ambiguous classifications.

    if (
        best_match["match_score"] < 5
        or (
            best_match["match_score"]
            - second_match["match_score"]
        ) < 2
    ):

        return {
            "document_type": "unknown",
            "match_score": best_match["match_score"],
            "matched_keywords": []
        }

    return best_match


# HUMAN-READABLE DOCUMENT NAMES

def get_document_label(document_type):

    labels = {
        "aadhaar_card": "Aadhaar Card",
        "pan_card": "PAN Card",
        "bonafide_certificate": "Bonafide Certificate",
        "student_id": "Student ID Card",
        "income_certificate": "Income Certificate",
        "birth_certificate": "Birth Certificate",
        "medical_certificate": "Medical Certificate",
        "marksheet": "Marksheet",
        "application_form": "Application Form",
        "unknown": "Unknown Document"
    }

    return labels.get(
        document_type,
        "Unknown Document"
    )
