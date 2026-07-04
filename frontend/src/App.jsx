import React, { useState } from 'react';

function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        setError('Please select a valid PDF file.');
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please upload a PDF first.');
      return;
    }

    setLoading(true);
    setError('');
    setSummary('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://localhost:8000/summarize', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to generate summary.');
      }

      const data = await response.json();
      setSummary(data.summary);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setSummary('');
    setError('');
  };

  const copyToClipboard = () => {
    if (summary) {
      navigator.clipboard.writeText(summary);
      alert('Summary copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white flex flex-col items-center justify-center p-6 selection:bg-indigo-500 selection:text-white">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <header className="text-center mb-10">
          <h1 className="text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 mb-3 animate-fade-in">
            📚 AI Study Assistant
          </h1>
          <p className="text-slate-400 text-lg">
            Upload notes or textbooks in PDF format to get comprehensive, AI-powered summaries in seconds.
          </p>
        </header>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-950/50 border border-red-500/30 text-red-200 rounded-xl flex items-center gap-3 backdrop-blur-md animate-shake">
            <span className="text-xl">⚠️</span>
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Main Content Area */}
        <div className="bg-slate-900/80 border border-slate-800/80 rounded-3xl p-8 shadow-2xl backdrop-blur-xl transition-all duration-300">
          {!summary && !loading && (
            <div className="space-y-6">
              {/* Upload Box */}
              <div className="border-2 border-dashed border-slate-700 hover:border-indigo-500/50 rounded-2xl p-10 text-center cursor-pointer transition-all duration-300 bg-slate-950/40 hover:bg-slate-950/60 relative group">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="space-y-4">
                  <div className="w-16 h-16 mx-auto bg-slate-800 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 group-hover:bg-indigo-950/50 group-hover:text-indigo-400 transition-all duration-300">
                    📂
                  </div>
                  <div>
                    <p className="text-slate-200 font-semibold text-lg">
                      {file ? file.name : 'Choose or drag a PDF file'}
                    </p>
                    <p className="text-slate-500 text-sm mt-1">
                      {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : 'PDF files only, up to 25MB'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={handleUpload}
                disabled={!file}
                className={`w-full py-4 rounded-xl font-bold text-lg tracking-wide transition-all duration-300 flex items-center justify-center gap-2 ${
                  file
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 hover:shadow-lg hover:shadow-indigo-500/20 active:scale-[0.99] cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                ⚡ Generate Smart Summary
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center space-y-6">
              <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin"></div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-semibold text-slate-200">Reading your document...</h3>
                <p className="text-slate-400 text-sm animate-pulse">Gemini is extracting details and synthesizing a summary</p>
              </div>
            </div>
          )}

          {/* Results Summary State */}
          {summary && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Document Summary</span>
                  <h3 className="text-lg font-bold text-slate-200 truncate max-w-md">{file?.name}</h3>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="p-2.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white transition-colors duration-200 cursor-pointer"
                    title="Copy Summary"
                  >
                    📋 Copy
                  </button>
                  <button
                    onClick={handleReset}
                    className="p-2.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white transition-colors duration-200 cursor-pointer"
                    title="Summarize another document"
                  >
                    🔄 Reset
                  </button>
                </div>
              </div>

              {/* Scrollable Summary Box */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-2xl p-6 max-h-[500px] overflow-y-auto custom-scrollbar">
                <div className="whitespace-pre-wrap text-slate-300 leading-relaxed text-sm md:text-base font-normal">
                  {summary}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;