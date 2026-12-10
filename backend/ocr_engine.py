
import re
import cv2
import fitz
import numpy as np
import pytesseract

MAX_PDF_PAGES = 5
MAX_IMAGE_PIXELS = 12000000
OCR_TIMEOUT = 120
OCR_LANGUAGES = "eng+hin+mar"


# IMAGE PREPROCESSING
def enhance_for_ocr(image):

    if image is None or image.size == 0:
        raise ValueError("Invalid or unreadable image.")

    height, width = image.shape[:2]

    if height * width > MAX_IMAGE_PIXELS:
        raise ValueError("Image resolution is too large.")

    gray = cv2.cvtColor(
        image,
        cv2.COLOR_BGR2GRAY
    )

    blur = cv2.GaussianBlur(
        gray,
        (5, 5),
        0
    )

    binary = cv2.adaptiveThreshold(
        blur,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        31,
        2
    )

    return binary


# OCR PROCESSING
def run_ocr(image):

    processed_image = enhance_for_ocr(image)

    return pytesseract.image_to_string(
        processed_image,
        lang=OCR_LANGUAGES,
        config="--oem 3 --psm 6",
        timeout=OCR_TIMEOUT
    )


# EXTRACT TEXT FROM IMAGE
def extract_text_from_image(image_path):

    image = cv2.imread(image_path)

    if image is None:
        raise ValueError("Unable to read uploaded image.")

    return run_ocr(image)


# EXTRACT TEXT FROM PDF
def extract_text_from_pdf(pdf_path):

    content = []

    with fitz.open(pdf_path) as document:

        if not document.is_pdf:
            raise ValueError("Invalid PDF document.")

        if document.needs_pass:
            raise ValueError(
                "Password-protected PDFs are not supported."
            )

        if len(document) > MAX_PDF_PAGES:
            raise ValueError(
                f"PDF must contain at most {MAX_PDF_PAGES} pages."
            )

        for page in document:

            # Use embedded text when available.
            existing_text = page.get_text().strip()

            if len(existing_text) >= 30:
                content.append(existing_text)
                continue

            # Use OCR for scanned document pages.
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

            content.append(run_ocr(image))

    return "\n".join(content)


# STRUCTURED INFORMATION EXTRACTION
def parse_extracted_data(text):

    result = {
        "name": "",
        "dob": "",
        "gender": "",
        "address": "",
        "id_number": ""
    }

    sanitized_text = re.sub(r"[|]", " ", text)

    lines = [
        line.strip()
        for line in sanitized_text.split("\n")
        if len(line.strip()) > 2
    ]

    # DATE OF BIRTH
    dob_patterns = [
        r"\b\d{2}[/-]\d{2}[/-]\d{4}\b",
        r"\b\d{4}[/-]\d{2}[/-]\d{2}\b",
        r"\b\d{2}\s[A-Za-z]{3,9}\s\d{4}\b"
    ]

    for line in lines:

        for pattern in dob_patterns:

            match = re.search(pattern, line)

            if match:
                result["dob"] = match.group()
                break

        if result["dob"]:
            break

    # GENDER
    for line in lines:

        lower = line.lower()

        if re.search(r"\bfemale\b", lower):
            result["gender"] = "Female"
            break

        elif re.search(r"\bmale\b", lower):
            result["gender"] = "Male"
            break

    # PAN / DOCUMENT NUMBER
    pan_match = re.search(
        r"\b[A-Z]{5}\d{4}[A-Z]\b",
        sanitized_text.upper()
    )

    if pan_match:
        result["id_number"] = pan_match.group()

    # NAME
    ignore_terms = {
        "government",
        "india",
        "address",
        "birth",
        "male",
        "female"
    }

    for line in lines:

        if any(
            word in line.lower()
            for word in ignore_terms
        ):
            continue

        if re.match(
            r"^[A-Z][a-z]+(\s[A-Z][a-z]+)+$",
            line
        ):
            result["name"] = line
            break

    # ADDRESS
    address_block = []
    start = False

    for line in lines:

        if "address" in line.lower():
            start = True
            continue

        if start:

            if len(line.split()) < 2:
                break

            address_block.append(line)

            if len(address_block) >= 3:
                break

    result["address"] = ", ".join(address_block)

    return result
