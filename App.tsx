import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { reviewCode, Issue, ReviewResponse } from './services/geminiService';
import { LANGUAGES, PLACEHOLDER_CODE } from './constants';
import Editor from 'react-simple-code-editor';
import Prism from 'prismjs';


// --- Helper & UI Components ---

const SparklesIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z" />
  </svg>
);

const LoaderIcon: React.FC = () => (
  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

const Header: React.FC = () => (
    <header className="p-4 border-b border-slate-700/50">
      <div className="container mx-auto flex items-center justify-center gap-3">
        <SparklesIcon className="w-8 h-8 text-sky-400" />
        <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-cyan-300">
          Gemini Code Reviewer
        </h1>
      </div>
    </header>
);


const ReviewSummary: React.FC<{ summary: string }> = ({ summary }) => (
    <div className="bg-slate-800/50 rounded-lg p-4 mb-4 border border-slate-700">
        <h2 className="text-lg font-bold text-slate-200 mb-2">Review Summary</h2>
        <p className="text-slate-300 whitespace-pre-wrap">{summary}</p>
    </div>
);

const ErrorDisplay: React.FC<{ error: string }> = ({ error }) => (
    <div className="p-6 bg-red-900/30 border border-red-500/50 rounded-lg text-red-300 mb-4">
      <h3 className="font-bold text-lg mb-2">An Error Occurred</h3>
      <p>{error}</p>
    </div>
);

const CodeEditor: React.FC<{
  code: string;
  setCode: (code: string) => void;
  language: string;
  issues: Issue[];
}> = ({ code, setCode, language, issues }) => {
  const editorRef = useRef<any>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  
  const issuesMap = useMemo(() => {
    return new Map(issues.map(issue => [issue.lineNumber, issue]));
  }, [issues]);

  useEffect(() => {
    const editor = editorRef.current?._input;
    const lineNumbers = lineNumbersRef.current;
    if (editor && lineNumbers) {
      const syncScroll = () => {
        lineNumbers.scrollTop = editor.scrollTop;
      };
      editor.addEventListener('scroll', syncScroll);
      return () => editor.removeEventListener('scroll', syncScroll);
    }
  }, []);

  const lines = useMemo(() => code.split('\n'), [code]);
  const prismLanguage = language === 'html' ? 'markup' : language;

  const highlightWithIssues = (codeToHighlight: string) => {
    if (!Prism.languages[prismLanguage]) {
      return codeToHighlight;
    }
    const codeLines = codeToHighlight.split('\n');

    return codeLines.map((line, i) => {
      const lineNumber = i + 1;
      const issue = issuesMap.get(lineNumber);
      
      const highlightedLine = Prism.highlight(line, Prism.languages[prismLanguage], prismLanguage);
      
      if (issue) {
        const suggestionBox = `
        <div class="suggestion-box" role="alert" aria-labelledby="suggestion-title-${lineNumber}">
          <strong id="suggestion-title-${lineNumber}" class="suggestion-title">${issue.error}</strong>
          <p class="suggestion-explanation">${issue.explanation}</p>
          <div class="suggestion-code-wrapper">
            <span class="suggestion-label">Suggested Code:</span>
            <pre class="suggestion-code"><code>${Prism.highlight(issue.suggestion, Prism.languages[prismLanguage], prismLanguage)}</code></pre>
          </div>
        </div>`;

        return `<span class="line-highlight" aria-describedby="suggestion-title-${lineNumber}">${highlightedLine}</span>${suggestionBox}`;
      }
      return highlightedLine;
    }).join('\n');
  };

  return (
    <div className="relative bg-slate-950 border border-slate-700 rounded-lg focus-within:ring-2 focus-within:ring-sky-500 overflow-hidden min-h-96 resize-y">
      <div
        ref={lineNumbersRef}
        aria-hidden="true"
        className="absolute left-0 top-0 bottom-0 w-12 pt-4 text-right text-slate-600 select-none overflow-y-hidden"
        style={{ fontFamily: '"Fira code", "Fira Mono", monospace', fontSize: 14, lineHeight: '24px' }}
      >
        {lines.map((_, i) => (
           <div key={i} className={`pr-3 ${issuesMap.has(i + 1) ? 'text-yellow-400/50 font-bold' : ''}`}>{i + 1}</div>
        ))}
      </div>
      <Editor
        ref={editorRef}
        value={code}
        onValueChange={setCode}
        highlight={highlightWithIssues}
        padding={{ top: 16, right: 16, bottom: 16, left: 56 }}
        textareaId="code-textarea"
        className="code-editor-wrapper"
        style={{
          fontFamily: '"Fira code", "Fira Mono", monospace',
          fontSize: 14,
          lineHeight: '24px',
          backgroundColor: 'transparent',
          color: '#cbd5e1',
        }}
      />
       <style>{`
          .code-editor-wrapper .token.comment,
          .code-editor-wrapper .token.prolog,
          .code-editor-wrapper .token.doctype,
          .code-editor-wrapper .token.cdata {
            color: #6a9955;
          }
          .line-highlight {
            background-color: rgba(239, 68, 68, 0.1);
            display: block;
            margin: 0 -16px 0 -56px;
            padding: 0 16px 0 56px;
            border-left: 3px solid #ef4444;
          }
          .suggestion-box {
            background-color: #1e293b;
            border: 1px solid #334155;
            border-left: 3px solid #f59e0b;
            padding: 12px 16px;
            margin: 8px 0;
            border-radius: 4px;
            white-space: normal;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 14px;
            line-height: 1.5;
            color: #cbd5e1;
          }
          .suggestion-title {
            color: #f59e0b;
            font-weight: bold;
            display: block;
            margin-bottom: 4px;
          }
          .suggestion-explanation {
             margin-bottom: 8px;
             color: #94a3b8;
          }
          .suggestion-code-wrapper {
            background-color: #0f172a;
            border-radius: 4px;
            padding: 8px 12px;
          }
          .suggestion-label {
            font-size: 12px;
            color: #64748b;
            margin-bottom: 4px;
            display: block;
          }
          .suggestion-code {
            margin: 0 !important;
            padding: 0 !important;
            background-color: transparent !important;
            white-space: pre-wrap;
            word-break: break-all;
          }
          .suggestion-code code {
            font-family: "Fira code", "Fira Mono", monospace;
            font-size: 13px;
          }
        `}</style>
    </div>
  );
};


// --- Main Application Component ---

const App: React.FC = () => {
  const [code, setCode] = useState<string>(PLACEHOLDER_CODE);
  const [language, setLanguage] = useState<string>(LANGUAGES[0].value);
  const [review, setReview] = useState<ReviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleReview = useCallback(async () => {
    if (!code) {
      setError("Please enter some code to review.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setReview(null);

    try {
      const result = await reviewCode(code, language);
      setReview(result);
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError("An unknown error occurred.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [code, language]);

  return (
    <div className="bg-slate-900 text-slate-200 min-h-screen font-sans">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-grow">
                  <label htmlFor="language-select" className="block text-sm font-medium text-slate-400 mb-2">
                  Language
                  </label>
                  <select
                      id="language-select"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  >
                      {LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                          {lang.label}
                      </option>
                      ))}
                  </select>
              </div>
                <div className="self-end w-full sm:w-auto">
                  <button
                      onClick={handleReview}
                      disabled={isLoading}
                      className="w-full inline-flex items-center justify-center gap-2 px-6 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-70 transition-colors duration-200"
                  >
                      {isLoading ? <LoaderIcon /> : <SparklesIcon className="w-5 h-5" />}
                      <span>{isLoading ? 'Reviewing...' : 'Review Code'}</span>
                  </button>
                </div>
          </div>

          {error && <ErrorDisplay error={error} />}
          {isLoading && (
              <div className="flex items-center justify-center p-6 bg-slate-800/50 rounded-lg">
                <LoaderIcon />
                <p className="ml-4 text-slate-400">Gemini is reviewing your code...</p>
              </div>
            )}
          {review && <ReviewSummary summary={review.summary} />}
          
          <div>
              <label htmlFor="code-textarea" className="block text-sm font-medium text-slate-400 mb-2">
                  Code to Review
              </label>
              <CodeEditor code={code} setCode={setCode} language={language} issues={review?.issues || []} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
