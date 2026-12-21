import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { nightOwl } from "react-syntax-highlighter/dist/esm/styles/prism";
import "./Markdown.css";

/* =========================
   Language labels + colors
========================= */

const LANGUAGES = {
  js: ["JavaScript", "#f7df1e"],
  javascript: ["JavaScript", "#f7df1e"],
  jsx: ["JSX", "#61dafb"],
  ts: ["TypeScript", "#3178c6"],
  typescript: ["TypeScript", "#3178c6"],
  tsx: ["TSX", "#3178c6"],
  py: ["Python", "#3b82f6"],
  python: ["Python", "#3b82f6"],
  java: ["Java", "#f89820"],
  c: ["C", "#a8b9cc"],
  cpp: ["C++", "#659ad2"],
  "c++": ["C++", "#659ad2"],
  csharp: ["C#", "#9b4f96"],
  cs: ["C#", "#9b4f96"],
  go: ["Go", "#00add8"],
  rust: ["Rust", "#dea584"],
  php: ["PHP", "#8892bf"],
  ruby: ["Ruby", "#cc342d"],
  kotlin: ["Kotlin", "#a97bff"],
  swift: ["Swift", "#f05138"],
  dart: ["Dart", "#0175c2"],
  html: ["HTML", "#e34c26"],
  css: ["CSS", "#2965f1"],
  scss: ["SCSS", "#cd6799"],
  json: ["JSON", "#facc15"],
  yaml: ["YAML", "#cb171e"],
  yml: ["YAML", "#cb171e"],
  xml: ["XML", "#0060ac"],
  sql: ["SQL", "#e38c00"],
  bash: ["Bash", "#4eaa25"],
  sh: ["Shell", "#4eaa25"],
  shell: ["Shell", "#4eaa25"],
  zsh: ["Shell", "#4eaa25"],
  powershell: ["PowerShell", "#5391fe"],
  dockerfile: ["Dockerfile", "#2496ed"],
  docker: ["Dockerfile", "#2496ed"],
  markdown: ["Markdown", "#94a0b8"],
  md: ["Markdown", "#94a0b8"],
  text: ["Plain text", "#94a0b8"],
  plaintext: ["Plain text", "#94a0b8"],
};

function languageInfo(lang) {
  const key = (lang || "text").toLowerCase();
  const [label, color] = LANGUAGES[key] || [lang, "#60a5fa"];
  return { label, color };
}

/* =========================
   Icons
========================= */

const CopyIcon = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
  </svg>
);

const CheckIcon = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12l5 5L20 7" />
  </svg>
);

const WrapIcon = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6h18M3 12h15a3 3 0 0 1 0 6h-4M3 18h7" />
    <path d="M16 16l-2 2 2 2" />
  </svg>
);

const CALLOUT_ICONS = {
  note: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  ),
  tip: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z" />
    </svg>
  ),
  important: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l.9-5.4A8 8 0 1 1 21 12zM12 8v4M12 15h.01" />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01" />
    </svg>
  ),
  caution: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.9 2h8.2L22 7.9v8.2L16.1 22H7.9L2 16.1V7.9zM12 8v4M12 16h.01" />
    </svg>
  ),
};

/* =========================
   rehype plugin: GitHub-style callouts
   > [!NOTE] / [!TIP] / [!IMPORTANT] / [!WARNING] / [!CAUTION]
========================= */

const CALLOUT_RE = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i;

function rehypeCallouts() {
  const visit = (node) => {
    if (node.type === "element" && node.tagName === "blockquote") {
      const firstP = node.children.find(
        (c) => c.type === "element" && c.tagName === "p"
      );
      const firstText = firstP?.children?.[0];

      if (firstText?.type === "text") {
        const match = CALLOUT_RE.exec(firstText.value);

        if (match) {
          firstText.value = firstText.value.slice(match[0].length);
          node.properties = {
            ...node.properties,
            dataCallout: match[1].toLowerCase(),
          };
        }
      }
    }

    node.children?.forEach(visit);
  };

  return (tree) => visit(tree);
}

