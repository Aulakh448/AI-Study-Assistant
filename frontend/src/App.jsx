import React, { useState } from 'react';

function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState('');
  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'quiz'
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { [questionIndex]: optionIndex }
  const [quizFinished, setQuizFinished] = useState(false);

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
    setQuiz(null);
    setQuizFinished(false);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});

    const formData = new FormData();
    formData.append('file', file);

    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

    const getErrorMessage = async (response) => {
      try {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await response.json();
          return data.detail || 'An error occurred.';
        } else {
          const text = await response.text();
          // Extract short text if it's an HTML page or fallback to status code
          if (text.includes('<title>')) {
            const match = text.match(/<title>([\s\S]*?)<\/title>/i);
            if (match && match[1]) return match[1].trim();
          }
          return text.substring(0, 100).trim() || `Server error (${response.status} ${response.statusText})`;
        }
      } catch {
        return `Server error (${response.status} ${response.statusText})`;
      }
    };

    try {
      // Run both summary and quiz generation in parallel
      const summaryPromise = fetch(`${apiBaseUrl}/summarize`, {
        method: 'POST',
        body: formData,
      });

      const quizPromise = fetch(`${apiBaseUrl}/generate-quiz`, {
        method: 'POST',
        body: formData,
      });

      const [summaryResponse, quizResponse] = await Promise.all([summaryPromise, quizPromise]);

      if (!summaryResponse.ok) {
        const errMsg = await getErrorMessage(summaryResponse);
        throw new Error(`Summary: ${errMsg}`);
      }

      if (!quizResponse.ok) {
        const errMsg = await getErrorMessage(quizResponse);
        throw new Error(`Quiz: ${errMsg}`);
      }

      const summaryData = await summaryResponse.json();
      const quizData = await quizResponse.json();

      setSummary(summaryData.summary);
      setQuiz(quizData.quiz);
      setActiveTab('summary');
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setSummary('');
    setQuiz(null);
    setError('');
    setActiveTab('summary');
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setQuizFinished(false);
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
            Upload notes or textbooks in PDF format to get comprehensive, AI-powered summaries and quizzes in seconds.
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
                ⚡ Generate Smart Summary & Quiz
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center space-y-6">
              <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin"></div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-semibold text-slate-200">Reading your document...</h3>
                <p className="text-slate-400 text-sm animate-pulse">Gemini is extracting details, synthesizing summary, and crafting quiz questions</p>
              </div>
            </div>
          )}

          {/* Results State (Summary & Quiz) */}
          {summary && (
            <div className="space-y-6">
              {/* Header inside results */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-200 truncate max-w-md">{file?.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Summary & Interactive Quiz ready</p>
                </div>
                <div className="flex gap-2">
                  {activeTab === 'summary' && (
                    <button
                      onClick={copyToClipboard}
                      className="p-2 px-4 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white transition-colors duration-200 cursor-pointer text-sm font-semibold flex items-center gap-1.5"
                    >
                      📋 Copy Summary
                    </button>
                  )}
                  <button
                    onClick={handleReset}
                    className="p-2 px-4 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white transition-colors duration-200 cursor-pointer text-sm font-semibold flex items-center gap-1.5"
                  >
                    🔄 Reset
                  </button>
                </div>
              </div>

              {/* Tab Selector */}
              <div className="flex border-b border-slate-800/80 gap-6">
                <button
                  onClick={() => setActiveTab('summary')}
                  className={`pb-3 text-sm font-bold tracking-wide transition-all border-b-2 uppercase ${
                    activeTab === 'summary'
                      ? 'border-indigo-500 text-indigo-400'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  📝 Summary
                </button>
                <button
                  onClick={() => setActiveTab('quiz')}
                  className={`pb-3 text-sm font-bold tracking-wide transition-all border-b-2 uppercase ${
                    activeTab === 'quiz'
                      ? 'border-indigo-500 text-indigo-400'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  🧠 Interactive Quiz
                </button>
              </div>

              {/* Tab Contents */}
              {activeTab === 'summary' && (
                <div className="bg-slate-950/50 border border-slate-800/80 rounded-2xl p-6 max-h-[500px] overflow-y-auto custom-scrollbar animate-fade-in">
                  <div className="whitespace-pre-wrap text-slate-300 leading-relaxed text-sm md:text-base font-normal">
                    {summary}
                  </div>
                </div>
              )}

              {activeTab === 'quiz' && (
                <div className="space-y-6 animate-fade-in">
                  {!quiz || quiz.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">
                      Generating quiz questions...
                    </div>
                  ) : quizFinished ? (
                    /* Scorecard Screen */
                    <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-8 text-center space-y-6">
                      <div className="space-y-2">
                        <div className="text-5xl">🏆</div>
                        <h4 className="text-2xl font-bold">Quiz Completed!</h4>
                        <p className="text-slate-400 text-sm">Review your results below</p>
                      </div>
                      
                      {/* Score Circle */}
                      <div className="w-32 h-32 mx-auto bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-full flex flex-col items-center justify-center shadow-lg shadow-indigo-500/20">
                        <span className="text-3xl font-extrabold">
                          {Object.keys(selectedAnswers).reduce((acc, qIdx) => {
                            return acc + (selectedAnswers[qIdx] === quiz[qIdx].answer ? 1 : 0);
                          }, 0)}
                        </span>
                        <span className="text-xs font-semibold uppercase opacity-85">out of {quiz.length}</span>
                      </div>

                      {/* Review List */}
                      <div className="text-left space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                        {quiz.map((q, idx) => {
                          const isCorrect = selectedAnswers[idx] === q.answer;
                          return (
                            <div key={idx} className={`p-4 rounded-xl border ${isCorrect ? 'bg-emerald-950/20 border-emerald-900/50' : 'bg-rose-950/20 border-rose-900/50'}`}>
                              <p className="font-semibold text-sm text-slate-200">{idx + 1}. {q.question}</p>
                              <p className="text-xs mt-2 text-slate-400">
                                <span className="font-medium text-slate-300">Your Answer:</span> {q.options[selectedAnswers[idx]]} 
                                {isCorrect ? ' ✅' : ` ❌ (Correct: ${q.options[q.answer]})`}
                              </p>
                              <p className="text-xs mt-1 text-slate-400 italic font-light"><span className="font-medium text-slate-300">Why:</span> {q.explanation}</p>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        onClick={() => {
                          setSelectedAnswers({});
                          setCurrentQuestionIndex(0);
                          setQuizFinished(false);
                        }}
                        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white text-sm font-semibold transition-colors duration-200 cursor-pointer shadow-lg shadow-indigo-600/10"
                      >
                        Try Again
                      </button>
                    </div>
                  ) : (
                    /* Question Screen */
                    <div className="space-y-6">
                      {/* Progress bar */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider">
                          <span>Question {currentQuestionIndex + 1} of {quiz.length}</span>
                          <span>{Math.round(((currentQuestionIndex + 1) / quiz.length) * 100)}% Complete</span>
                        </div>
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-300"
                            style={{ width: `${((currentQuestionIndex + 1) / quiz.length) * 100}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Question box */}
                      <div className="bg-slate-950/30 border border-slate-800 rounded-2xl p-6">
                        <h4 className="text-lg font-semibold text-slate-100 leading-snug">
                          {quiz[currentQuestionIndex].question}
                        </h4>
                      </div>

                      {/* Options Grid */}
                      <div className="grid grid-cols-1 gap-3">
                        {quiz[currentQuestionIndex].options.map((option, idx) => {
                          const isSelected = selectedAnswers[currentQuestionIndex] === idx;
                          const hasAnswered = selectedAnswers[currentQuestionIndex] !== undefined;
                          const isCorrectOption = quiz[currentQuestionIndex].answer === idx;

                          let optionStyle = "border-slate-800 hover:border-slate-700 bg-slate-950/20 text-slate-300 hover:bg-slate-950/40";
                          if (hasAnswered) {
                            if (isCorrectOption) {
                              optionStyle = "bg-emerald-950/40 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-950/10";
                            } else if (isSelected) {
                              optionStyle = "bg-rose-950/40 border-rose-500 text-rose-300 shadow-md shadow-rose-950/10";
                            } else {
                              optionStyle = "border-slate-900 bg-slate-950/5 text-slate-600 opacity-60";
                            }
                          }

                          return (
                            <button
                              key={idx}
                              disabled={hasAnswered}
                              onClick={() => setSelectedAnswers({ ...selectedAnswers, [currentQuestionIndex]: idx })}
                              className={`w-full text-left p-4 rounded-xl border text-sm font-medium transition-all duration-200 flex items-center justify-between ${optionStyle} ${!hasAnswered ? 'cursor-pointer active:scale-[0.995]' : 'cursor-default'}`}
                            >
                              <span>{option}</span>
                              {hasAnswered && isCorrectOption && <span className="text-emerald-400">✓</span>}
                              {hasAnswered && isSelected && !isCorrectOption && <span className="text-rose-400">✗</span>}
                            </button>
                          );
                        })}
                      </div>

                      {/* Explanation & Navigation */}
                      {selectedAnswers[currentQuestionIndex] !== undefined && (
                        <div className="space-y-4 animate-fade-in">
                          <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-4">
                            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider block mb-1">Explanation</span>
                            <p className="text-sm text-slate-300 font-light leading-relaxed">
                              {quiz[currentQuestionIndex].explanation}
                            </p>
                          </div>

                          <div className="flex justify-end">
                            {currentQuestionIndex < quiz.length - 1 ? (
                              <button
                                onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all duration-300 flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/10 active:scale-95"
                              >
                                Next Question ➔
                              </button>
                            ) : (
                              <button
                                onClick={() => setQuizFinished(true)}
                                className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-xl transition-all duration-300 flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/10 active:scale-95"
                              >
                                View Results 🏆
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;