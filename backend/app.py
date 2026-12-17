
import os
import re
import time
from tempfile import TemporaryDirectory
from threading import BoundedSemaphore

from flask import (
    Flask,
    send_from_directory,
    request,
    jsonify,
    send_file,
    g
)

from auth import require_auth
from database import pool

from ocr_engine import (
    extract_text_from_pdf_with_confidence,
    extract_text_from_image_with_confidence
)

from document_extractor import extract_document_fields
from document_merger import merge_documents
from pdf_generator import generate_pdf_buffer


# ==================================================
# APPLICATION CONFIGURATION
# ==================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DIST_DIR = os.path.abspath(
    os.path.join(BASE_DIR, "..", "frontend", "dist")
)

app = Flask(
    __name__,
    static_folder=DIST_DIR,
    static_url_path=""
)

MAX_UPLOAD_SIZE = 10 * 1024 * 1024
MAX_FILES = 3

app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_SIZE

SUPPORTED_FORMATS = {
    "pdf",
    "png",
    "jpg",
    "jpeg"
}

# Limit concurrent OCR processing per server process.
ocr_slots = BoundedSemaphore(1)


# ==================================================
# SECURITY HELPERS
# ==================================================

def is_supported(filename):

    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower()
        in SUPPORTED_FORMATS
    )


def valid_file_signature(file, extension):

    header = file.stream.read(1024)
    file.stream.seek(0)

    if extension == "pdf":
        return header.startswith(b"%PDF-")

    if extension == "png":
        return header.startswith(
            b"\x89PNG\r\n\x1a\n"
        )

    if extension in ("jpg", "jpeg"):
        return header.startswith(b"\xff\xd8\xff")

    return False


def error_response(message, status=400):

    return jsonify({
        "success": False,
        "error": message
    }), status


@app.errorhandler(413)
def upload_too_large(error):

    return error_response(
        "Request exceeds the 10 MB upload limit.",
        413
    )


@app.after_request
def add_security_headers(response):

    response.headers["X-Content-Type-Options"] = "nosniff"

    response.headers["Referrer-Policy"] = (
        "strict-origin-when-cross-origin"
    )

    if request.path.startswith("/api/"):

        response.headers["Cache-Control"] = (
            "no-store, private"
        )

    return response


# ==================================================
# DATABASE HEALTH CHECK
# ==================================================

@app.route("/api/health", methods=["GET"])
def health_check():

    try:

        with pool.connection() as conn:
            conn.execute("SELECT 1")

        return jsonify({
            "success": True,
            "status": "healthy",
            "database": "connected"
        })

    except Exception:

        app.logger.exception(
            "Database health check failed"
        )

        return jsonify({
            "success": False,
            "status": "unhealthy",
            "database": "unavailable"
        }), 503


# ==================================================
# 1. SYNCHRONIZE CLERK USER
# ==================================================

@app.route("/api/users/sync", methods=["POST"])
@require_auth
def sync_user():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return error_response("Invalid request.")

    full_name = data.get("full_name")
    email = data.get("email")

    if not isinstance(full_name, str) or not full_name.strip():

        return error_response(
            "Full name is required."
        )

    if not isinstance(email, str):

        return error_response(
            "Invalid email."
        )

    try:

        with pool.connection() as conn:

            with conn.cursor() as cursor:

                query = """
                    INSERT INTO users
                    (
                        clerk_id,
                        full_name,
                        email,
                        profile_image_url
                    )
                    VALUES (%s, %s, %s, %s)

                    ON CONFLICT (clerk_id)
                    DO UPDATE SET
                        full_name = EXCLUDED.full_name,
                        email = EXCLUDED.email,
                        profile_image_url =
                            EXCLUDED.profile_image_url
                """

                cursor.execute(query, (
                    g.user_id,
                    full_name.strip()[:100],
                    email[:255],
                    data.get("profile_image_url")
                ))

        return jsonify({
            "success": True,
            "message": "User synced"
        })

    except Exception:

        app.logger.error(
            "User synchronization failed"
        )

        return error_response(
            "Unable to synchronize user.",
            500
        )


# ==================================================
# 2. RETRIEVE POSTS WITH COMMENTS
# ==================================================

@app.route("/api/posts", methods=["GET"])
@require_auth
def get_posts():

    try:

        with pool.connection() as conn:

            with conn.cursor() as cursor:

                query = """
                    SELECT
                        p.*,
                        u.full_name,
                        u.profile_image_url,

                        COALESCE(
                            (
                                SELECT json_agg(
                                    json_build_object(
                                        'id', c.id,
                                        'post_id', c.post_id,
                                        'content', c.content,
                                        'created_at', c.created_at,
                                        'full_name', cu.full_name,
                                        'profile_image_url',
                                            cu.profile_image_url
                                    )
                                    ORDER BY
                                        c.created_at ASC,
                                        c.id ASC
                                )

                                FROM comments c

                                JOIN users cu
                                    ON c.user_id = cu.clerk_id

                                WHERE c.post_id = p.id
                            ),
                            '[]'::json
                        ) AS comments

                    FROM posts p

                    JOIN users u
                        ON p.user_id = u.clerk_id

                    ORDER BY
                        p.created_at DESC,
                        p.id DESC
                """

                cursor.execute(query)

                posts = cursor.fetchall()

        # Avoid exposing internal authentication IDs.
        for post in posts:
            post.pop("user_id", None)

        return jsonify({
            "success": True,
            "data": posts
        })

    except Exception:

        app.logger.error(
            "Failed to retrieve posts"
        )

        return error_response(
            "Unable to load community posts.",
            500
        )


