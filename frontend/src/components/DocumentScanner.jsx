
import React, { useState, useRef } from 'react';
import axios from 'axios';

import {
  useAuth,
  SignInButton
} from '@clerk/react';


// ==========================================
// CONFIGURATION
// ==========================================

const MAX_FILES = 3;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_SIZE = 9.5 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  'pdf', 'png', 'jpg', 'jpeg'
];

const FIELD_LABELS = {
  name: 'Full Name',
  dob: 'Date of Birth',
  gender: 'Gender',
  address: 'Address',
  id_number: 'ID / Document Number'
};

const FIELD_LIMITS = {
  name: 100,
  dob: 50,
  gender: 50,
  address: 500,
  id_number: 100
};

const DOCUMENT_LABELS = {
  aadhaar_card: 'Aadhaar Card',
  pan_card: 'PAN Card',
  student_id: 'Student ID Card',
  bonafide_certificate: 'Bonafide Certificate',
  income_certificate: 'Income Certificate',
  birth_certificate: 'Birth Certificate',
  medical_certificate: 'Medical Certificate',
  marksheet: 'Marksheet',
  application_form: 'Application Form',
  unknown: 'Unknown Document'
};

const INPUT_STYLE =
  'w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2.5 text-slate-800 text-sm focus:bg-white focus:border-blue-500 focus:outline-none mt-1';

const LABEL_STYLE =
  'text-xs font-semibold text-slate-500 uppercase';

const PANEL_STYLE =
  'bg-white border border-slate-200 rounded-2xl p-6 shadow-sm';

const BUTTON_STYLE =
  'w-full font-semibold py-3 rounded-lg transition text-sm disabled:opacity-50 disabled:cursor-not-allowed';


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getDocumentLabel(type) {

  return DOCUMENT_LABELS[type] ||
    'Unknown Document';
}


function getConfidenceStyle(score) {

  if (
    typeof score !== 'number' ||
    !Number.isFinite(score) ||
    score < 0 ||
    score > 100
  ) {

    return {
      label: 'Not assessed',
      text: 'text-slate-500',
      bar: 'bg-slate-400'
    };
  }

  if (score >= 85) {

    return {
      label: 'High',
      text: 'text-emerald-600',
      bar: 'bg-emerald-500'
    };
  }

  if (score >= 60) {

    return {
      label: 'Moderate',
      text: 'text-amber-600',
      bar: 'bg-amber-500'
    };
  }

  return {
    label: 'Low',
    text: 'text-rose-600',
    bar: 'bg-rose-500'
  };
}


function validDate(value) {

  if (!value.trim()) return true;

  const match = value.trim().match(
    /^(\d{2})\/(\d{2})\/(\d{4})$/
  );

  if (!match) return false;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  const date = new Date(
    year,
    month - 1,
    day
  );

  return (
    year >= 1900 &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date <= new Date()
  );
}


// ==========================================
// MAIN DOCUMENT SCANNER COMPONENT
// ==========================================

