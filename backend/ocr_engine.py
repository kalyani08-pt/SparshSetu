import os
import re
import cv2
import fitz
import pytesseract

# Uncomment and set path if Tesseract isn't in system PATH on Windows:
# pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

def enhance_for_ocr(image):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    binary = cv2.adaptiveThreshold(
        blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 2
    )
    return binary

def extract_text_from_image(image_path):
    img = cv2.imread(image_path)
    processed_img = enhance_for_ocr(img)
    config = "--oem 3 --psm 6"
    return pytesseract.image_to_string(processed_img, lang="eng+hin+mar", config=config)

def extract_text_from_pdf(pdf_path):
    content = ""
    document = fitz.open(pdf_path)
    for index, page in enumerate(document):
        pixmap = page.get_pixmap(dpi=300)
        temp_img = f"{pdf_path}_{index}.png"
        pixmap.save(temp_img)
        content += extract_text_from_image(temp_img) + "\n"
        if os.path.exists(temp_img):
            os.remove(temp_img)
    return content

def parse_extracted_data(text):
    result = {"name": "", "dob": "", "gender": "", "address": "", "id_number": ""}
    sanitized_text = re.sub(r"[|]", " ", text)
    lines = [line.strip() for line in sanitized_text.split("\n") if len(line.strip()) > 2]

    # DOB Parsing
    dob_regex = [r"\b\d{2}[/-]\d{2}[/-]\d{4}\b", r"\b\d{4}[/-]\d{2}[/-]\d{2}\b", r"\b\d{2}\s[A-Za-z]{3,9}\s\d{4}\b"]
    for line in lines:
        for pattern in dob_regex:
            match = re.search(pattern, line)
            if match:
                result["dob"] = match.group()
                break
        if result["dob"]:
            break

    # Gender Parsing
    for line in lines:
        lower = line.lower()
        if "female" in lower:
            result["gender"] = "Female"
            break
        elif "male" in lower:
            result["gender"] = "Male"
            break

    # PAN / Generic ID Parsing
    pan_match = re.search(r"\b[A-Z]{5}\d{4}[A-Z]\b", sanitized_text)
    if pan_match:
        result["id_number"] = pan_match.group()

    # Name Parsing
    ignore_terms = {"government", "india", "address", "birth", "male", "female"}
    for line in lines:
        if any(word in line.lower() for word in ignore_terms):
            continue
        if re.match(r"^[A-Z][a-z]+(\s[A-Z][a-z]+)+$", line):
            result["name"] = line
            break

    # Address Parsing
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