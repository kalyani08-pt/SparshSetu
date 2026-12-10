![SparshSetu Banner](assets/banner.png)
# 🤝 SparshSetu — AI-Assisted Community Support Platform

![Version](https://img.shields.io/badge/Version-2.0-blue)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)
![Python](https://img.shields.io/badge/Python-Backend-3776AB?logo=python)
![Flask](https://img.shields.io/badge/Flask-REST_API-black?logo=flask)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker)
![Status](https://img.shields.io/badge/Deployment-Pending-orange)

> Connecting genuine needs with generous hearts through technology.

## 📌 Project Overview

SparshSetu is an AI-assisted, peer-to-peer community support platform designed to connect individuals facing educational and healthcare challenges with people willing to provide direct assistance.

The platform combines community engagement, cloud-based data management, multilingual Optical Character Recognition (OCR), rule-based information extraction, and automated application document generation within a unified web application.

Its primary objective is to simplify access to community support while reducing administrative effort and enabling direct communication between beneficiaries and supporters.

---

## 🎯 Problem Statement

Individuals requiring educational or healthcare assistance often encounter:

- Limited access to appropriate support networks.
- Difficulty connecting directly with potential supporters.
- Time-consuming manual document processing.
- Repetitive application form filling.
- Language barriers in document interpretation.
- Fragmented communication and information management.

SparshSetu addresses these challenges through a centralized digital platform that integrates community collaboration with automated document processing.

---

## ✨ Key Features

### 🌐 Community Support Board

- Create educational and healthcare assistance requests.
- Browse and filter community posts.
- Search by location, author, category, and description.
- Communicate through post-specific comments.
- Store posts and comments in a cloud database.
- Display submission progress and success notifications.
- Prevent repeated submissions during active requests.

### 🔐 Authentication and Access Control

- Clerk-based authentication.
- Google sign-in integration.
- Token-based backend authentication.
- Protected post and comment creation.
- Authenticated document processing.
- Authenticated application PDF generation.

### 🧠 AI-Assisted Document Processing

- Extract text from PDF and image documents.
- Support PDF, PNG, JPG, and JPEG formats.
- Apply image preprocessing to improve OCR input.
- Extract embedded text directly from digital PDFs.
- Perform OCR on scanned document pages.
- Configure English, Hindi, and Marathi OCR support.
- Extract structured information using regular expressions and rule-based parsing.

Extracted fields include:

- Full name
- Date of birth
- Gender
- Address
- Supported document identifiers, such as PAN numbers

Users can review and correct extracted information before generating an application PDF.

### 📄 Automated PDF Generation

- Editable application information form.
- Structured PDF document generation.
- In-memory PDF creation.
- Downloadable application documents.
- Clear distinction between OCR extraction and official identity verification.

### ☁️ Cloud Integration

- Neon PostgreSQL cloud database.
- Persistent community posts and comments.
- Database connection pooling.
- Environment-based configuration.
- Backend database health monitoring.
- Docker-based deployment configuration.

---


## 📸 Application Screenshots

### 🏠 Homepage

![SparshSetu Homepage](assets/homepage.png)

### 🤝 Community Support Board

![Community Board](assets/community-board.png)

### 📝 Create a Support Request

![Create Request](assets/create-request.png)

### 🧠 AI Document Portal

![Document Portal](assets/document-portal.png)

---


## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Python, Flask |
| Database | PostgreSQL, Neon |
| Database Driver | Psycopg |
| Authentication | Clerk |
| OCR Engine | Tesseract OCR |
| Image Processing | OpenCV, NumPy |
| PDF Text Extraction | PyMuPDF |
| Information Extraction | Regular Expressions, Rule-Based Parsing |
| PDF Generation | ReportLab |
| API Communication | Fetch API, Axios |
| Production Server | Gunicorn |
| Containerization | Docker |
| Version Control | Git, GitHub |

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    U[Community Users] --> F[React Frontend]

    F --> C[Clerk Authentication]
    F --> A[Flask REST API]

    C -. Session Token .-> A

    A --> B[Community Board API]
    A --> O[Document Processing API]
    A --> P[PDF Generation API]
    A --> H[Health Monitoring API]

    B --> CP[Database Connection Pool]
    CP --> DB[(Neon PostgreSQL)]

    H --> CP

    O --> V[Document Validation]
    V --> T[PDF Text Extraction]
    V --> I[OpenCV Image Preprocessing]

    I --> OCR[Tesseract OCR]
    T --> NLP[Rule-Based Information Extraction]
    OCR --> NLP

    NLP --> E[Editable Application Form]
    E --> P
    P --> R[ReportLab PDF Generator]
    R --> D[Downloadable PDF]
```

The frontend and backend are packaged using a multi-stage Docker configuration, with Gunicorn configured as the production application server.

---

## 🤖 OCR and Information Extraction Pipeline

```mermaid
flowchart TD
    A[Document Upload] --> B[Authentication]
    B --> C[File Validation]
    C --> D{Document Type}

    D -->|Digital PDF| E[Embedded Text Extraction]
    D -->|Scanned PDF or Image| F[Image Preprocessing]

    F --> G[Grayscale Conversion]
    G --> H[Gaussian Blurring]
    H --> I[Adaptive Thresholding]
    I --> J[Tesseract OCR]

    E --> K[Extracted Text]
    J --> K

    K --> L[Text Cleaning]
    L --> M[Regex and Rule-Based Parsing]
    M --> N[Structured Information]
    N --> O[User Review and Correction]
    O --> P[PDF Generation]
```

### Image Preprocessing Techniques

- Grayscale conversion.
- Gaussian blur for noise reduction.
- Adaptive Gaussian thresholding.
- Image resolution validation.

### Information Extraction Techniques

- Text sanitization.
- Regular expression pattern matching.
- Keyword-based field identification.
- Date format recognition.
- Rule-based name and address extraction.
- Structured document field mapping.

The current implementation uses OCR and rule-based extraction rather than a custom-trained machine learning or large language model.

---

## 🗄️ Database Architecture

SparshSetu uses a relational PostgreSQL database hosted on Neon.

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

- Primary and foreign key relationships.
- Referential integrity.
- Indexed post and comment relationships.
- Cascading deletion of associated records.
- Transaction management.
- Reusable PostgreSQL connections.
- Cloud-based data persistence.

---

## ⚡ Performance Optimization

SparshSetu v2 introduces several architectural improvements over the earlier implementation.

| Optimization | Earlier Implementation | Version 2 |
|---|---|---|
| Database connections | New connection per request | Connection pooling |
| Community board loading | Separate post and comment requests | Combined API response |
| Post creation | Complete board reload | Direct UI update |
| Comment creation | Additional retrieval request | Direct saved-comment response |
| Duplicate clicks | Repeated submissions possible | Submission locks |
| PDF processing | OCR on every page | Embedded text extraction when available |
| PDF generation | Shared output file | In-memory generation |
| Database cleanup | Manual connection handling | Context-managed connections |

### API Request Reduction

| Number of Posts | Earlier Requests | Optimized Requests |
|---|---:|---:|
| 10 | 11 | 1 |
| 50 | 51 | 1 |
| 100 | 101 | 1 |

The combined API eliminates the frontend's N+1 request pattern when loading community posts and comments.

For a board containing 100 posts, this represents approximately **99% fewer API requests**.

### Measured API Performance

Five consecutive requests were tested against the local Flask backend connected to the Neon cloud database.

| Request | Response Time |
|---|---:|
| Request 1 | 3405 ms |
| Request 2 | 1242 ms |
| Request 3 | 1229 ms |
| Request 4 | 1275 ms |
| Request 5 | 1177 ms |

**Results:**

- First request: 3.405 seconds
- Average subsequent response: 1.231 seconds
- Fastest response: 1.177 seconds
- Successful requests: 5/5

These are preliminary development-environment measurements, not production load-testing results. No equivalent pre-optimization latency benchmark was collected.

---

## 🔒 Security and Privacy

Implemented security measures include:

- Clerk session-token authentication.
- Server-side authenticated user identification.
- Protected database write operations.
- Parameterized SQL queries.
- Environment-based credential management.
- Git and Docker exclusions for sensitive files.
- File extension and signature validation.
- Upload request size limits.
- Maximum document and PDF page limits.
- OCR execution timeouts.
- Request-specific temporary directories.
- Automatic temporary-file cleanup during normal processing.
- In-memory PDF generation.
- Generic API error responses.
- No-store caching headers for API responses.
- Disabled Flask debug mode.
- Non-root Docker runtime configuration.

### Document Processing Limits

| Parameter | Limit |
|---|---|
| Maximum documents per request | 3 |
| Maximum HTTP request size | 10 MiB |
| Maximum pages per PDF | 5 |
| Maximum image resolution | 12 megapixels |
| OCR timeout | 30 seconds per OCR invocation |
| Concurrent OCR processing | 1 per server process |

### Privacy Notice

SparshSetu processes uploaded documents for information extraction and application generation.

OCR-generated information must be reviewed and corrected by users. The platform does not independently verify identity or document authenticity.

Community posts currently support publicly displayed contact information with a disclosure notice.

Further production privacy controls, abuse prevention, and security testing are planned.

---

## 🔌 REST API Endpoints

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Database health monitoring |
| POST | `/api/users/sync` | Required | Synchronize authenticated user |
| GET | `/api/posts` | Public | Retrieve posts and comments |
| POST | `/api/posts` | Required | Create community request |
| GET | `/api/posts/<post_id>/comments` | Public | Retrieve comments |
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

---

## 📂 Project Structure

```text
SparshSetu/
│
├── backend/
│   ├── app.py
│   ├── auth.py
│   ├── database.py
│   ├── init_db.py
│   ├── ocr_engine.py
│   ├── pdf_generator.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── HeroSection.jsx
│   │   │   ├── HelpBoard.jsx
│   │   │   └── DocumentScanner.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── Dockerfile
├── .dockerignore
├── .gitignore
├── LICENSE
└── README.md
```

---

## 🚀 Local Development Setup

### Prerequisites

- Python 3.11
- Node.js and npm
- Git
- Neon PostgreSQL database
- Clerk application
- Tesseract OCR for scanned-document processing

### 1. Clone the Repository

```bash
git clone https://github.com/kalyani08-pt/SparshSetu.git
cd SparshSetu
git checkout upgrade/v2-sparshsetu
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
CLERK_AUTHORIZED_PARTIES=http://localhost:3000
```

Create `frontend/.env`:

```env
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
```

Never commit actual credentials to version control.

The PostgreSQL database must contain the required users, posts, and comments tables before starting the application.

The legacy MySQL initialization script should not be used to initialize the PostgreSQL database.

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

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend address:

```text
http://localhost:3000
```

---

## 🐳 Docker Deployment

The project includes a multi-stage Dockerfile that:

1. Installs frontend dependencies.
2. Builds the React application.
3. Configures the Python environment.
4. Installs Tesseract OCR and language packages.
5. Installs backend dependencies.
6. Copies compiled frontend assets.
7. Configures Gunicorn as the production server.
8. Runs the application as a non-root user.

The Clerk publishable key must be provided during the frontend build.

Database credentials and the Clerk secret key must be provided securely as runtime environment variables.

Cloud deployment and production authentication testing are currently pending.

---

## 🧪 Testing and Verification

| Test | Status |
|---|---|
| Python syntax verification | Passed |
| Python dependency compatibility | Passed |
| Neon database connectivity | Passed |
| PostgreSQL connection pooling | Passed |
| Database health endpoint | Passed |
| Google authentication | Locally tested |
| Post creation | Locally tested |
| Comment creation | Locally tested |
| Cloud database persistence | Passed |
| Combined posts and comments API | Passed |
| Duplicate-click submission controls | Implemented |
| Unauthorized document upload rejection | Passed |
| Unauthorized PDF download rejection | Passed |
| API response-time measurement | Completed |
| Multilingual OCR accuracy testing | Pending |
| Authenticated PDF end-to-end testing | Pending |
| Docker cloud build verification | Pending |
| Production deployment | Pending |

---

## 📈 Version 2 Development Highlights

- Migrated from local MySQL to cloud-hosted PostgreSQL.
- Integrated a reusable database connection pool.
- Optimized post and comment retrieval.
- Added direct frontend state updates after successful submissions.
- Strengthened backend authentication.
- Implemented document validation and temporary-file isolation.
- Improved OCR processing architecture.
- Added in-memory application PDF generation.
- Introduced backend health monitoring.
- Configured a containerized production environment.

---

## 🔮 Future Scope

- Machine learning-based document classification.
- Improved multilingual named entity recognition.
- Confidence scoring for extracted fields.
- Advanced document authenticity checks.
- Private communication between beneficiaries and supporters.
- Community moderation and abuse reporting.
- Server-side duplicate submission prevention.
- Role-based administration.
- Location-based assistance recommendations.
- Real-time notifications.
- Advanced pagination and database optimization.
- Accessibility improvements.
- Automated testing and CI/CD pipelines.
- Production monitoring and analytics.

---

## 🌍 Social Impact

SparshSetu aims to demonstrate how artificial intelligence, cloud computing, and full-stack development can be applied to socially meaningful engineering challenges.

By integrating community support with automated document processing, the project explores opportunities to reduce administrative barriers and improve access to assistance.

---

## 👩‍💻 Developer

**Kalyani Patil**

Artificial Intelligence and Data Science Engineering Student

Areas of interest:

- Artificial Intelligence
- Machine Learning
- Natural Language Processing
- Full-Stack Development
- Cloud Computing
- Applied Research

GitHub: [kalyani08-pt](https://github.com/kalyani08-pt)

---

## 🌐 Live Demo

Cloud deployment is currently in progress.

The public application URL will be added after successful deployment and production verification.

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
