
import React, { useState, useRef } from 'react';
import axios from 'axios';

import {
  useAuth,
  SignInButton
} from '@clerk/react';

const MAX_FILES = 3;

const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Leave space for multipart request overhead.
const MAX_TOTAL_SIZE = 9.5 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  'pdf',
  'png',
  'jpg',
  'jpeg'
];

const INPUT_STYLE =
  'w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-800 text-sm focus:bg-white focus:border-blue-500 focus:outline-none mt-1';

const LABEL_STYLE =
  'text-xs font-semibold text-slate-500 uppercase';

export default function DocumentScanner() {

  const {
    isLoaded,
    isSignedIn,
    getToken
  } = useAuth();

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [extractedData, setExtractedData] = useState(null);
  const [rawText, setRawText] = useState('');
  const [showRawText, setShowRawText] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [consent, setConsent] = useState(false);

  const fileInputRef = useRef(null);
  const processingLock = useRef(false);
  const downloadLock = useRef(false);

  // ==========================================
  // 1. VALIDATE SELECTED DOCUMENTS
  // ==========================================

  const handleFileChange = (e) => {

    if (processingLock.current) return;

    const selectedFiles = Array.from(
      e.target.files || []
    );

    setError('');
    setNotice('');
    setFiles([]);
    setExtractedData(null);
    setRawText('');
    setShowRawText(false);
    setConsent(false);

    if (!selectedFiles.length) return;

    if (selectedFiles.length > MAX_FILES) {

      setError(
        `You can select a maximum of ${MAX_FILES} documents.`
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
          'One of the selected files is empty or exceeds the size limit.'
        );

        e.target.value = '';
        return;
      }

      totalSize += file.size;
    }

    if (totalSize > MAX_TOTAL_SIZE) {

      setError(
        'The combined file size must not exceed 9.5 MB.'
      );

      e.target.value = '';
      return;
    }

    setFiles(selectedFiles);
  };

  // ==========================================
  // 2. AUTHENTICATED DOCUMENT UPLOAD
  // ==========================================

  const handleUpload = async (e) => {

    e.preventDefault();

    if (processingLock.current) return;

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
    setExtractedData(null);
    setRawText('');
    setShowRawText(false);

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

        setExtractedData(res.data.data);
        setRawText(res.data.raw_text || '');

        setNotice(
          'Document processed. Review all extracted information before generating your PDF.'
        );

        setFiles([]);
        setConsent(false);

        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }

      } else {

        setError(
          res.data.error ||
          'Unable to process document.'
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
  // 3. EDIT EXTRACTED INFORMATION
  // ==========================================

  const handleInputChange = (field, value) => {

    setExtractedData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // ==========================================
  // 4. AUTHENTICATED PDF DOWNLOAD
  // ==========================================

  const handleDownload = async (e) => {

    e.preventDefault();

    if (downloadLock.current) return;

    if (!isSignedIn || !extractedData) {

      setError(
        'Please sign in and process a document first.'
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

      const allowedFields = [
        'name',
        'dob',
        'gender',
        'address',
        'id_number'
      ];

      allowedFields.forEach(field => {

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

        throw new Error(
          'Invalid PDF response.'
        );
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
  // 5. CLEAR SENSITIVE DATA FROM THE INTERFACE
  // ==========================================

  const clearDocument = () => {

    if (
      processingLock.current ||
      downloadLock.current
    ) return;

    setFiles([]);
    setExtractedData(null);
    setRawText('');
    setShowRawText(false);
    setConsent(false);
    setError('');
    setNotice('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // ==========================================
  // 6. AUTHENTICATION STATES
  // ==========================================

  if (!isLoaded) {

    return (
      <div className="text-center py-20 text-slate-500">

        <i className="fas fa-spinner fa-spin mr-2"></i>

        Loading secure document portal...

      </div>
    );
  }

  if (!isSignedIn) {

    return (
      <div className="max-w-xl mx-auto px-6 py-16">

        <div className="bg-white border border-slate-200 rounded-3xl p-10 shadow-lg text-center">

          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-5">

            <i className="fas fa-lock"></i>

          </div>

          <h2 className="text-2xl font-bold text-slate-800 mb-3">

            Secure Document Portal

          </h2>

          <p className="text-slate-500 text-sm mb-6">

            Sign in to securely process your documents,
            review extracted information and generate
            your application PDF.

          </p>

          <SignInButton mode="modal">

            <button className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3 rounded-xl transition shadow-md">

              Sign In to Continue

            </button>

          </SignInButton>

        </div>

      </div>
    );
  }

  // ==========================================
  // 7. DOCUMENT PORTAL INTERFACE
  // ==========================================

  return (

    <div className="max-w-7xl mx-auto px-6 py-10">

      {/* NOTIFICATIONS */}

      {notice && (

        <div
          role="status"
          className="max-w-2xl mx-auto mb-5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-4 text-sm"
        >

          <i className="fas fa-check-circle mr-2"></i>

          {notice}

        </div>

      )}

      {error && (

        <div
          role="alert"
          className="max-w-2xl mx-auto mb-5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm"
        >

          <i className="fas fa-exclamation-circle mr-2"></i>

          {error}

        </div>

      )}

      {/* UPLOAD ZONE */}

      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm mb-10">

        <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center text-xl mx-auto mb-4 border border-blue-100">

          <i className="fas fa-file-shield"></i>

        </div>

        <h2 className="text-2xl font-bold text-slate-800 mb-2">

          Document OCR Processing

        </h2>

        <p className="text-slate-500 text-sm mb-4">

          Extract application information from
          PDF and image documents.

        </p>

        <div className="flex flex-wrap justify-center gap-2 mb-6">

          {['English', 'Hindi', 'Marathi'].map(
            language => (

              <span
                key={language}
                className="bg-blue-50 text-blue-700 border border-blue-100 rounded-full px-3 py-1 text-xs"
              >

                {language}

              </span>

            )
          )}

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
            disabled={loading || downloading}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || downloading}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 px-6 py-2.5 rounded-lg font-medium text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
          >

            <i className="fas fa-folder-open mr-2"></i>

            Select Documents

          </button>

          <p className="text-xs text-slate-400">

            PDF, PNG, JPG or JPEG • Maximum 3 files
            • 9.5 MB combined • 5 pages per PDF

          </p>

          {/* SELECTED FILES */}

          {files.length > 0 && (

            <div className="space-y-2 text-left">

              {files.map((file, index) => (

                <div
                  key={`${file.name}-${index}`}
                  className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-100 rounded-xl"
                >

                  <i className="fas fa-file text-blue-500"></i>

                  <span className="flex-1 min-w-0 truncate text-xs text-blue-800 font-medium">

                    {file.name}

                  </span>

                  <span className="text-xs text-slate-500">

                    {(file.size / 1024 / 1024).toFixed(2)} MB

                  </span>

                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    disabled={loading}
                    onClick={() => {

                      setFiles(prev =>
                        prev.filter((_, i) => i !== index)
                      );

                      setConsent(false);

                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }

                    }}
                    className="text-slate-400 hover:text-rose-600 disabled:opacity-40"
                  >

                    <i className="fas fa-times"></i>

                  </button>

                </div>

              ))}

            </div>

          )}

          {/* PRIVACY INFORMATION */}

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left">

            <h3 className="text-xs font-bold text-slate-700 mb-2">

              <i className="fas fa-shield-alt text-emerald-600 mr-2"></i>

              Document Privacy

            </h3>

            <p className="text-xs text-slate-500 leading-relaxed">

              Documents are sent to the server for processing.
              Temporary upload files are automatically removed
              when normal processing finishes. The generated PDF
              is created in memory.

              Only upload documents you own or have permission
              to process. Avoid unnecessary sensitive information.

            </p>

          </div>

          {files.length > 0 && (

            <>

              <label className="flex gap-3 items-start text-left text-xs text-slate-600">

                <input
                  type="checkbox"
                  checked={consent}
                  disabled={loading}
                  onChange={e => setConsent(e.target.checked)}
                  className="mt-0.5 accent-blue-600"
                />

                <span>

                  I have permission to process these
                  documents and understand that extracted
                  information must be reviewed for accuracy.

                </span>

              </label>

              <button
                type="submit"
                disabled={
                  loading ||
                  downloading ||
                  !consent
                }
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              >

                {loading ? (

                  <>

                    <i className="fas fa-spinner fa-spin mr-2"></i>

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

        <div className="text-center py-12">

          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent mb-4"></div>

          <p className="text-slate-700 text-sm font-semibold">

            Extracting text and parsing fields...

          </p>

          <p className="text-slate-400 text-xs mt-2">

            Processing time depends on document size,
            number of pages and image quality.

          </p>

        </div>

      )}

      {/* EXTRACTED INFORMATION */}

      {extractedData && !loading && (

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* EDITABLE APPLICATION FORM */}

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">

            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">

              <i className="fas fa-file-alt text-blue-600"></i>

              Extracted Application Information

            </h3>

            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg p-3 mb-6">

              <i className="fas fa-info-circle mr-2"></i>

              OCR can make mistakes. Review and correct
              every field before downloading.
              This is not an official identity verification.

            </div>

            <form
              onSubmit={handleDownload}
              className="space-y-4"
            >

              <fieldset
                disabled={downloading}
                className="space-y-4"
              >

                <div>

                  <label className={LABEL_STYLE}>

                    Full Name

                  </label>

                  <input
                    type="text"
                    maxLength={100}
                    value={extractedData.name || ''}
                    onChange={e =>
                      handleInputChange(
                        'name',
                        e.target.value
                      )
                    }
                    className={INPUT_STYLE}
                  />

                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <div>

                    <label className={LABEL_STYLE}>

                      Date of Birth

                    </label>

                    <input
                      type="text"
                      maxLength={50}
                      value={extractedData.dob || ''}
                      onChange={e =>
                        handleInputChange(
                          'dob',
                          e.target.value
                        )
                      }
                      className={INPUT_STYLE}
                    />

                  </div>

                  <div>

                    <label className={LABEL_STYLE}>

                      Gender

                    </label>

                    <input
                      type="text"
                      maxLength={50}
                      value={extractedData.gender || ''}
                      onChange={e =>
                        handleInputChange(
                          'gender',
                          e.target.value
                        )
                      }
                      className={INPUT_STYLE}
                    />

                  </div>

                </div>

                <div>

                  <label className={LABEL_STYLE}>

                    Address

                  </label>

                  <textarea
                    rows={3}
                    maxLength={500}
                    value={extractedData.address || ''}
                    onChange={e =>
                      handleInputChange(
                        'address',
                        e.target.value
                      )
                    }
                    className={INPUT_STYLE}
                  />

                </div>

                <div>

                  <label className={LABEL_STYLE}>

                    ID / Document Number

                  </label>

                  <input
                    type="text"
                    maxLength={100}
                    value={extractedData.id_number || ''}
                    onChange={e =>
                      handleInputChange(
                        'id_number',
                        e.target.value
                      )
                    }
                    className={INPUT_STYLE}
                  />

                </div>

              </fieldset>

              <button
                type="submit"
                disabled={downloading || loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-lg transition mt-4 text-sm shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >

                {downloading ? (

                  <>

                    <i className="fas fa-spinner fa-spin mr-2"></i>

                    Generating PDF...

                  </>

                ) : (

                  <>

                    <i className="fas fa-download mr-2"></i>

                    Generate & Download Application PDF

                  </>

                )}

              </button>

              <button
                type="button"
                onClick={clearDocument}
                disabled={downloading}
                className="w-full border border-slate-200 text-slate-600 hover:bg-slate-100 font-medium py-2.5 rounded-lg text-xs transition disabled:opacity-50"
              >

                <i className="fas fa-trash-alt mr-2"></i>

                Clear Document Information

              </button>

            </form>

          </div>

          {/* RAW TEXT PANEL */}

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">

            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">

              Raw Extracted Text

            </h4>

            <button
              type="button"
              onClick={() => setShowRawText(prev => !prev)}
              className="w-full bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold text-slate-600 py-2.5 mb-4"
            >

              <i className={`fas ${showRawText ? 'fa-eye-slash' : 'fa-eye'} mr-2`}></i>

              {showRawText ? 'Hide Raw Text' : 'Show Raw Text'}

            </button>

            {showRawText ? (

              <pre className="bg-slate-50 p-4 rounded-lg text-xs font-mono text-slate-700 h-[380px] overflow-y-auto whitespace-pre-wrap break-words border border-slate-200">

                {rawText || 'No text parsed.'}

              </pre>

            ) : (

              <div className="text-center bg-slate-50 rounded-xl p-8 text-slate-400 text-xs">

                <i className="fas fa-lock text-2xl mb-3 block"></i>

                Raw document text is hidden by default
                for privacy.

              </div>

            )}

          </div>

        </div>

      )}

    </div>

  );
}
