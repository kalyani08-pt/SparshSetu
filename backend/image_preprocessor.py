
import cv2
import numpy as np


# IMAGE PROCESSING LIMITS

MAX_IMAGE_PIXELS = 12000000
MAX_IMAGE_DIMENSION = 2200
MIN_IMAGE_DIMENSION = 1000


# IMAGE VALIDATION

def validate_image(image):

    if image is None or image.size == 0:
        raise ValueError("Invalid or unreadable image.")

    if image.ndim not in (2, 3):
        raise ValueError("Unsupported image format.")

    height, width = image.shape[:2]

    if height * width > MAX_IMAGE_PIXELS:
        raise ValueError("Image resolution is too large.")


# ADAPTIVE IMAGE RESIZING

def resize_image(image):

    height, width = image.shape[:2]

    longest_side = max(height, width)

    if longest_side > MAX_IMAGE_DIMENSION:

        scale = MAX_IMAGE_DIMENSION / longest_side

        interpolation = cv2.INTER_AREA

    elif longest_side < MIN_IMAGE_DIMENSION:

        scale = MIN_IMAGE_DIMENSION / longest_side

        interpolation = cv2.INTER_CUBIC

    else:
        return image

    new_width = max(1, int(width * scale))
    new_height = max(1, int(height * scale))

    return cv2.resize(
        image,
        (new_width, new_height),
        interpolation=interpolation
    )


# GRAYSCALE CONVERSION

def convert_to_grayscale(image):

    if image.ndim == 2:
        return image.copy()

    if image.shape[2] == 4:

        return cv2.cvtColor(
            image,
            cv2.COLOR_BGRA2GRAY
        )

    return cv2.cvtColor(
        image,
        cv2.COLOR_BGR2GRAY
    )


# IMAGE QUALITY ASSESSMENT

def assess_image_quality(gray):

    brightness = float(np.mean(gray))

    contrast = float(np.std(gray))

    sharpness = float(
        cv2.Laplacian(
            gray,
            cv2.CV_64F
        ).var()
    )

    return {
        "brightness": round(brightness, 2),
        "contrast": round(contrast, 2),
        "sharpness": round(sharpness, 2),
        "dark_image": brightness < 90,
        "low_contrast": contrast < 35,
        "blurry_image": sharpness < 100
    }


# BRIGHTNESS CORRECTION

def correct_brightness(gray):

    brightness = float(np.mean(gray))

    if brightness >= 90:
        return gray

    gamma = 0.65

    lookup_table = np.array([
        ((i / 255.0) ** gamma) * 255
        for i in range(256)
    ]).astype(np.uint8)

    return cv2.LUT(gray, lookup_table)


# ADAPTIVE CONTRAST ENHANCEMENT

def enhance_contrast(gray):

    clahe = cv2.createCLAHE(
        clipLimit=2.0,
        tileGridSize=(8, 8)
    )

    return clahe.apply(gray)


# LIGHTWEIGHT NOISE REDUCTION

def reduce_noise(gray):

    return cv2.medianBlur(gray, 3)


# IMAGE SHARPENING

def sharpen_image(gray):

    blurred = cv2.GaussianBlur(
        gray,
        (0, 0),
        1.0
    )

    return cv2.addWeighted(
        gray,
        1.5,
        blurred,
        -0.5,
        0
    )


# ADAPTIVE THRESHOLDING

def apply_threshold(gray):

    if min(gray.shape[:2]) < 32:
        return gray

    return cv2.adaptiveThreshold(
        gray,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        31,
        10
    )


# MAIN ADAPTIVE PREPROCESSING PIPELINE

def preprocess_image(image):

    validate_image(image)

    resized = resize_image(image)

    gray = convert_to_grayscale(resized)

    quality = assess_image_quality(gray)

    processed = gray.copy()

    applied_steps = [
        "resize_check",
        "grayscale"
    ]

    if quality["dark_image"]:

        processed = correct_brightness(processed)

        applied_steps.append(
            "brightness_correction"
        )

    if quality["low_contrast"]:

        processed = enhance_contrast(processed)

        applied_steps.append(
            "contrast_enhancement"
        )

    if quality["dark_image"] or quality["low_contrast"]:

        processed = reduce_noise(processed)

        applied_steps.append(
            "noise_reduction"
        )

    if quality["blurry_image"]:

        processed = sharpen_image(processed)

        applied_steps.append(
            "sharpening"
        )

    if quality["dark_image"] or quality["low_contrast"]:

        processed = apply_threshold(processed)

        applied_steps.append(
            "adaptive_thresholding"
        )

    return {
        "image": processed,
        "quality": quality,
        "applied_steps": applied_steps
    }
