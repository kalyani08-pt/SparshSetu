import React, { useState } from 'react';
import axios from 'axios';

export default function DocumentScanner() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [extractedData, setExtractedData] = useState(null);
  const [rawText, setRawText] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (files.length === 0) return;

    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    setLoading(true);
    setExtractedData(null);

    try {
      const res = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        setExtractedData(res.data.data);
        setRawText(res.data.raw_text);
      }
    } catch (err) {
      alert('Error processing file. Please check backend server.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setExtractedData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      {/* Upload Zone */}
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm mb-12">
        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center text-xl mx-auto mb-4 border border-blue-100">
          <i className="fas fa-file-pdf"></i>
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Document OCR Processing</h2>
        <p className="text-slate-500 text-sm mb-6">Upload official document files (PDF, PNG, JPG) for automatic form parsing.</p>

        <form onSubmit={handleUpload} className="space-y-4">
          <input
            type="file"
            id="file-select"
            multiple
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => document.getElementById('file-select').click()}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 px-6 py-2.5 rounded-lg font-medium text-sm transition"
          >
            Select Document
          </button>

          {files.length > 0 && (
            <div className="text-xs text-blue-600 font-medium">
              Selected: {files.map((f) => f.name).join(', ')}
            </div>
          )}

          {files.length > 0 && (
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold transition"
            >
              Process Document
            </button>
          )}
        </form>
      </div>

      {loading && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-3 border-blue-600 border-t-transparent mb-3"></div>
          <p className="text-slate-600 text-sm font-medium">Extracting text & parsing fields...</p>
        </div>
      )}

      {extractedData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Panel */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <i className="fas fa-check-circle text-emerald-600"></i> Extracted Application Information
            </h3>

            <form action="/api/download-pdf" method="POST" className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase">Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={extractedData.name || ''}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-800 text-sm focus:bg-white focus:border-blue-500 focus:outline-none mt-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Date of Birth</label>
                  <input
                    type="text"
                    name="dob"
                    value={extractedData.dob || ''}
                    onChange={(e) => handleInputChange('dob', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-800 text-sm focus:bg-white focus:border-blue-500 focus:outline-none mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Gender</label>
                  <input
                    type="text"
                    name="gender"
                    value={extractedData.gender || ''}
                    onChange={(e) => handleInputChange('gender', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-800 text-sm focus:bg-white focus:border-blue-500 focus:outline-none mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase">Address</label>
                <input
                  type="text"
                  name="address"
                  value={extractedData.address || ''}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-800 text-sm focus:bg-white focus:border-blue-500 focus:outline-none mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase">ID / Document Number</label>
                <input
                  type="text"
                  name="id_number"
                  value={extractedData.id_number || ''}
                  onChange={(e) => handleInputChange('id_number', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-800 text-sm focus:bg-white focus:border-blue-500 focus:outline-none mt-1"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-lg transition mt-4 text-sm shadow-sm"
              >
                Generate & Download Application PDF
              </button>
            </form>
          </div>

          {/* Right Panel */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Raw Extracted Text</h4>
            <pre className="bg-slate-50 p-4 rounded-lg text-xs font-mono text-slate-700 h-[380px] overflow-y-auto whitespace-pre-wrap border border-slate-200">
              {rawText || 'No text parsed.'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}