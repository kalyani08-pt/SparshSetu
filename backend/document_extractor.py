
import re

from document_classifier import classify_document

from ocr_engine import (
    normalize_text,
    parse_extracted_data,
    get_label_values,
    valid_birth_date,
    DATE_PATTERN
)


# DOCUMENT-SPECIFIC FIELD LABELS

DOCUMENT_PROFILES = {

    "aadhaar_card": {
        "name": r"full name|name|नाम|नाव",
        "id": r"aadhaar\s*(?:no\.?|number)|uid"
    },

    "pan_card": {
        "name": r"full name|name|नाम",
        "id": r"permanent account number|pan\s*(?:no\.?|number)?"
    },

    "student_id": {
        "name": r"name of student|student name|full name|name",
        "id": r"prn(?:\s*\([^)]*\))?|student id|roll\s*(?:no\.?|number)"
    },

    "bonafide_certificate": {
        "name": r"name of student|student name|full name|name",
        "id": r"prn(?:\s*\([^)]*\))?|university\s*(?:no\.?|number)"
    },

    "income_certificate": {
        "name": r"name of applicant|applicant name|beneficiary name|name",
        "id": r"certificate\s*(?:no\.?|number)|reference\s*(?:no\.?|number)"
    },

    "birth_certificate": {
        "name": r"name of child|child(?:'s)? name|name",
        "id": r"registration\s*(?:no\.?|number)|certificate\s*(?:no\.?|number)"
    },

    "medical_certificate": {
        "name": r"name of patient|patient(?:'s)? name",
        "id": r"patient id|certificate\s*(?:no\.?|number)"
    },

    "marksheet": {
        "name": r"name of student|student name|candidate name|name",
        "id": r"prn(?:\s*\([^)]*\))?|seat\s*(?:no\.?|number)|roll\s*(?:no\.?|number)"
    },

    "application_form": {
        "name": r"name of applicant|applicant name|full name|name",
        "id": r"application\s*(?:no\.?|number)|registration\s*(?:no\.?|number)"
    }
}


# DOCUMENT-SPECIFIC NAME EXTRACTION

def extract_profile_name(lines, label):

    for _, value in get_label_values(lines, label):

        value = re.sub(
            r"^(?:Mr|Mrs|Ms|Miss|Dr|Shri|Smt)\.?\s+",
            "",
            value,
            flags=re.IGNORECASE
        )

        match = re.fullmatch(
            r"[^\W\d_]+(?:['-][^\W\d_]+)*"
            r"(?:\s+[^\W\d_]+(?:['-][^\W\d_]+)*){0,5}",
            value,
            re.UNICODE
        )

        if match:
            return match.group().strip()

    return ""


# DOCUMENT-SPECIFIC ID EXTRACTION

def extract_profile_id(lines, label):

    for _, value in get_label_values(lines, label):

        match = re.search(
            r"\b[A-Z0-9][A-Z0-9/-]{3,29}\b",
            value.upper()
        )

        if match and any(
            char.isdigit() for char in match.group()
        ):
            return match.group()

    return ""


# AADHAAR NUMBER EXTRACTION

def extract_aadhaar_number(text):

    matches = re.findall(
        r"(?<!\d)[2-9]\d{3}\s?\d{4}\s?\d{4}(?!\d)",
        text
    )

    numbers = {
        re.sub(r"\s+", "", number)
        for number in matches
    }

    if len(numbers) == 1:

        number = numbers.pop()

        # Return only a masked identifier for privacy.
        return "XXXX XXXX " + number[-4:]

    return ""


# PAN NUMBER EXTRACTION

def extract_pan_number(text):

    matches = set(re.findall(
        r"\b[A-Z]{5}\d{4}[A-Z]\b",
        text.upper()
    ))

    if len(matches) == 1:
        return matches.pop()

    return ""


# CONTEXTUAL NAME EXTRACTION

def extract_contextual_name(text, document_type):

    if document_type == "bonafide_certificate":

        pattern = (
            r"this\s+is\s+to\s+certify\s+that\s+"
            r"(?:(?:Mr|Mrs|Ms|Miss)\.?\s+)?"
            r"([A-Za-z]+(?:\s+[A-Za-z]+){1,5})"
            r"\s+is\s+(?:a\s+)?(?:bonafide|bona fide)"
        )

        match = re.search(
            pattern,
            text,
            re.IGNORECASE
        )

        if match:
            return match.group(1).strip()

    return ""


# DOCUMENT-SPECIFIC DATE OF BIRTH

def extract_profile_dob(lines):

    labels = (
        r"date of birth|birth date|"
        r"d\.?\s*o\.?\s*b\.?|"
        r"जन्म तारीख|जन्म तिथि|जन्मदिनांक"
    )

    for _, value in get_label_values(lines, labels):

        for match in re.finditer(DATE_PATTERN, value):

            validated = valid_birth_date(
                match.group()
            )

            if validated:
                return validated

    return ""


# MAIN DOCUMENT EXTRACTION PIPELINE

def extract_document_fields(text):

    if not isinstance(text, str):
        text = ""

    classification = classify_document(text)

    document_type = classification["document_type"]

    normalized = normalize_text(text)

    lines = normalized.splitlines()

    # Reuse existing generic extraction rules.
    fields = parse_extracted_data(text)

    profile = DOCUMENT_PROFILES.get(document_type)

    if profile:

        name = extract_profile_name(
            lines,
            profile["name"]
        )

        if name:
            fields["name"] = name

        identifier = extract_profile_id(
            lines,
            profile["id"]
        )

        # Avoid carrying unrelated IDs between document types.
        fields["id_number"] = identifier

    # Document-specific special handling.

    if document_type == "aadhaar_card":

        fields["id_number"] = extract_aadhaar_number(
            normalized
        )

    elif document_type == "pan_card":

        fields["id_number"] = extract_pan_number(
            normalized
        )

        # Standard PAN cards do not contain an address.
        fields["address"] = ""

    elif document_type == "bonafide_certificate":

        if not fields["name"]:

            fields["name"] = extract_contextual_name(
                normalized,
                document_type
            )

    elif document_type == "medical_certificate":

        # Do not confuse a doctor's name with the patient's.
        fields["name"] = extract_profile_name(
            lines,
            profile["name"]
        )

    dob = extract_profile_dob(lines)

    if dob:
        fields["dob"] = dob

    return {
        "document_type": document_type,
        "match_score": classification["match_score"],
        "fields": fields
    }
