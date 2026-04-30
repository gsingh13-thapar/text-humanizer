import React, { useState, useEffect } from "react";
import axios from "axios";
import { 
  Wand2, 
  Sparkles, 
  Copy, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  FileText,
  RefreshCcw
} from "lucide-react";
import "./App.css";

const WORD_LIMIT = 2000;

function App() {
  const [inputText, setInputText] = useState("");
  const [outputVersions, setOutputVersions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [copiedIndex, setCopiedIndex] = useState(null);

  // Update word count whenever text changes
  useEffect(() => {
    const words = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;
    setWordCount(words);
  }, [inputText]);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3000);
  };

  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    showToast("Copied to clipboard!");
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleHumanize = async () => {
    if (!inputText.trim()) {
      showToast("Please enter some text first.", "error");
      return;
    }

    if (wordCount > WORD_LIMIT) {
      showToast(`Text exceeds the ${WORD_LIMIT} word limit.`, "error");
      return;
    }

    setLoading(true);
    setOutputVersions([]);

    try {
      // The backend runs on 127.0.0.1:5000, ensure it's up and running
      const res = await axios.post("http://127.0.0.1:5000/humanize", {
        text: inputText,
      });

      // The python backend returns: {"original": text, "versions": result}
      if (res.data && res.data.versions) {
        setOutputVersions(res.data.versions);
        showToast("Text humanized successfully!");
      } else {
        throw new Error("Invalid response format");
      }
    } catch (err) {
      console.error(err);
      showToast(
        err.response?.data?.error || "Error connecting to backend. Is the Flask server running?",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const isOverLimit = wordCount > WORD_LIMIT;

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="title-container">
          <Wand2 size={40} className="title-icon" />
          <h1 className="title">AI Humanizer</h1>
        </div>
        <p className="subtitle">
          Transform your AI-generated text into natural, human-like writing instantly. 
          Bypass AI detectors with our advanced rewriting engine.
        </p>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {/* Left Panel - Input */}
        <div className="panel input-panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <FileText size={20} className="text-accent" />
              Original Text
            </h2>
          </div>
          
          <div className="textarea-container">
            <textarea
              placeholder="Paste your AI-generated text here... (e.g. from ChatGPT, Claude, etc.)"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="stats-bar">
            <div className={`word-count ${isOverLimit ? 'limit-reached' : ''}`}>
              {isOverLimit && <AlertCircle size={16} />}
              <span>{wordCount} / {WORD_LIMIT} words</span>
            </div>
            {wordCount > 0 && (
              <button 
                className="copy-btn" 
                onClick={() => setInputText("")}
                disabled={loading}
                title="Clear text"
              >
                <RefreshCcw size={16} /> Clear
              </button>
            )}
          </div>

          <button 
            className={`action-btn ${loading ? 'loading' : ''}`}
            onClick={handleHumanize}
            disabled={loading || !inputText.trim() || isOverLimit}
          >
            {loading ? (
              <>
                <Loader2 size={20} className="spinner" />
                Humanizing...
              </>
            ) : (
              <>
                <Sparkles size={20} />
                Humanize Text
              </>
            )}
          </button>
        </div>

        {/* Right Panel - Output */}
        <div className="panel output-panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Sparkles size={20} style={{ color: "var(--accent-primary)" }} />
              Humanized Results
            </h2>
          </div>

          {outputVersions.length > 0 ? (
            <div className="versions-container">
              {outputVersions.map((version, index) => (
                <div 
                  key={index} 
                  className="version-card"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="version-header">
                    <span className="version-badge">Version {index + 1}</span>
                    <button 
                      className={`copy-btn ${copiedIndex === index ? 'copied' : ''}`}
                      onClick={() => handleCopy(version, index)}
                      title="Copy to clipboard"
                    >
                      {copiedIndex === index ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                      {copiedIndex === index ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="version-text">
                    {version}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              {loading ? (
                <>
                  <div className="spinner">
                    <Loader2 size={48} color="var(--accent-primary)" />
                  </div>
                  <p>Applying the human touch to your text...</p>
                </>
              ) : (
                <>
                  <Wand2 size={48} className="empty-icon" />
                  <p>Your humanized variations will appear here.</p>
                </>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Toast Notification */}
      <div className={`toast ${toast.show ? 'show' : ''} ${toast.type === 'error' ? 'toast-error' : ''}`}>
        {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
        {toast.message}
      </div>
    </div>
  );
}

export default App;