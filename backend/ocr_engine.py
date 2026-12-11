
import re
import unicodedata
from datetime import datetime, date

import cv2
import pymupdf as fitz
import numpy as np
import pytesseract

from image_preprocessor import preprocess_image


# ==========================================
# OCR CONFIGURATION
# ==========================================

MAX_PDF_PAGES = 5
MAX_IMAGE_PIXELS = 12000000
OCR_TIMEOUT = 120
OCR_LANGUAGES = "eng"


# ==========================================
# ADAPTIVE IMAGE PREPROCESSING
# ==========================================

def enhance_for_ocr(image):

    result = preprocess_image(image)

    return result["image"]


# ==========================================
# OCR CONFIDENCE SCORING
# ==========================================

def calculate_ocr_confidence(scores):

    valid_scores = []

    for score in scores:

        try:

            score = float(score)

            if 0 <= score <= 100:
                valid_scores.append(score)

        except (ValueError, TypeError):
            continue

    if not valid_scores:

        return {
            "score": None,
            "level": "unavailable",
            "word_count": 0
        }

    average = round(
        sum(valid_scores) / len(valid_scores),
        2
    )

    if average >= 85:
        level = "high"

    elif average >= 60:
        level = "moderate"

    else:
        level = "low"

    return {
        "score": average,
        "level": level,
        "word_count": len(valid_scores)
    }


# ==========================================
# OCR PROCESSING WITH CONFIDENCE
# ==========================================

def run_ocr_with_confidence(image):

    processed_image = enhance_for_ocr(image)

    data = pytesseract.image_to_data(
        processed_image,
        lang=OCR_LANGUAGES,
        config="--oem 3 --psm 6",
        output_type=pytesseract.Output.DICT,
        timeout=OCR_TIMEOUT
    )

    lines = {}
    confidence_scores = []

    for i, word in enumerate(data["text"]):

        word = str(word).strip()

        if not word:
            continue

        line_key = (
            data["page_num"][i],
            data["block_num"][i],
            data["par_num"][i],
            data["line_num"][i]
        )

        if line_key not in lines:
            lines[line_key] = []

        lines[line_key].append(word)

        confidence_scores.append(
            data["conf"][i]
        )

    extracted_text = "\n".join(
        " ".join(words)
        for words in lines.values()
    )

    confidence = calculate_ocr_confidence(
        confidence_scores
    )

    return {
        "text": extracted_text,
        "confidence": confidence
    }


# ==========================================
# BACKWARD COMPATIBLE OCR
# ==========================================

def run_ocr(image):

    result = run_ocr_with_confidence(image)

    return result["text"]


# ==========================================
# IMAGE TEXT EXTRACTION
# ==========================================

def extract_text_from_image_with_confidence(image_path):

    image = cv2.imread(image_path)

    if image is None:
        raise ValueError(
            "Unable to read uploaded image."
        )

    return run_ocr_with_confidence(image)


def extract_text_from_image(image_path):

    result = extract_text_from_image_with_confidence(
        image_path
    )

    return result["text"]


# ==========================================
# PDF TEXT EXTRACTION WITH CONFIDENCE
# ==========================================

def extract_text_from_pdf_with_confidence(pdf_path):

    content = []

    weighted_score = 0.0
    total_words = 0

    ocr_pages = 0
    digital_pages = 0

    with fitz.open(pdf_path) as document:

        if not document.is_pdf:
            raise ValueError(
                "Invalid PDF document."
            )

        if document.needs_pass:
            raise ValueError(
                "Password-protected PDFs are not supported."
            )

        if len(document) > MAX_PDF_PAGES:
            raise ValueError(
                f"PDF must contain at most {MAX_PDF_PAGES} pages."
            )

        for page in document:

            existing_text = page.get_text().strip()

            # Use directly available PDF text when possible.

            if len(existing_text) >= 30:

                content.append(existing_text)

                digital_pages += 1

                continue

            # Convert scanned pages into images.

            zoom = 200 / 72

            estimated_pixels = (
                page.rect.width * zoom *
                page.rect.height * zoom
            )

            if estimated_pixels > MAX_IMAGE_PIXELS:

                raise ValueError(
                    "PDF page resolution is too large."
                )

            pixmap = page.get_pixmap(
                matrix=fitz.Matrix(zoom, zoom),
                colorspace=fitz.csRGB,
                alpha=False
            )

            image = np.frombuffer(
                pixmap.samples,
                dtype=np.uint8
            ).reshape(
                pixmap.height,
                pixmap.width,
                3
            )

            image = cv2.cvtColor(
                image,
                cv2.COLOR_RGB2BGR
            )

            result = run_ocr_with_confidence(image)

            content.append(result["text"])

            ocr_pages += 1

            confidence = result["confidence"]

            if (
                confidence["score"] is not None
                and confidence["word_count"] > 0
            ):

                weighted_score += (
                    confidence["score"] *
                    confidence["word_count"]
                )

                total_words += confidence["word_count"]

    # Aggregate confidence across recognized words.

    if total_words > 0:

        average = round(
            weighted_score / total_words,
            2
        )

        if average >= 85:
            level = "high"

        elif average >= 60:
            level = "moderate"

        else:
            level = "low"

        overall_confidence = {
            "score": average,
            "level": level,
            "word_count": total_words
        }

    else:

        overall_confidence = {
            "score": None,
            "level": "unavailable",
            "word_count": 0
        }

    return {
        "text": "\n".join(content),
        "confidence": overall_confidence,
        "ocr_pages": ocr_pages,
        "digital_pages": digital_pages
    }