# ==================================================
# 3. CREATE COMMUNITY POST
# ==================================================

@app.route("/api/posts", methods=["POST"])
@require_auth
def create_post():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return error_response("Invalid request.")

    title = data.get("title", "")
    description = data.get("description", "")
    category = data.get("category", "Education")

    if not isinstance(title, str) or not title.strip():

        return error_response(
            "Post title is required."
        )

    if not isinstance(description, str) or not description.strip():

        return error_response(
            "Post description is required."
        )

    if len(title) > 255:

        return error_response(
            "Post title is too long."
        )

    if len(description) > 5000:

        return error_response(
            "Post description is too long."
        )

    if category not in ("Education", "Healthcare"):

        return error_response(
            "Invalid category."
        )

    try:

        with pool.connection() as conn:

            with conn.cursor() as cursor:

                query = """
                    INSERT INTO posts
                    (
                        user_id,
                        title,
                        category,
                        description,
                        target_amount
                    )

                    VALUES (%s, %s, %s, %s, %s)

                    RETURNING id
                """

                cursor.execute(query, (
                    g.user_id,
                    title.strip(),
                    category,
                    description.strip(),
                    data.get("target_amount", 0.0)
                ))

                post_id = cursor.fetchone()["id"]

        return jsonify({
            "success": True,
            "post_id": post_id
        })

    except Exception:

        app.logger.error(
            "Failed to create post"
        )

        return error_response(
            "Unable to publish post.",
            500
        )


# ==================================================
# 4. RETRIEVE INDIVIDUAL COMMENTS
# ==================================================

@app.route(
    "/api/posts/<int:post_id>/comments",
    methods=["GET"]
)
@require_auth
def get_comments(post_id):

    try:

        with pool.connection() as conn:

            with conn.cursor() as cursor:

                query = """
                    SELECT
                        c.id,
                        c.post_id,
                        c.content,
                        c.created_at,
                        u.full_name,
                        u.profile_image_url

                    FROM comments c

                    JOIN users u
                        ON c.user_id = u.clerk_id

                    WHERE c.post_id = %s

                    ORDER BY
                        c.created_at ASC,
                        c.id ASC
                """

                cursor.execute(query, (post_id,))

                comments = cursor.fetchall()

        return jsonify({
            "success": True,
            "data": comments
        })

    except Exception:

        app.logger.error(
            "Failed to retrieve comments"
        )

        return error_response(
            "Unable to load comments.",
            500
        )


# ==================================================
# 5. ADD COMMENT
# ==================================================

@app.route("/api/comments", methods=["POST"])
@require_auth
def add_comment():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return error_response("Invalid request.")

    post_id = data.get("post_id")
    content = data.get("content", "")

    if type(post_id) is not int or post_id <= 0:

        return error_response(
            "Invalid post ID."
        )

    if not isinstance(content, str) or not content.strip():

        return error_response(
            "Comment cannot be empty."
        )

    if len(content) > 2000:

        return error_response(
            "Comment is too long."
        )

    try:

        with pool.connection() as conn:

            with conn.cursor() as cursor:

                query = """
                    WITH inserted_comment AS (

                        INSERT INTO comments
                        (
                            post_id,
                            user_id,
                            content
                        )

                        VALUES (%s, %s, %s)

                        RETURNING *
                    )

                    SELECT
                        c.id,
                        c.post_id,
                        c.content,
                        c.created_at,
                        u.full_name,
                        u.profile_image_url

                    FROM inserted_comment c

                    JOIN users u
                        ON c.user_id = u.clerk_id
                """

                cursor.execute(query, (
                    post_id,
                    g.user_id,
                    content.strip()
                ))

                comment = cursor.fetchone()

        return jsonify({
            "success": True,
            "message": "Comment added",
            "data": comment
        })

    except Exception:

        app.logger.error(
            "Failed to add comment"
        )

        return error_response(
            "Unable to submit comment.",
            500
        )


# ==================================================
# 6. SECURE OCR DOCUMENT PROCESSING
# ==================================================

