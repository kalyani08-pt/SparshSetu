
![SparshSetu Banner](assets/banner.png)

# 🤝 SparshSetu — AI-Assisted Community Support Platform

![Version](https://img.shields.io/badge/Version-2.0-blue)
![Deployment](https://img.shields.io/badge/Deployment-Live-success)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)
![Python](https://img.shields.io/badge/Python-Backend-3776AB?logo=python)
![Flask](https://img.shields.io/badge/Flask-REST_API-black?logo=flask)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker)

> Connecting genuine needs with generous hearts through technology.

## 🌐 Live Demo

**[Launch SparshSetu](https://sparshsetu.onrender.com)**

The application is publicly deployed on Render using a
Docker-based architecture and a Neon PostgreSQL database.

The free hosting instance may enter sleep mode during
inactivity, resulting in a longer initial loading time.

This application is a portfolio demonstration.
Use fictional or redacted information when testing.

---

## 📌 Project Overview

SparshSetu is an AI-assisted, peer-to-peer community
support platform designed to connect individuals facing
educational and healthcare challenges with people
willing to provide direct assistance.

Its primary functionality is a community support board
where users can publish assistance requests, discover
community needs and communicate through post-specific
comments.

The platform also includes an intelligent document
processing portal as a supplementary feature, reducing
manual application form filling through OCR, rule-based
information extraction and automated PDF generation.

SparshSetu combines full-stack development, cloud
computing, computer vision and rule-based natural
language processing within a unified application.

---

## 🎯 Problem Statement

Individuals seeking educational or healthcare support
often encounter:

- Limited access to suitable community support networks.
- Difficulty connecting directly with potential supporters.
- Fragmented communication between community members.
- Repetitive application form filling.
- Time-consuming manual document processing.

SparshSetu addresses these challenges through an
integrated platform that prioritizes direct community
interaction and supplementary document automation.

---

## ✨ Key Features

### Community Support Board

- Create educational and healthcare assistance requests.
- Browse and filter community posts.
- Search community requests.
- Communicate through post-specific comments.
- Support interactions between different user accounts.
- Persist users, posts and comments in PostgreSQL.
- Update the interface directly after successful submissions.
- Prevent repeated clicks during active submission requests.
- Support desktop and mobile layouts.

### Authentication and Access Control

- Clerk-based user authentication.
- Google sign-in integration.
- Server-side JWT verification.
- Authorized application origin validation.
- Authenticated user identification.
- Protected post and comment creation.
- Protected document upload and PDF generation.

### Intelligent Document Processing

- English-language OCR using Tesseract.
- Support for PDF, PNG, JPG and JPEG files.
- Adaptive image preprocessing.
- Image quality assessment.
- Direct text extraction from digital PDFs.
- OCR processing for scanned documents.
- Weighted rule-based document classification.
- Document-specific information extraction.
- OCR word-confidence aggregation.
- Multiple-document information merging.
- Duplicate-value removal.
- Field conflict detection.
- Document identifier selection.
- Field source tracking.
- Missing field indicators.
- Manual review and correction.

### Supported Document Categories

The rule-based classifier contains profiles for:

| Category | Intended extraction |
|---|---|
| Aadhaar card | Personal details and masked identifier |
| PAN card | Personal details and PAN number |
| Student ID | Student name and identifiers |
| Bonafide certificate | Student details and PRN |
| Income certificate | Applicant details and certificate number |
| Birth certificate | Birth details and registration number |
| Medical certificate | Patient details |
| Marksheet | Student details and academic identifiers |
| Application form | Explicitly labeled application fields |
| Unknown document | Conservative generic extraction |

These categories have passed initial synthetic text
classification and extraction tests. Real-world
recognition accuracy has not been established for
every document category.

### Automated PDF Generation

- Editable application information form.
- Full name, date of birth, gender, address and identifier.
- Explicit review confirmation before downloading.
- In-memory PDF creation using ReportLab.
- Downloadable application information form.
- Clear distinction between OCR extraction and official
  identity verification.

### Cloud Integration

- Neon PostgreSQL cloud database.
- Database connection pooling.
- Environment-based configuration.
- Backend database health endpoint.
- Multi-stage Docker configuration.
- Gunicorn application server.
- Public Render deployment from the main branch.

---

## 📸 Application Screenshots

### Homepage

![SparshSetu Homepage](assets/homepage.png)

### Community Support Board

![Community Board](assets/community-board.png)

### Create a Support Request

![Create Request](assets/create-request.png)

### AI Document Portal

![Document Portal](assets/document-portal.png)

Screenshots illustrate the application interface and
may reflect earlier stages of the v2 development process.

---

## 🛠 Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Python, Flask |
| Database | PostgreSQL, Neon |
| Database Driver | Psycopg |
| Authentication | Clerk, JWT |
| OCR Engine | Tesseract, PyTesseract |
| Computer Vision | OpenCV, NumPy |
| PDF Text Extraction | PyMuPDF |
| Document Classification | Weighted Keyword Matching |
| Information Extraction | Regular Expressions, Rule-Based NLP |
| PDF Generation | ReportLab |
| API Communication | Fetch API, Axios |
| Application Server | Gunicorn |
| Containerization | Docker |
| Cloud Hosting | Render |
| Version Control | Git, GitHub |

---

## 🏗 System Architecture

```mermaid
flowchart TD
    U[Community Users] --> F[React Frontend]

    F --> C[Clerk Authentication]
    F --> A[Flask REST API]

    C -. Session JWT .-> A

    A --> B[Community Board API]
    A --> O[Document Processing API]
    A --> P[PDF Generation API]
    A --> H[Health Monitoring API]

    B --> CP[Database Connection Pool]
    H --> CP
    CP --> DB[(Neon PostgreSQL)]

    O --> V[Document Validation]
    V --> T[Digital PDF Text Extraction]
    V --> I[Adaptive Image Preprocessing]

    I --> OCR[English Tesseract OCR]

    T --> DC[Document Classification]
    OCR --> DC

    DC --> NLP[Document Specific Extraction]
    NLP --> M[Document Merger and Conflict Detection]

    M --> E[Editable Application Form]
    E --> P
    P --> R[ReportLab PDF Generator]
    R --> D[Downloadable PDF]
```

The frontend and backend are packaged together
using a multi-stage Docker configuration.

Gunicorn serves the Flask API and the compiled
React frontend on Render.

---

## 🤖 Intelligent Document Processing Pipeline

```mermaid
flowchart TD
    A[Document Upload] --> B[Authentication]
    B --> C[File Validation]
    C --> D{Input Format}

    D -->|Digital PDF| E[Embedded Text Extraction]
    D -->|Scanned PDF or Image| F[Image Quality Assessment]

    F --> G[Adaptive Image Preprocessing]
    G --> H[English Tesseract OCR]
    H --> I[Word Confidence Scoring]

    E --> J[Text Normalization]
    I --> J

    J --> K[Weighted Document Classification]
    K --> L[Document Specific Extraction]
    L --> M[Multiple Document Integration]

    M --> N[Conflict Detection]
    N --> O[Editable Application Fields]
    O --> P[User Review]
    P --> Q[PDF Generation]
```

### Image Preprocessing

The preprocessing module evaluates image brightness,
contrast, sharpness and resolution.

Depending on image conditions, it applies:

- Adaptive image resizing.
- Grayscale conversion.
- Gamma-based brightness correction.
- CLAHE contrast enhancement.
- Median filtering.
- Image sharpening.
- Adaptive thresholding.

Image quality thresholds are heuristic and do not
guarantee improved recognition for every image.

### Document Classification

The document classifier uses weighted keyword matching.

Recognized document-specific terms contribute to a
classification score. Weak or ambiguous matches are
classified as unknown documents.

The match score is a heuristic score, not a calibrated
classification probability.

### Information Extraction

The extraction engine uses:

- Unicode and whitespace normalization.
- Document-specific field labels.
- Regular expression pattern matching.
- Context-aware name extraction.
- Date of birth validation.
- Address extraction.
- Document identifier recognition.
- Conservative handling of missing information.

Aadhaar identifiers are masked through pattern-based
processing. This does not guarantee removal of all
sensitive information from uploaded document content.

### Multiple-Document Integration

The document merger combines complementary information
from uploaded documents while retaining field sources.

Duplicate values are consolidated. Conflicting values
are flagged instead of being silently selected.

Documents containing conflicting names or dates of
birth are prevented from automatically populating
a combined identity in the application interface.

Conflict detection is a rule-based safeguard, not
proof that documents belong to the same person.

### OCR Confidence Scoring

Tesseract word-confidence scores are aggregated to
produce a document-level recognition indicator.

| Confidence score | Interpretation |
|---|---|
| 85–100 | High |
| 60–84.99 | Moderate |
| Below 60 | Low |
| Unavailable | Not assessed |

Digital PDFs containing directly extractable text do
not automatically receive a 100% OCR confidence score.

OCR confidence is not equivalent to field extraction
accuracy or verified document authenticity.

The current implementation uses OCR and rule-based
NLP rather than a custom-trained machine learning
model or large language model.

---

## 🗄 Database Architecture

SparshSetu uses PostgreSQL hosted on Neon.

```mermaid
erDiagram
    USERS ||--o{ POSTS : creates
    USERS ||--o{ COMMENTS : writes
    POSTS ||--o{ COMMENTS : contains

    USERS {
        varchar clerk_id PK
        varchar full_name
        varchar email
        text profile_image_url
        timestamp created_at
    }

    POSTS {
        int id PK
        varchar user_id FK
        varchar title
        varchar category
        text description
        decimal target_amount
        decimal raised_amount
        timestamp created_at
    }

    COMMENTS {
        int id PK
        int post_id FK
        varchar user_id FK
        text content
        timestamp created_at
    }
```

### Database Features

- Relational user, post and comment relationships.
- Primary and foreign keys.
- Referential integrity.
- Transaction management.
- Parameterized SQL queries.
- Reusable PostgreSQL connections.
- Context-managed connection handling.
- Cloud-based persistence.

---

## ⚡ Performance Optimization

| Optimization | Earlier Implementation | Version 2 |
|---|---|---|
| Database | Local MySQL | Neon PostgreSQL |
| Connections | New connection per request | Connection pooling |
| Community loading | Separate post and comment requests | Combined API response |
| Post submission | Complete board reload | Direct UI update |
| Comment submission | Additional retrieval request | Direct response |
| Duplicate clicks | Repeated requests possible | UI submission locks |
| Digital PDFs | Unnecessary OCR | Direct text extraction |
| Image processing | Fixed preprocessing | Adaptive preprocessing |
| OCR languages | Multiple simultaneous languages | English only |
| CPU usage | Default OCR threading | Single OpenMP thread |
| PDF generation | Shared output file | In-memory generation |

### API Request Reduction

| Number of Posts | Earlier Requests | Optimized Requests |
|---|---:|---:|
| 10 | 11 | 1 |
| 50 | 51 | 1 |
| 100 | 101 | 1 |

Combining post and comment retrieval eliminates
the previous frontend N+1 request pattern.

For a board containing 100 posts, the architectural
request-count reduction is approximately 99%.

This is a reduction in API requests, not a measured
99% improvement in response time.

### Measured API Performance

Five consecutive requests were tested against the
local Flask backend connected to Neon PostgreSQL.

| Request | Response Time |
|---|---:|
| Request 1 | 3405 ms |
| Request 2 | 1242 ms |
| Request 3 | 1229 ms |
| Request 4 | 1275 ms |
| Request 5 | 1177 ms |

Results:

- First response: 3.405 seconds.
- Average subsequent response: 1.231 seconds.
- Fastest response: 1.177 seconds.
- Successful requests: 5/5.

These are preliminary development-environment
measurements, not production load-testing results.

No equivalent pre-optimization latency benchmark
was collected.

---

## 🔒 Security and Privacy

Implemented safeguards include:

- Clerk session-token authentication.
- Local JWT verification using a configured public key.
- Authorized application origin validation.
- Authenticated server-side user identification.
- Protected database write operations.
- Parameterized SQL queries.
- Environment-based credential management.
- Git and Docker exclusions for sensitive files.
- File extension and signature validation.
- Upload request size limits.
- Maximum document and PDF page limits.
- OCR execution timeouts.
- Concurrent OCR processing restrictions.
- Request-specific temporary directories.
- Temporary file cleanup during normal processing.
- In-memory PDF generation.
- Generic document processing error responses.
- API no-store caching headers.
- Disabled Flask debug mode.
- Non-root Docker runtime configuration.
- Manual review of extracted information.

### Document Processing Limits

| Parameter | Limit |
|---|---|
| Maximum documents per request | 3 |
| Maximum HTTP request size | 10 MiB |
| Frontend combined file limit | 9.5 MiB |
| Maximum pages per PDF | 5 |
| Maximum input image resolution | 12 megapixels |
| Maximum preprocessed image dimension | 2200 pixels |
| OCR timeout | 120 seconds per invocation |
| Concurrent OCR jobs | 1 per server process |
| OCR language | English |

### Privacy Notice

SparshSetu is a portfolio demonstration.

Users should upload only fictional or redacted
documents and avoid unnecessary personal information.

### Owner-approved membership

Visitors can explore fictional posts and a static document example. Only approved members can read real contact details, post, comment or process files. Use Clerk Invite-only mode for this specific application. Before deployment, set the backend variable `SS_APPROVED_CLERK_IDS` to the comma-separated user IDs of verified owners. An empty list blocks all private operations. Keep IDs out of Git and Vite variables.

To approve someone, invite their email through Clerk, verify the accepted account and append its ID on Render. Save and deploy. To revoke access, remove the ID, deploy and revoke their Clerk sessions. Run `python tests/access.py` to check the Flask guard with simulated identities.

The platform does not independently verify phone
numbers, personal identities or document authenticity.

OCR results must be reviewed before application
generation. Pattern-based masking is not a complete
data-loss prevention system.

The application has not undergone a comprehensive
security audit.

---

## 🔌 REST API Endpoints

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Database health check |
| POST | `/api/users/sync` | Required | Synchronize authenticated user |
| GET | `/api/posts` | Required | Retrieve posts and comments |
| POST | `/api/posts` | Required | Create community request |
| GET | `/api/posts/<post_id>/comments` | Required | Retrieve comments |
| POST | `/api/comments` | Required | Submit comment |
| POST | `/api/upload` | Required | Process documents |
| POST | `/api/download-pdf` | Required | Generate application PDF |

### Example Health Response

```json
{
  "success": true,
  "status": "healthy",
  "database": "connected"
}
```

### Document Processing Response

The document processing API returns:

- `data`: Structured application fields.
- `raw_text`: Extracted document text.
- `review`: Classification, confidence, field sources,
  conflicts, identifiers and completeness metadata.

---

## 📂 Project Structure

```text
SparshSetu/
|
|-- backend/
|   |-- app.py
|   |-- auth.py
|   |-- database.py
|   |-- init_db.py
|   |-- ocr_engine.py
|   |-- document_classifier.py
|   |-- document_extractor.py
|   |-- document_merger.py
|   |-- image_preprocessor.py
|   |-- pdf_generator.py
|   |-- requirements.txt
|   `-- .env.example
|
|-- frontend/
|   |-- src/
|   |   |-- components/
|   |   |   |-- Navbar.jsx
|   |   |   |-- HeroSection.jsx
|   |   |   |-- HelpBoard.jsx
|   |   |   `-- DocumentScanner.jsx
|   |   |-- App.jsx
|   |   |-- main.jsx
|   |   `-- index.css
|   |-- package.json
|   `-- vite.config.js
|
|-- assets/
|   |-- banner.png
|   |-- homepage.png
|   |-- community-board.png
|   |-- create-request.png
|   `-- document-portal.png
|
|-- Dockerfile
|-- .dockerignore
|-- .gitignore
|-- LICENSE
`-- README.md
```

---

## 🚀 Local Development Setup

### Prerequisites

- Python 3.11.
- Node.js and npm.
- Git.
- PostgreSQL database.
- Clerk application.
- Tesseract OCR with English language data.

Tesseract must be installed and available to the
backend for scanned-document processing.

### 1. Clone the Repository

```bash
git clone https://github.com/kalyani08-pt/SparshSetu.git
cd SparshSetu
git checkout main
```

### 2. Create a Python Virtual Environment

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Linux or macOS:

```bash
source .venv/bin/activate
```

### 3. Install Backend Dependencies

```bash
pip install -r backend/requirements.txt
```

### 4. Configure Environment Variables

Create `backend/.env`:

```env
DATABASE_URL=your_postgresql_connection_string
CLERK_SECRET_KEY=your_clerk_secret_key
CLERK_JWT_KEY="your_clerk_jwt_verification_public_key"
CLERK_AUTHORIZED_PARTIES=http://localhost:3000
SS_APPROVED_CLERK_IDS=
```

Use the actual PEM-formatted JWT verification public
key supplied by the configured Clerk instance.

The authorized application origin must match the
frontend origin used during development.

Create `frontend/.env`:

```env
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
```

Never commit actual credentials.

The PostgreSQL database must contain the required
users, posts and comments tables before starting
the application.

Do not use the legacy MySQL initialization script
to initialize PostgreSQL.

### 5. Start the Backend

```bash
cd backend
python app.py
```

Backend address:

```text
http://127.0.0.1:5000
```

### 6. Start the Frontend

Open a separate terminal from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Frontend address:

```text
http://localhost:3000
```

Use the actual URL printed by Vite and configure
Clerk's authorized origins accordingly.

---

## 🐳 Docker and Cloud Deployment

The multi-stage Docker configuration:

1. Installs frontend dependencies.
2. Builds the React frontend.
3. Configures the Python runtime.
4. Installs English Tesseract OCR dependencies.
5. Installs Python backend dependencies.
6. Copies compiled frontend assets.
7. Configures Gunicorn.
8. Runs the application as a non-root user.

The Clerk publishable key must be supplied during
the frontend build.

Database credentials, authentication configuration
and authorized application origins must be provided
securely through runtime environment variables.

### Deployment Architecture

```mermaid
flowchart LR
    U[Web and Mobile Users] --> R[Render Web Service]

    R --> F[React Frontend]
    R --> A[Flask and Gunicorn]

    F --> C[Clerk Authentication]
    A --> N[(Neon PostgreSQL)]
    A --> O[OCR and Document Processing]

    G[GitHub Main Branch] --> R
```

### Deployment Configuration

| Component | Configuration |
|---|---|
| Hosting Provider | Render |
| Service Type | Docker Web Service |
| Deployment Branch | main |
| Cloud Database | Neon PostgreSQL |
| Authentication | Clerk |
| Health Endpoint | `/api/health` |
| Hosting Plan | Free |

**Live application:**
https://sparshsetu.onrender.com

---

## 🧪 Testing and Verification

### Core Application Testing

| Test | Status |
|---|---|
| Python syntax verification | Passed |
| Frontend production build | Passed |
| Python dependency compatibility | Passed |
| Neon database connectivity | Passed |
| Database health endpoint | Passed |
| Google sign-in | Functionally tested |
| Community post creation | Live tested |
| Comment creation | Live tested |
| Cross-user commenting | Live tested |
| Cloud database persistence | User verified |
| Combined posts and comments API | Tested |
| Unauthorized document upload rejection | Locally tested |
| Unauthorized PDF download rejection | Locally tested |
| Environment file Git exclusions | Checked |
| Docker cloud deployment | Passed |
| Desktop and mobile UI | Functionally reviewed |

### Document Processing Component Tests

| Test Suite | Result |
|---|---:|
| Rule-based document classification | 11/11 |
| Document-specific extraction | 10/10 |
| Adaptive preprocessing | 6/6 |
| OCR confidence calculation | 5/5 |
| Conflict detection and duplicate removal | 5/5 |

The component tests use predefined synthetic inputs.
Their pass rates are not real-world OCR accuracy
measurements.

### Live Document Processing Test

A sample student certificate was processed using
the deployed application.

| Measurement | Observed Result |
|---|---|
| Document classification | Bonafide Certificate |
| OCR confidence | 74.7% |
| Form completeness | 80% |
| Full name extraction | Correct |
| Date of birth extraction | Correct |
| Student PRN extraction | Correct |
| Address extraction | Minor punctuation noise |
| Missing gender handling | Correctly left blank |
| Application PDF generation | Successful |

These observations are based on one sample document.

Broader real-world document accuracy, scanned PDF
coverage and live multiple-document conflict scenarios
require further testing.

---

## 📈 Version 2 Development Highlights

- Migrated from local MySQL to cloud PostgreSQL.
- Introduced database connection pooling.
- Optimized community post and comment retrieval.
- Implemented direct frontend state updates.
- Verified community interaction across different users.
- Strengthened backend authentication.
- Added document validation and temporary-file isolation.
- Introduced adaptive image preprocessing.
- Implemented weighted document classification.
- Added document-specific information extraction.
- Introduced OCR confidence indicators.
- Implemented document merging and conflict detection.
- Added in-memory PDF generation.
- Introduced database health monitoring.
- Containerized the complete application.
- Deployed the application publicly on Render.
- Consolidated project branding as SparshSetu.
- Integrated the v2 upgrade into the main branch.

---

## ⚠️ Current Limitations

- Free hosting may introduce cold-start delays.
- OCR is currently configured for English.
- Handwritten, blurry and complex documents may produce
  incomplete or inaccurate extraction results.
- Rule-based classifiers cannot recognize every
  possible document layout.
- OCR confidence is not an accuracy guarantee.
- Multiple-document matching is heuristic.
- Community contact information may be publicly visible.
- The project does not provide official identity verification.
- Clerk development configuration is used for the demo.
- Comprehensive security and production load testing
  have not been completed.

---

## 🔮 Future Scope

The primary future development focus is improving
the community support experience.

- Private communication between community members.
- Community moderation and abuse reporting.
- Server-side rate limiting and duplicate prevention.
- Role-based administration.
- Location-based assistance recommendations.
- Real-time notifications.
- Pagination and scalability improvements.
- Accessibility improvements.
- Automated testing and CI/CD pipelines.
- Production monitoring.
- Advanced multilingual document processing.
- Machine learning-based document classification.
- Field-level confidence estimation.

---

## 🌍 Social Impact

SparshSetu demonstrates how full-stack development,
artificial intelligence and cloud computing can
be applied to socially meaningful engineering
challenges.

Its central objective is to help people communicate
their needs and connect directly with individuals
willing to provide assistance.

Document processing serves as an additional tool
for reducing administrative effort.

---

## 👩‍💻 Developer

**Kalyani Patil**

Artificial Intelligence and Data Science
Engineering Student

Areas of interest:

- Artificial Intelligence
- Machine Learning
- Natural Language Processing
- Full-Stack Development
- Cloud Computing
- Applied Research

GitHub: [kalyani08-pt](https://github.com/kalyani08-pt)

---

## 📜 License

Refer to the LICENSE file included in this repository.

---

<p align="center">
  <b>Built with technology. Driven by purpose.</b>
</p>

<p align="center">
  SparshSetu — Connecting Genuine Needs with Generous Hearts.
</p>