export default function DocumentScanner() {

  const {
    isLoaded,
    isSignedIn,
    getToken
  } = useAuth();

  const [files, setFiles] = useState([]);

  const [loading, setLoading] =
    useState(false);

  const [downloading, setDownloading] =
    useState(false);

  const [extractedData, setExtractedData] =
    useState(null);

  const [review, setReview] =
    useState(null);

  const [rawText, setRawText] =
    useState('');

  const [showRawText, setShowRawText] =
    useState(false);

  const [error, setError] =
    useState('');

  const [notice, setNotice] =
    useState('');

  const [consent, setConsent] =
    useState(false);

  const [reviewConfirmed, setReviewConfirmed] =
    useState(false);

  const fileInputRef = useRef(null);
  const processingLock = useRef(false);
  const downloadLock = useRef(false);

  const busy = loading || downloading;


  // ==========================================
  // CLEAR PREVIOUS RESULTS
  // ==========================================

  const resetResults = () => {

    setExtractedData(null);
    setReview(null);
    setRawText('');
    setShowRawText(false);
    setReviewConfirmed(false);
  };


  // ==========================================
  // FILE VALIDATION
  // ==========================================

  const handleFileChange = (e) => {

    if (
      processingLock.current ||
      downloadLock.current
    ) return;

    const selectedFiles = Array.from(
      e.target.files || []
    );

    setError('');
    setNotice('');
    setFiles([]);
    setConsent(false);

    resetResults();

    if (!selectedFiles.length) return;

    if (selectedFiles.length > MAX_FILES) {

      setError(
        `Select a maximum of ${MAX_FILES} documents.`
      );

      e.target.value = '';
      return;
    }

    let totalSize = 0;

    for (const file of selectedFiles) {

      const extension = file.name
        .split('.')
        .pop()
        .toLowerCase();

      if (!ALLOWED_EXTENSIONS.includes(extension)) {

        setError(
          'Only PDF, PNG, JPG and JPEG files are supported.'
        );

        e.target.value = '';
        return;
      }

      if (
        file.size === 0 ||
        file.size > MAX_FILE_SIZE
      ) {

        setError(
          'A selected file is empty or exceeds the size limit.'
        );

        e.target.value = '';
        return;
      }

      totalSize += file.size;
    }

    if (totalSize > MAX_TOTAL_SIZE) {

      setError(
        'Combined file size must not exceed 9.5 MB.'
      );

      e.target.value = '';
      return;
    }

    setFiles(selectedFiles);
  };


  // ==========================================
  // AUTHENTICATED DOCUMENT UPLOAD
  // ==========================================

  const handleUpload = async (e) => {

    e.preventDefault();

    if (
      processingLock.current ||
      downloadLock.current
    ) return;

    if (!isSignedIn) {

      setError(
        'Please sign in to process documents.'
      );

      return;
    }

    if (!files.length || !consent) return;

    processingLock.current = true;

    setLoading(true);
    setError('');
    setNotice('');

    resetResults();

    try {

      const token = await getToken();

      if (!token) {

        setError(
          'Your session has expired. Please sign in again.'
        );

        return;
      }

      const formData = new FormData();

      files.forEach(file => {

        formData.append('files', file);
      });

      const res = await axios.post(
        '/api/upload',
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`
          },

          timeout: 600000
        }
      );

      if (res.data.success) {

        const data = res.data.data || {};

        const normalizedFields =
          Object.fromEntries(
            Object.keys(FIELD_LABELS).map(field => [
              field,
              String(data[field] ?? '')
                .slice(0, FIELD_LIMITS[field])
            ])
          );

        setExtractedData(normalizedFields);

        setReview(res.data.review || null);

        setRawText(res.data.raw_text || '');

        setNotice(
          'Documents processed. Review the extracted information before generating your PDF.'
        );

        setFiles([]);
        setConsent(false);

        if (fileInputRef.current) {

          fileInputRef.current.value = '';
        }

      } else {

        setError(
          res.data.error ||
          'Unable to process documents.'
        );
      }

    } catch (err) {

      setError(
        err.response?.data?.error ||
        'Document processing failed or timed out. Please try again.'
      );

    } finally {

      processingLock.current = false;
      setLoading(false);
    }
  };


  // ==========================================
  // EDIT APPLICATION INFORMATION
  // ==========================================

  const handleInputChange = (field, value) => {

    setExtractedData(prev => ({
      ...prev,

      [field]: value.slice(
        0,
        FIELD_LIMITS[field]
      )
    }));

    setReviewConfirmed(false);
    setError('');
  };


  // ==========================================
  // PDF GENERATION
  // ==========================================

  const handleDownload = async (e) => {

    e.preventDefault();

    if (
      downloadLock.current ||
      processingLock.current
    ) return;

    if (!isSignedIn || !extractedData) {

      setError(
        'Please sign in and process a document first.'
      );

      return;
    }

    if (review?.identity_conflict) {

      setError(
        'Conflicting identities detected. Clear the results and upload documents belonging to one person.'
      );

      return;
    }

    if (!reviewConfirmed) {

      setError(
        'Please review and confirm the application information.'
      );

      return;
    }

    if (!extractedData.name?.trim()) {

      setError('Full name is required.');
      return;
    }

    if (!validDate(extractedData.dob || '')) {

      setError(
        'Enter a valid date of birth in DD/MM/YYYY format.'
      );

      return;
    }

    if (
      review?.requires_id_selection &&
      !extractedData.id_number?.trim()
    ) {

      setError(
        'Select or enter the appropriate document identifier.'
      );

      return;
    }

    downloadLock.current = true;

    setDownloading(true);
    setError('');
    setNotice('');

    let downloadUrl = null;

    try {

      const token = await getToken();

      if (!token) {

        setError(
          'Your session has expired. Please sign in again.'
        );

        return;
      }

      const formData = new FormData();

      Object.keys(FIELD_LABELS).forEach(field => {

        formData.append(
          field,
          extractedData[field] || ''
        );
      });

      const res = await axios.post(
        '/api/download-pdf',
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`
          },

          responseType: 'blob',
          timeout: 60000
        }
      );

      const contentType =
        res.headers['content-type'] || '';

      if (!contentType.includes('application/pdf')) {

        throw new Error('Invalid PDF response.');
      }

      const pdfBlob = new Blob(
        [res.data],
        { type: 'application/pdf' }
      );

      downloadUrl = URL.createObjectURL(
        pdfBlob
      );

      const link = document.createElement('a');

      link.href = downloadUrl;

      link.download =
        'SparshSetu_Application.pdf';

      document.body.appendChild(link);

      link.click();
      link.remove();

      setNotice(
        'Your application PDF has been generated.'
      );

    } catch (err) {

      setError(
        'Unable to generate PDF. Please try again.'
      );

    } finally {

      if (downloadUrl) {

        const url = downloadUrl;

        setTimeout(() => {

          URL.revokeObjectURL(url);

        }, 30000);
      }

      downloadLock.current = false;
      setDownloading(false);
    }
  };


  // ==========================================
  // CLEAR DOCUMENT INFORMATION
  // ==========================================

  const clearDocument = () => {

    if (
      processingLock.current ||
      downloadLock.current
    ) return;

    setFiles([]);
    setConsent(false);
    setError('');
    setNotice('');

    resetResults();

    if (fileInputRef.current) {

      fileInputRef.current.value = '';
    }
  };


  // ==========================================
  // AUTHENTICATION STATES
  // ==========================================

  if (!isLoaded) {

    return (

      <div className="text-center py-20 text-slate-500">

        <i className="fas fa-spinner fa-spin mr-2" />

        Loading secure document portal...

      </div>
    );
  }


  if (!isSignedIn) {

    return (

      <div className="max-w-xl mx-auto px-6 py-16">

        <div className={`${PANEL_STYLE} text-center p-10`}>

          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-5">

            <i className="fas fa-lock" />

          </div>

          <h2 className="text-2xl font-bold text-slate-800 mb-3">

            Secure Document Portal

          </h2>

          <p className="text-slate-500 text-sm mb-6">

            Sign in to process documents, review
            extracted information and generate
            your application PDF.

          </p>

          <SignInButton mode="modal">

            <button className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3 rounded-xl transition">

              Sign In to Continue

            </button>

          </SignInButton>

        </div>

      </div>
    );
  }


  // ==========================================
  // REVIEW METADATA
  // ==========================================

  const documents = Array.isArray(
    review?.documents
  ) ? review.documents : [];

  const conflicts = review?.conflicts || {};

  const documentIds = Array.isArray(
    review?.document_ids
  ) ? review.document_ids : [];

  const missingFields = extractedData
    ? Object.keys(FIELD_LABELS).filter(
        field => !extractedData[field]?.trim()
      )
    : [];

  const completedFields =
    Object.keys(FIELD_LABELS).length -
    missingFields.length;

  const completeness = Math.round(
    completedFields /
    Object.keys(FIELD_LABELS).length *
    100
  );


  // ==========================================
  // MAIN INTERFACE
  // ==========================================

  return (

    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10">

      {/* NOTIFICATIONS */}

      {notice && (

        <div
          role="status"
          className="max-w-3xl mx-auto mb-5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-4 text-sm"
        >

          <i className="fas fa-check-circle mr-2" />

          {notice}

        </div>
      )}


      {error && (

        <div
          role="alert"
          className="max-w-3xl mx-auto mb-5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm"
        >

          <i className="fas fa-exclamation-circle mr-2" />

          {error}

        </div>
      )}


      {/* UPLOAD SECTION */}

      <div className={`${PANEL_STYLE} max-w-2xl mx-auto text-center mb-10`}>

        <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center text-xl mx-auto mb-4">

          <i className="fas fa-file-shield" />

        </div>

        <h2 className="text-2xl font-bold text-slate-800 mb-2">

          Intelligent Document Processing

        </h2>

        <p className="text-slate-500 text-sm mb-4">

          Automatically classify documents and
          extract application information.

        </p>

        <div className="flex flex-wrap justify-center gap-2 mb-6">

          {[
            'English OCR',
            'Automatic Classification',
            'Multiple Documents'
          ].map(label => (

            <span
              key={label}
              className="bg-blue-50 text-blue-700 border border-blue-100 rounded-full px-3 py-1 text-xs"
            >

              {label}

            </span>

          ))}

        </div>

        <form
          onSubmit={handleUpload}
          className="space-y-4"
        >

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={handleFileChange}
            disabled={busy}
            className="hidden"
          />

          <button
            type="button"
            onClick={() =>
              fileInputRef.current?.click()
            }
            disabled={busy}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 px-6 py-2.5 rounded-lg font-medium text-sm disabled:opacity-50"
          >

            <i className="fas fa-folder-open mr-2" />

            Select Documents

          </button>

          <p className="text-xs text-slate-400">

            PDF, PNG, JPG or JPEG · Maximum 3 files
            · 9.5 MB combined · 5 pages per PDF

          </p>


          {/* SELECTED FILES */}

          {files.length > 0 && (

            <div className="space-y-2 text-left">

              {files.map((file, index) => (

                <div
                  key={`${file.name}-${index}`}
                  className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-100 rounded-xl"
                >

                  <i className="fas fa-file text-blue-500" />

                  <span className="flex-1 min-w-0 truncate text-xs text-blue-800 font-medium">

                    {file.name}

                  </span>

                  <span className="text-xs text-slate-500">

                    {(file.size / 1024 / 1024).toFixed(2)} MB

                  </span>

                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Remove ${file.name}`}
                    onClick={() => {

                      setFiles(prev =>
                        prev.filter((_, i) =>
                          i !== index
                        )
                      );

                      setConsent(false);

                      if (fileInputRef.current) {

                        fileInputRef.current.value = '';
                      }
                    }}
                    className="text-slate-400 hover:text-rose-600 disabled:opacity-40"
                  >

                    <i className="fas fa-times" />

                  </button>

                </div>

              ))}

            </div>
          )}


          {/* PRIVACY NOTICE */}

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left">

            <h3 className="text-xs font-bold text-slate-700 mb-2">

              <i className="fas fa-shield-alt text-emerald-600 mr-2" />

              Document Privacy

            </h3>

            <p className="text-xs text-slate-500 leading-relaxed">

              Documents are processed on the server.
              Temporary upload files are removed after
              normal processing. Application PDFs are
              generated in memory. Only upload documents
              you have permission to process.

              For this demonstration, use fictional or
              redacted documents instead of real identity
              records.

            </p>

          </div>

          {files.length > 0 && (

            <>

              <label className="flex gap-3 items-start text-left text-xs text-slate-600">

                <input
                  type="checkbox"
                  checked={consent}
                  disabled={busy}
                  onChange={e =>
                    setConsent(e.target.checked)
                  }
                  className="mt-0.5 accent-blue-600"
                />

                <span>

                  I have permission to process these
                  documents. They belong to the same
                  person, and I understand that the
                  extracted information requires review.

                </span>

              </label>

              <button
                type="submit"
                disabled={busy || !consent}
                className={`${BUTTON_STYLE} bg-blue-600 hover:bg-blue-700 text-white`}
              >

                {loading ? (

                  <>

                    <i className="fas fa-spinner fa-spin mr-2" />

                    Processing Documents...

                  </>

                ) : (

                  'Process Documents'

                )}

              </button>

            </>
          )}

        </form>

      </div>


      {/* PROCESSING STATE */}

      {loading && (

        <div
          role="status"
          className="text-center py-12"
        >

          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent mb-4" />

          <p className="text-slate-700 text-sm font-semibold">

            Analyzing and extracting document information...

          </p>

          <p className="text-slate-400 text-xs mt-2">

            Processing time depends on document size,
            page count and image quality.

          </p>

        </div>

      )}


      {/* DOCUMENT ANALYSIS */}

      {extractedData && !loading && (

        <>

          {review && (

            <div className={`${PANEL_STYLE} mb-8`}>

              <h3 className="text-lg font-bold text-slate-800 mb-5">

                <i className="fas fa-chart-bar text-blue-600 mr-2" />

                Document Analysis

              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">

                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">

                  <p className="text-xs text-blue-600">

                    Documents Processed

                  </p>

                  <p className="text-2xl font-bold text-blue-800">

                    {review.documents_processed ??
                      documents.length}

                  </p>

                </div>

                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">

                  <p className="text-xs text-emerald-600">

                    Form Completeness

                  </p>

                  <p className="text-2xl font-bold text-emerald-800">

                    {completeness}%

                  </p>

                  <p className="text-xs text-emerald-600 mt-1">

                    {completedFields} of 5 fields filled

                  </p>

                </div>

                <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">

                  <p className="text-xs text-amber-600">

                    Original Field Conflicts

                  </p>

                  <p className="text-2xl font-bold text-amber-800">

                    {Object.keys(conflicts).length}

                  </p>

                </div>

              </div>


              {/* INDIVIDUAL DOCUMENTS */}

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

                {documents.map((doc, index) => {

                  const confidence =
                    doc.confidence ||
                    doc.ocr_confidence ||
                    {};

                  const score =
                    typeof confidence === 'number'
                      ? confidence
                      : confidence.score;

                  const hasScore =
                    typeof score === 'number' &&
                    Number.isFinite(score) &&
                    score >= 0 &&
                    score <= 100;

                  const style =
                    getConfidenceStyle(score);

                  return (

                    <div
                      key={index}
                      className="border border-slate-200 rounded-xl p-4"
                    >

                      <div className="flex items-center gap-3 mb-4">

                        <div className="bg-blue-50 text-blue-600 p-3 rounded-lg">

                          <i className="fas fa-file-alt" />

                        </div>

                        <div className="min-w-0">

                          <p className="text-xs text-slate-400">

                            Document {index + 1}

                          </p>

                          <h4 className="font-semibold text-slate-800 text-sm">

                            {doc.document_label ||
                              getDocumentLabel(
                                doc.document_type
                              )}

                          </h4>

                        </div>

                      </div>

                      <div className="flex justify-between items-center mb-2">

                        <span className="text-xs text-slate-500">

                          OCR Confidence

                        </span>

                        <span className={`text-sm font-bold ${style.text}`}>

                          {hasScore
                            ? `${score.toFixed(1)}%`
                            : 'Unavailable'}

                        </span>

                      </div>

                      {hasScore && (

                        <div
                          role="progressbar"
                          aria-label="OCR confidence"
                          aria-valuenow={score}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          className="h-2 rounded-full bg-slate-100 overflow-hidden"
                        >

                          <div
                            className={`h-full rounded-full ${style.bar}`}
                            style={{
                              width: `${score}%`
                            }}
                          />

                        </div>

                      )}

                      <p className={`text-xs mt-2 ${style.text}`}>

                        {style.label}

                      </p>

                    </div>

                  );
                })}

              </div>

              <p className="text-xs text-slate-400 mt-4">

                OCR confidence measures text recognition
                confidence, not verified identity or
                field extraction accuracy. Form completeness
                measures populated fields only.

              </p>

            </div>

          )}


          {/* IDENTITY CONFLICT WARNING */}

          {review?.identity_conflict && (

            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-xl p-5 mb-6 text-rose-800"
            >

              <h3 className="font-bold text-sm mb-2">

                <i className="fas fa-exclamation-triangle mr-2" />

                Conflicting Identity Information

              </h3>

              <p className="text-xs leading-relaxed">

                Uploaded documents contain conflicting
                names or dates of birth. Automatic form
                filling and PDF generation have been
                disabled. Clear these results and upload
                documents belonging to one person.

              </p>

            </div>

          )}


          {/* EXTRACTED APPLICATION INFORMATION */}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            <div className={`${PANEL_STYLE} lg:col-span-2`}>

              <h3 className="text-lg font-bold text-slate-800 mb-4">

                <i className="fas fa-file-alt text-blue-600 mr-2" />

                Extracted Application Information

              </h3>

              <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg p-3 mb-6">

                Review and correct every field before
                downloading. This is not official
                identity verification.

              </div>


              {/* MISSING FIELD INDICATORS */}

              {missingFields.length > 0 && (

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 mb-5">

                  <p className="text-xs font-semibold text-slate-600 mb-2">

                    Fields requiring input or review

                  </p>

                  <div className="flex flex-wrap gap-2">

                    {missingFields.map(field => (

                      <span
                        key={field}
                        className="bg-amber-50 border border-amber-200 text-amber-700 rounded-full px-3 py-1 text-xs"
                      >

                        {FIELD_LABELS[field]}

                      </span>

                    ))}

                  </div>

                </div>

              )}


              <form
                onSubmit={handleDownload}
                className="space-y-4"
              >

                <fieldset
                  disabled={
                    busy ||
                    Boolean(review?.identity_conflict)
                  }
                  className="space-y-5"
                >

                  {Object.keys(FIELD_LABELS).map(field => {

                    const candidates =
                      conflicts[field] || [];

                    const sources =
                      review?.field_sources?.[field] || [];

                    const originalValue =
                      review?.fields?.[field] || '';

                    const wasEdited =
                      extractedData[field] !== originalValue;

                    return (

                      <div key={field}>

                        <label
                          htmlFor={`ocr-${field}`}
                          className={LABEL_STYLE}
                        >

                          {FIELD_LABELS[field]}

                        </label>

                        {field === 'address' ? (

                          <textarea
                            id={`ocr-${field}`}
                            rows={3}
                            maxLength={FIELD_LIMITS[field]}
                            value={extractedData[field] || ''}
                            onChange={e =>
                              handleInputChange(
                                field,
                                e.target.value
                              )
                            }
                            className={INPUT_STYLE}
                          />

                        ) : (

                          <input
                            id={`ocr-${field}`}
                            type="text"
                            maxLength={FIELD_LIMITS[field]}
                            placeholder={
                              field === 'dob'
                                ? 'DD/MM/YYYY'
                                : 'Enter information'
                            }
                            value={extractedData[field] || ''}
                            onChange={e =>
                              handleInputChange(
                                field,
                                e.target.value
                              )
                            }
                            className={INPUT_STYLE}
                          />

                        )}


                        {/* FIELD SOURCES */}

                        {!wasEdited &&
                          Array.isArray(sources) &&
                          sources.length > 0 && (

                          <p className="text-xs text-slate-400 mt-2">

                            Source: {

                              [...new Set(
                                sources.map(source =>
                                  source.document_label ||
                                  getDocumentLabel(
                                    source.document_type
                                  )
                                )
                              )].join(', ')

                            }

                          </p>

                        )}

                        {wasEdited && review && (

                          <p className="text-xs text-blue-600 mt-2">

                            Manually updated

                          </p>

                        )}


                        {/* CONFLICT RESOLUTION */}

                        {Array.isArray(candidates) &&
                          candidates.length > 0 && (

                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-2">

                            <p className="text-xs font-semibold text-amber-800 mb-2">

                              Conflicting values detected.
                              Review the original documents.

                            </p>

                            {candidates.map((candidate, index) => (

                              <button
                                key={index}
                                type="button"
                                onClick={() =>
                                  handleInputChange(
                                    field,
                                    candidate.value || ''
                                  )
                                }
                                className="block w-full text-left bg-white border border-amber-200 rounded-md p-2 mb-2 text-xs text-slate-700 hover:bg-amber-100 break-words"
                              >

                                {candidate.value}

                                {Array.isArray(candidate.sources) && (

                                  <span className="block text-slate-400 mt-1">

                                    {candidate.sources.map(
                                      source =>
                                        source.document_label ||
                                        getDocumentLabel(
                                          source.document_type
                                        )
                                    ).join(', ')}

                                  </span>

                                )}

                              </button>

                            ))}

                          </div>

                        )}


                        {/* DOCUMENT ID SELECTION */}

                        {field === 'id_number' &&
                          documentIds.length > 1 && (

                          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mt-3">

                            <p className="text-xs font-semibold text-blue-700 mb-2">

                              Select the appropriate document identifier

                            </p>

                            <select
                              aria-label="Select document identifier"
                              value={
                                documentIds.some(
                                  item =>
                                    item.value ===
                                    extractedData.id_number
                                )
                                  ? extractedData.id_number
                                  : ''
                              }
                              onChange={e =>
                                handleInputChange(
                                  'id_number',
                                  e.target.value
                                )
                              }
                              className={INPUT_STYLE}
                            >

                              <option value="">

                                Select Document ID

                              </option>

                              {documentIds.map((item, index) => (

                                <option
                                  key={index}
                                  value={item.value}
                                >

                                  {getDocumentLabel(
                                    item.document_type
                                  )}: {item.value}

                                </option>

                              ))}

                            </select>

                            <p className="text-xs text-blue-600 mt-2">

                              Different identifiers are not
                              automatically combined.

                            </p>

                          </div>

                        )}

                      </div>

                    );
                  })}

                </fieldset>


                {/* FINAL REVIEW CONFIRMATION */}

                <label className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600">

                  <input
                    type="checkbox"
                    checked={reviewConfirmed}
                    disabled={
                      busy ||
                      Boolean(review?.identity_conflict)
                    }
                    onChange={e =>
                      setReviewConfirmed(e.target.checked)
                    }
                    className="mt-0.5 accent-emerald-600"
                  />

                  <span>

                    I have reviewed the original documents
                    and checked all application information,
                    including missing or conflicting fields.

                  </span>

                </label>


                {/* PDF DOWNLOAD */}

                <button
                  type="submit"
                  disabled={
                    busy ||
                    !reviewConfirmed ||
                    Boolean(review?.identity_conflict)
                  }
                  className={`${BUTTON_STYLE} bg-emerald-600 hover:bg-emerald-700 text-white`}
                >

                  {downloading ? (

                    <>

                      <i className="fas fa-spinner fa-spin mr-2" />

                      Generating PDF...

                    </>

                  ) : (

                    <>

                      <i className="fas fa-download mr-2" />

                      Generate & Download Application PDF

                    </>

                  )}

                </button>


                {/* CLEAR RESULTS */}

                <button
                  type="button"
                  onClick={clearDocument}
                  disabled={busy}
                  className="w-full border border-slate-200 text-slate-600 hover:bg-slate-100 font-medium py-2.5 rounded-lg text-xs disabled:opacity-50"
                >

                  <i className="fas fa-trash-alt mr-2" />

                  Clear Document Information

                </button>

              </form>

            </div>


            {/* RAW TEXT PANEL */}

            <div className={PANEL_STYLE}>

              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">

                Raw Extracted Text

              </h4>

              <button
                type="button"
                onClick={() =>
                  setShowRawText(prev => !prev)
                }
                className="w-full bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold text-slate-600 py-2.5 mb-4"
              >

                <i
                  className={`fas ${
                    showRawText
                      ? 'fa-eye-slash'
                      : 'fa-eye'
                  } mr-2`}
                />

                {showRawText
                  ? 'Hide Raw Text'
                  : 'Show Raw Text'}

              </button>

              {showRawText ? (

                <pre className="bg-slate-50 p-4 rounded-lg text-xs font-mono text-slate-700 h-[380px] overflow-y-auto whitespace-pre-wrap break-words border border-slate-200">

                  {rawText || 'No text parsed.'}

                </pre>

              ) : (

                <div className="text-center bg-slate-50 rounded-xl p-8 text-slate-400 text-xs">

                  <i className="fas fa-lock text-2xl mb-3 block" />

                  Raw document text is hidden by default
                  for privacy.

                </div>

              )}

            </div>

          </div>

        </>

      )}

    </div>
  );
}