def extract_text_from_pdf(pdf_path):

    result = extract_text_from_pdf_with_confidence(
        pdf_path
    )

    return result["text"]


# ==========================================
# TEXT NORMALIZATION
# ==========================================

def normalize_text(text):

    if not isinstance(text, str):
        return ""

    text = unicodedata.normalize("NFKC", text)

    text = text.replace("|", " ")
    text = text.replace("：", ":")
    text = text.replace("–", "-")
    text = text.replace("—", "-")

    lines = []

    for line in text.splitlines():

        line = re.sub(r"[ \t]+", " ", line)

        line = line.strip(" ~_<>")

        if len(line) > 2:
            lines.append(line)

    return "\n".join(lines)


# ==========================================
# FIELD LABEL RECOGNITION
# ==========================================

NAME_LABEL = (
    r"name\s+of\s+(?:the\s+)?student"
    r"|student\s+name"
    r"|full\s+name"
    r"|applicant(?:'s)?\s+name"
    r"|candidate(?:'s)?\s+name"
    r"|name"
    r"|विद्यार्थ्याचे नाव"
    r"|पूर्ण नाव"
    r"|नाम"
    r"|नाव"
)

DOB_LABEL = (
    r"date\s+of\s+birth"
    r"|d\.?\s*o\.?\s*b\.?"
    r"|birth\s+date"
    r"|जन्म\s*तिथि"
    r"|जन्म\s*तारीख"
    r"|जन्मदिनांक"
)

GENDER_LABEL = (
    r"gender|sex|लिंग"
)

ADDRESS_LABEL = (
    r"permanent\s+address"
    r"|residential\s+address"
    r"|postal\s+address"
    r"|address"
    r"|स्थायी पता"
    r"|पता"
    r"|पत्ता"
)

ID_LABEL = (
    r"prn(?:\s*\([^)]*\))?"
    r"|university\s*(?:no\.?|number)"
    r"|enrollment\s*(?:no\.?|number)"
    r"|registration\s*(?:no\.?|number)"
    r"|student\s*(?:id|number)"
    r"|document\s*(?:id|no\.?|number)"
    r"|id\s*(?:no\.?|number)"
    r"|pan\s*(?:no\.?|number)?"
)

FIELD_STOP = (
    rf"^\s*(?:{NAME_LABEL}|{DOB_LABEL}|"
    rf"{GENDER_LABEL}|{ADDRESS_LABEL}|"
    rf"{ID_LABEL}|course|category|"
    r"year|semester|date|reference|"
    r"father|mother|signature|principal|"
    r"patient|certificate|application|"
    r"roll|seat|income)\b"
)

DATE_PATTERN = (
    r"\b(?:"
    r"\d{1,2}[/-]\d{1,2}[/-]\d{4}"
    r"|\d{4}[/-]\d{1,2}[/-]\d{1,2}"
    r"|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}"
    r")\b"
)


def get_label_values(lines, label):

    pattern = re.compile(
        rf"^\s*(?:{label})"
        rf"(?!\w)\s*[:=\-]?\s*(.*)$",
        re.IGNORECASE
    )

    for index, line in enumerate(lines):

        match = pattern.match(line)

        if match:

            value = match.group(1).strip()

            if not value and index + 1 < len(lines):

                next_line = lines[index + 1]

                if not re.match(
                    FIELD_STOP,
                    next_line,
                    re.IGNORECASE
                ):

                    value = next_line

            yield index, value


# ==========================================
# NAME EXTRACTION
# ==========================================

def extract_name(lines):

    for _, value in get_label_values(
        lines,
        NAME_LABEL
    ):

        value = re.sub(
            r"^(?:Mr|Mrs|Ms|Miss|Shri|Smt)\.?\s+",
            "",
            value,
            flags=re.IGNORECASE
        )

        match = re.match(
            r"([A-Za-z]+(?:['-][A-Za-z]+)?"
            r"(?:\s+[A-Za-z]+(?:['-][A-Za-z]+)?){1,5})",
            value
        )

        if match:
            return match.group(1).strip()

        match = re.match(
            r"([\u0900-\u097F]+"
            r"(?:\s+[\u0900-\u097F]+){1,5})",
            value
        )

        if match:
            return match.group(1).strip()

    return ""


