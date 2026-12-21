import { useEffect, useRef, useState } from "react";
import { supabase } from "./lib/supabase";
import Auth from "./components/auth/Auth";
import Markdown from "./components/Markdown";
import "./App.css";

/* =========================
   Inline icons (no extra deps)
========================= */

const Icon = {
  plus: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  sidebar: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M9 4v16" />
    </svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h10" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  chat: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l.9-5.4A8 8 0 1 1 21 12z" />
    </svg>
  ),
  logout: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
    </svg>
  ),
  send: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  ),
  arrowDown: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M19 12l-7 7-7-7" />
    </svg>
  ),
  spark: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
      <path d="M12 2l2.2 6.3L20.5 10.5l-6.3 2.2L12 19l-2.2-6.3L3.5 10.5l6.3-2.2z" />
    </svg>
  ),
};

const SUGGESTIONS = [
  {
    title: "Explain FastAPI",
    subtitle: "How it works and when to use it",
    prompt: "Explain how FastAPI works",
  },
  {
    title: "Write Python code",
    subtitle: "Help me write a Python function",
    prompt: "Help me write a Python function",
  },
  {
    title: "Explain MVC",
    subtitle: "What is MVC architecture?",
    prompt: "What is MVC architecture?",
  },
  {
    title: "Debug my code",
    subtitle: "Find and fix errors step by step",
    prompt: "Help me debug my code step by step",
  },
];

function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  // UI only
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  const warmUpBackend = async () => {
    try {
      await fetch("https://lexia-api-v2.onrender.com/health");
      console.log("LEXIA backend warm-up request completed.");
    } catch (error) {
      console.error("LEXIA backend warm-up failed:", error);
    }
  };

  useEffect(() => {
    warmUpBackend();
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Auto-scroll to newest message
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, loading]);

  // Auto-grow the textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [question]);

  // Close mobile menu with Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  if (authLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-logo">L</div>
        <div className="loading-bar">
          <span></span>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }

  const askAI = async () => {
    if (!question.trim() || loading) return;

    const userMessage = question.trim();

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: userMessage,
      },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await fetch(
        "https://lexia-api-v2.onrender.com/ask",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userQuestion: userMessage,
          }),
        }
      );

      const data = await response.json();

      console.log("AI RESPONSE:", data.answer);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.answer,
          provider: data.provider,
        },
      ]);
    } catch (error) {
      console.error("LEXIA request failed:", error);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            "Sorry, I couldn't reach the server. Please check your connection and try again.",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setQuestion("");
    setMobileMenuOpen(false);
    textareaRef.current?.focus();
  };

  const applySuggestion = (prompt) => {
    setQuestion(prompt);
    textareaRef.current?.focus();
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollButton(distance > 200);
  };

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  const email = session?.user?.email || "User";
  const firstUserMessage = messages.find((m) => m.role === "user");

  return (
    <div
      className={`app ${
        sidebarOpen ? "sidebar-open" : "sidebar-closed"
      } ${mobileMenuOpen ? "mobile-menu-open" : ""}`}
    >
      {/* Mobile backdrop */}
      <button
        className="mobile-backdrop"
        aria-label="Close navigation menu"
        tabIndex={mobileMenuOpen ? 0 : -1}
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside className="sidebar" aria-label="Sidebar">
        <div className="sidebar-top">
          <div className="sidebar-logo">
            <div className="logo-icon">L</div>
            <span className="logo-text">LEXIA</span>
          </div>

          <button
            className="icon-button sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            {Icon.sidebar}
          </button>

          <button
            className="icon-button sidebar-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            {Icon.close}
          </button>
        </div>

        <div className="sidebar-content">
          <button
            className="new-chat-button"
            onClick={startNewChat}
            title="New chat"
          >
            <span className="new-chat-icon">{Icon.plus}</span>
            <span className="label">New chat</span>
          </button>

          <div className="sidebar-section">
            <div className="sidebar-section-title">Recent</div>

            {messages.length > 0 ? (
              <button
                className="history-item active"
                onClick={() => setMobileMenuOpen(false)}
              >
                <span className="history-icon">{Icon.chat}</span>
                <span className="history-text">
                  {firstUserMessage?.content || "Current conversation"}
                </span>
              </button>
            ) : (
              <div className="empty-history">No recent chats</div>
            )}
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-user" title={email}>
            <div className="user-avatar">
              {email.charAt(0).toUpperCase()}
            </div>

            <div className="user-info">
              <span className="user-name">{email}</span>
              <span className="user-status">Signed in</span>
            </div>

            <button
              className="icon-button sign-out-button"
              title="Sign out"
              aria-label="Sign out"
              onClick={async () => {
                await supabase.auth.signOut();
              }}
            >
              {Icon.logout}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Application */}
      <div className="main-area">
        {/* Header */}
        <header className="top-bar">
          <button
            className="icon-button mobile-menu-button"
            aria-label="Open menu"
            onClick={() => setMobileMenuOpen(true)}
          >
            {Icon.menu}
          </button>

          <div className="top-title">
            <span className="top-brand">LEXIA</span>
            <span className="top-badge">AI</span>
          </div>

          <div className="top-actions">
            <div className="top-status">
              <span className="status-dot"></span>
              <span>Online</span>
            </div>

            <button
              className="icon-button mobile-new-chat"
              aria-label="New chat"
              onClick={startNewChat}
            >
              {Icon.plus}
            </button>
          </div>
        </header>

        {/* Chat */}
        <main
          className="chat-scroll"
          ref={scrollRef}
          onScroll={handleScroll}
        >
          <div className="chat-container">
            {messages.length === 0 && (
              <div className="welcome">
                <div className="welcome-icon">{Icon.spark}</div>

                <h1>
                  How can I <span className="gradient-text">help</span> you
                  today?
                </h1>

                <p>Ask LEXIA anything: code, concepts, or ideas.</p>

                <div className="suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s.title}
                      className="suggestion-card"
                      onClick={() => applySuggestion(s.prompt)}
                    >
                      <span className="suggestion-title">{s.title}</span>
                      <span className="suggestion-subtitle">
                        {s.subtitle}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Messages */}
            {messages.map((message, index) => (
              <div
                key={index}
                className={`message ${message.role} ${
                  message.isError ? "error" : ""
                }`}
              >
                {message.role === "assistant" && (
                  <div className="avatar">L</div>
                )}

                <div className="message-content">
                  {message.role === "assistant" ? (
                    <Markdown>{message.content}</Markdown>
                  ) : (
                    <p>{message.content}</p>
                  )}

                  {message.provider && (
                    <div className="provider">
                      <span className="provider-dot"></span>
                      {message.provider}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Loading */}
            {loading && (
              <div className="message assistant">
                <div className="avatar thinking">L</div>

                <div className="message-content">
                  <div className="typing" aria-label="LEXIA is typing">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Input */}
        <div className="input-wrapper">
          {showScrollButton && (
            <button
              className="scroll-bottom"
              onClick={scrollToBottom}
              aria-label="Scroll to latest message"
            >
              {Icon.arrowDown}
            </button>
          )}

          <div className="input-box">
            <textarea
              ref={textareaRef}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  askAI();
                }
              }}
              placeholder="Message LEXIA..."
              rows="1"
              aria-label="Message LEXIA"
            />

            <button
              className="send-button"
              onClick={askAI}
              disabled={!question.trim() || loading}
              aria-label="Send message"
            >
              {Icon.send}
            </button>
          </div>

          <p className="disclaimer">
            LEXIA can make mistakes. Check important information.
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;