/* =========================
   Code block
========================= */

const COLLAPSE_AFTER = 28;

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const { label, color } = languageInfo(language);
  const lineCount = code.split("\n").length;
  const collapsible = lineCount > COLLAPSE_AFTER;
  const collapsed = collapsible && !expanded;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className={`md-code ${collapsed ? "is-collapsed" : ""}`}>
      <div className="md-code-header">
        <div className="md-code-lang">
          <span className="md-code-dot" style={{ background: color }} />
          <span>{label}</span>
          <span className="md-code-lines">
            {lineCount} {lineCount === 1 ? "line" : "lines"}
          </span>
        </div>

        <div className="md-code-actions">
          <button
            type="button"
            className={wrap ? "active" : ""}
            onClick={() => setWrap(!wrap)}
            title="Toggle line wrap"
            aria-label="Toggle line wrap"
          >
            {WrapIcon}
          </button>

          <button
            type="button"
            className={copied ? "copied" : ""}
            onClick={handleCopy}
          >
            {copied ? CheckIcon : CopyIcon}
            <span>{copied ? "Copied!" : "Copy"}</span>
          </button>
        </div>
      </div>

      <div className="md-code-body">
        <SyntaxHighlighter
          style={nightOwl}
          language={(language || "text").toLowerCase()}
          PreTag="pre"
          showLineNumbers={lineCount > 3}
          wrapLongLines={wrap}
          lineNumberStyle={{
            minWidth: "2.4em",
            paddingRight: "1.2em",
            color: "#3d4b66",
            textAlign: "right",
            userSelect: "none",
            fontStyle: "normal",
          }}
          customStyle={{
            margin: 0,
            padding: "16px 16px 16px 12px",
            background: "transparent",
            fontSize: "13.5px",
            lineHeight: 1.65,
          }}
          codeTagProps={{
            style: {
              fontFamily: "var(--mono)",
              whiteSpace: wrap ? "pre-wrap" : "pre",
            },
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>

      {collapsible && (
        <button
          type="button"
          className="md-code-expand"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : `Show all ${lineCount} lines`}
        </button>
      )}
    </div>
  );
}

/* =========================
   Markdown component map
========================= */

const components = {
  pre({ children }) {
    return <>{children}</>;
  },

  code({ className, children, node, ...props }) {
    const match = /language-([\w+#-]+)/.exec(className || "");
    const raw = String(children);

    // Fenced block: has a language OR spans multiple lines
    const isBlock =
      match ||
      raw.includes("\n") ||
      node?.position?.start?.line !== node?.position?.end?.line;

    if (!isBlock) {
      return (
        <code className="md-inline-code" {...props}>
          {children}
        </code>
      );
    }

    return (
      <CodeBlock
        language={match ? match[1] : "text"}
        code={raw.replace(/\n$/, "")}
      />
    );
  },

  table({ children }) {
    return (
      <div className="md-table-wrap">
        <table className="md-table">{children}</table>
      </div>
    );
  },

  blockquote({ node, children }) {
    const type = node?.properties?.dataCallout;

    if (type) {
      return (
        <div className={`md-callout md-callout-${type}`} role="note">
          <div className="md-callout-title">
            {CALLOUT_ICONS[type]}
            <span>{type}</span>
          </div>
          <div className="md-callout-body">{children}</div>
        </div>
      );
    }

    return <blockquote className="md-quote">{children}</blockquote>;
  },

  a({ children, href }) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  },

  img({ src, alt }) {
    return (
      <figure className="md-figure">
        <img src={src} alt={alt || ""} loading="lazy" />
        {alt && <figcaption>{alt}</figcaption>}
      </figure>
    );
  },

  input({ type, checked }) {
    if (type === "checkbox") {
      return (
        <span
          className={`md-check ${checked ? "checked" : ""}`}
          aria-checked={checked}
          role="checkbox"
        >
          {checked ? CheckIcon : null}
        </span>
      );
    }
    return <input type={type} />;
  },
};

function Markdown({ children }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeCallouts]}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

export default Markdown;