@app.route("/api/upload", methods=["POST"])
@require_auth
def api_upload():

    if "files" not in request.files:

        return error_response(
            "No files uploaded."
        )

    uploaded_files = request.files.getlist("files")

    if not uploaded_files:

        return error_response(
            "Please select a document."
        )

    if len(uploaded_files) > MAX_FILES:

        return error_response(
            f"Maximum {MAX_FILES} files per request."
        )

    validated_files = []

    # Validate all files before processing.
    for file in uploaded_files:

        if not file.filename:

            return error_response(
                "Invalid filename."
            )

        if not is_supported(file.filename):

            return error_response(
                "Only PDF, PNG, JPG and JPEG are supported."
            )

        extension = (
            file.filename.rsplit(".", 1)[1].lower()
        )

        if not valid_file_signature(file, extension):

            return error_response(
                "File contents do not match the selected file type."
            )

        validated_files.append((file, extension))

    # Avoid multiple heavy OCR jobs running simultaneously.
    if not ocr_slots.acquire(blocking=False):

        return error_response(
            "Document processor is busy. Please try again shortly.",
            429
        )

    try:

        extracted_text = []
        documents = []
        document_details = []
        started = time.monotonic()

        with TemporaryDirectory(prefix="sparshsetu_") as temp_dir:
            for index, (file, extension) in enumerate(validated_files):
                # Bound total work between files; individual OCR calls
                # still use the timeout configured in ocr_engine.py.
                if time.monotonic() - started > 240:
                    return error_response(
                        "Processing took too long. Try fewer pages or files.",
                        408
                    )

                full_path = os.path.join(temp_dir, f"{index}.{extension}")
                file.save(full_path)

                if extension == "pdf":
                    result = extract_text_from_pdf_with_confidence(full_path)
                else:
                    result = extract_text_from_image_with_confidence(full_path)

                text = result["text"]

                # Mask Aadhaar-like 12-digit sequences before extraction
                # or returning raw text. This is pattern-based, not validation.
                safe_text = re.sub(
                    r"(?<![0-9])[2-9][0-9]{3}[ -]?[0-9]{4}[ -]?([0-9]{4})(?![0-9])",
                    r"XXXX XXXX \1",
                    text
                )

                document = extract_document_fields(text)
                # Defense in depth for unexpected classifier results.
                for field, value in document["fields"].items():
                    if isinstance(value, str):
                        document["fields"][field] = re.sub(
                            r"(?<![0-9])[2-9][0-9]{3}[ -]?[0-9]{4}[ -]?([0-9]{4})(?![0-9])",
                            r"XXXX XXXX \1",
                            value
                        )

                documents.append(document)
                extracted_text.append(safe_text)
                document_details.append({
                    "document_index": index + 1,
                    "document_type": document["document_type"],
                    "match_score": document["match_score"],
                    "confidence": result["confidence"],
                    "ocr_pages": result.get("ocr_pages", 1),
                    "digital_pages": result.get("digital_pages", 0),
                    "readable": bool(text.strip())
                })

        merged_text = "\n".join(extracted_text)

        if not merged_text.strip():
            return error_response(
                "No readable text was detected. Try a clearer document.",
                422
            )

        merged = merge_documents(documents)

        # Do not prefill a combined identity when name or DOB conflicts.
        identity_conflict = any(
            field in merged["conflicts"] for field in ("name", "dob")
        )
        if identity_conflict:
            merged["fields"] = {field: "" for field in merged["fields"]}
            merged["field_sources"] = {}
            merged["completeness"] = 0.0
            merged["missing_fields"] = [
                field for field in merged["fields"]
                if field not in merged["conflicts"]
                and not (field == "id_number" and merged["requires_id_selection"])
            ]

        return jsonify({
            "success": True,
            "data": merged["fields"],
            "raw_text": merged_text,
            "review": {
                **merged,
                "identity_conflict": identity_conflict,
                "requires_review": True,
                "documents": document_details
            }
        })

    except ValueError:

        return error_response(
            "Invalid document, unsupported format or document limit exceeded.",
            400
        )

    except Exception as exc:

        app.logger.error(
            "Document processing failed: type=%s",
            type(exc).__name__
        )

        return error_response(
            "Unable to process the document. Check its quality and try again.",
            500
        )

    finally:

        ocr_slots.release()


# ==================================================
# 7. SECURE IN-MEMORY PDF GENERATION
# ==================================================

@app.route("/api/download-pdf", methods=["POST"])
@require_auth
def download_pdf():

    data = request.form.to_dict()

    allowed_fields = (
        "name",
        "dob",
        "gender",
        "address",
        "id_number"
    )

    form_data = {
        field: str(data.get(field, "")).strip()[:500]
        for field in allowed_fields
    }

    if not any(form_data.values()):

        return error_response(
            "Please provide application information."
        )

    try:

        pdf_buffer = generate_pdf_buffer(
            form_data
        )

        return send_file(
            pdf_buffer,
            mimetype="application/pdf",
            as_attachment=True,
            download_name="SparshSetu_Application.pdf"
        )

    except Exception:

        app.logger.error(
            "PDF generation failed"
        )

        return error_response(
            "Unable to generate PDF.",
            500
        )


# ==================================================
# 8. SERVE REACT FRONTEND
# ==================================================

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_react(path):

    if path.startswith("api/"):

        return error_response(
            "API endpoint not found.",
            404
        )

    if path and os.path.isfile(
        os.path.join(app.static_folder, path)
    ):

        return send_from_directory(
            app.static_folder,
            path
        )

    return send_from_directory(
        app.static_folder,
        "index.html"
    )


# ==================================================
# START APPLICATION
# ==================================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=int(os.getenv("PORT", "5000")),
        debug=False
    )