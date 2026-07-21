import os
from flask import Flask, send_from_directory, request, jsonify, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
from ocr_engine import extract_text_from_pdf, extract_text_from_image, parse_extracted_data
from pdf_generator import create_application_pdf

# Resolve absolute path to frontend/dist
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend", "dist"))

app = Flask(__name__, static_folder=DIST_DIR, static_url_path="")
CORS(app)

BASE_UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
SUPPORTED_FORMATS = {"pdf", "png", "jpg", "jpeg"}
os.makedirs(BASE_UPLOAD_DIR, exist_ok=True)
app.config["UPLOAD_FOLDER"] = BASE_UPLOAD_DIR

def is_supported(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in SUPPORTED_FORMATS

# --- CATCH-ALL ROUTE TO SERVE REACT FRONTEND ---
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_react(path):
    if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, "index.html")

# --- REST API ROUTES ---
@app.route("/api/upload", methods=["POST"])
def api_upload():
    if "files" not in request.files:
        return jsonify({"success": False, "error": "No files uploaded"}), 400

    uploaded_files = request.files.getlist("files")
    merged_text = ""

    for file in uploaded_files:
        if file and is_supported(file.filename):
            safe_name = secure_filename(file.filename)
            full_path = os.path.join(app.config["UPLOAD_FOLDER"], safe_name)
            file.save(full_path)

            if safe_name.lower().endswith(".pdf"):
                merged_text += extract_text_from_pdf(full_path)
            else:
                merged_text += extract_text_from_image(full_path)

    extracted = parse_extracted_data(merged_text)
    return jsonify({"success": True, "data": extracted, "raw_text": merged_text})

@app.route("/api/download-pdf", methods=["POST"])
def download_pdf():
    data = request.form.to_dict()
    output_path = os.path.join(app.config["UPLOAD_FOLDER"], "filled_form.pdf")
    create_application_pdf(output_path, data)
    return send_file(output_path, as_attachment=True)

# --- ORIGINAL ENTRY POINT ---
if __name__ == "__main__":
    app.run(debug=True, port=5000)