# ==========================================
# DATE OF BIRTH VALIDATION
# ==========================================

def valid_birth_date(value):

    formats = [
        "%d/%m/%Y",
        "%d-%m-%Y",
        "%Y/%m/%d",
        "%Y-%m-%d",
        "%d %B %Y",
        "%d %b %Y"
    ]

    for fmt in formats:

        try:

            parsed = datetime.strptime(
                value,
                fmt
            ).date()

            if date(1900, 1, 1) <= parsed <= date.today():

                return parsed.strftime("%d/%m/%Y")

        except ValueError:
            continue

    return ""


# ==========================================
# DATE OF BIRTH EXTRACTION
# ==========================================

def extract_dob(lines):

    for _, value in get_label_values(
        lines,
        DOB_LABEL
    ):

        for match in re.finditer(
            DATE_PATTERN,
            value
        ):

            validated = valid_birth_date(
                match.group()
            )

            if validated:
                return validated

    return ""


# ==========================================
# GENDER EXTRACTION
# ==========================================

def extract_gender(lines):

    for _, value in get_label_values(
        lines,
        GENDER_LABEL
    ):

        value = value.lower().strip()

        if re.match(
            r"^(?:female|महिला|स्त्री)\b",
            value
        ):
            return "Female"

        if re.match(
            r"^(?:male|पुरुष)\b",
            value
        ):
            return "Male"

        if re.match(
            r"^(?:other|अन्य|इतर)\b",
            value
        ):
            return "Other"

    return ""


# ==========================================
# DOCUMENT IDENTIFIER EXTRACTION
# ==========================================

def extract_document_id(lines):

    for _, value in get_label_values(
        lines,
        ID_LABEL
    ):

        pan = re.search(
            r"\b[A-Z]{5}\d{4}[A-Z]\b",
            value.upper()
        )

        if pan:
            return pan.group()

        identifier = re.search(
            r"\b[A-Z0-9][A-Z0-9/-]{4,24}\b",
            value.upper()
        )

        if identifier and any(
            char.isdigit()
            for char in identifier.group()
        ):

            return identifier.group()

    return ""


# ==========================================
# ADDRESS CLEANING
# ==========================================

def clean_address(value):

    value = re.sub(
        r"[~_|<>]+",
        " ",
        value
    )

    value = re.sub(
        r",\s*\d{1,5}\.?\s*$",
        "",
        value
    )

    value = re.sub(
        r"\s+",
        " ",
        value
    )

    return value.strip(" ,.;:-")


# ==========================================
# ADDRESS EXTRACTION
# ==========================================

def extract_address(lines):

    for index, value in get_label_values(
        lines,
        ADDRESS_LABEL
    ):

        address_parts = []

        # Recover address text displaced by table OCR.

        if index > 0:

            previous = lines[index - 1]

            if (
                re.match(
                    r"^(?:plot|flat|house|room|"
                    r"building|block|door)\b",
                    previous,
                    re.IGNORECASE
                )
                and not re.match(
                    FIELD_STOP,
                    previous,
                    re.IGNORECASE
                )
            ):

                address_parts.append(
                    clean_address(previous)
                )

        if value:

            cleaned = clean_address(value)

            if cleaned:
                address_parts.append(cleaned)

        # Capture additional address lines.

        for next_line in lines[index + 1:index + 4]:

            if re.match(
                FIELD_STOP,
                next_line,
                re.IGNORECASE
            ):
                break

            if re.search(
                r"this\s+is\s+to\s+certify"
                r"|bonafide|academic\s+year"
                r"|issued|certified|signature"
                r"|principal|college\s+of",
                next_line,
                re.IGNORECASE
            ):
                break

            if address_parts and re.search(
                r"\b\d{6}\b",
                " ".join(address_parts)
            ):
                break

            cleaned = clean_address(next_line)

            if cleaned and cleaned not in address_parts:

                address_parts.append(cleaned)

        if address_parts:

            return ", ".join(address_parts)

    return ""


# ==========================================
# STRUCTURED INFORMATION EXTRACTION
# ==========================================

def parse_extracted_data(text):

    normalized = normalize_text(text)

    lines = normalized.splitlines()

    return {
        "name": extract_name(lines),
        "dob": extract_dob(lines),
        "gender": extract_gender(lines),
        "address": extract_address(lines),
        "id_number": extract_document_id(lines)
    }
