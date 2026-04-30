"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  MessageCircle,
  X,
  Send,
  Bot,
  User,
  ExternalLink,
  Loader2,
  Phone,
  Layers,
  CheckCircle2,
  Trash2,
} from "lucide-react";

// ============================================
// Hitech Steel Industries — Color Config
// ============================================

const COLORS = {
  red: "#E30613",
  redDark: "#A8040E",
  redDim: "rgba(227,6,19,0.12)",
  navy: "#003087",
  gold: "#D4A017",
  bg: "#F0F2F5",
  surface: "#FFFFFF",
  border: "#E2E6EA",
  text: "#1A1D23",
  muted: "#6B7280",
  light: "#F8F9FC",
};

// ============================================
// FULL PRODUCT MENU — aligned with knowledge-base.ts
// ============================================

const PRODUCT_MENU = [
  {
    name: "Chain Link Fencing",
    products: [
      "Chain Link Fence",
      "Galvanized Chain Link Fence",
      "Chain Link Fence Fabric",
      "Chain Link Fence Posts",
      "Chain Link Fence Accessories",
      "HDPE Fabric Screen",
      "Powder Coated Chain Link Fence",
      "PVC-Coated Chain Link Fence",
    ],
  },
  {
    name: "Welded Mesh Fences",
    products: [
      "Welded Mesh Fence 3D50",
      "Welded Mesh Fence 3D38",
      "Welded Mesh Fence 3D Extra",
      "Welded Mesh Fence 2D656",
      "Welded Mesh Fence 2D868",
      "Welded Mesh Fence 2D868 Plus",
      "Welded Mesh Secure 476",
      "Welded Mesh Secure 476 Double",
      "Security Mesh Fence",
      "Welded Mesh Fence Solutions",
      "Decorative Welded Mesh Fence",
    ],
  },
  {
    name: "High-Security Fences",
    products: [
      "Anti Climb Fence",
      "Anti-Drone Fence",
      "Palisade Fencing",
      "Spike Fence",
    ],
  },
  {
    name: "Decorative Fences",
    products: [
      "Ornamental Fence",
      "Bow Top Fencing",
      "Decorative Fence",
      "Decorative Welded Mesh Fence",
    ],
  },
  {
    name: "Temporary Fencing",
    products: ["Temporary Fence", "Heras Fencing"],
  },
  {
    name: "Gates & Automation",
    products: [
      "Sliding Gates",
      "Swing Gates",
      "Temporary Gates",
      "Electric Gates",
    ],
  },
  {
    name: "Barriers",
    products: ["Crowd Barriers", "Jersey Barriers", "Guard Rails"],
  },
  {
    name: "Access Control",
    products: [
      "Parking Locks",
      "Hitech Barrier Solutions",
      "Safety Bollards",
    ],
  },
  {
    name: "Cable Tray Systems",
    products: [
      "Cable Tray System",
      "Perforated Cable Tray",
      "Trunking Cable Tray",
      "Ladder Cable Tray",
      "Wire Mesh Cable Tray",
    ],
  },
  {
    name: "Infrastructure",
    products: ["BIS Metal Pipe Accessories"],
  },
  {
    name: "Services",
    products: ["Powder Coating Services", "Laser Cutting Fabrication"],
  },
];

// ============================================
// Types
// ============================================

interface MessageAction {
  type: "category" | "product";
  label: string;
  payload: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  url?: string;
  sources?: string[];
  product?: string;
  actions?: MessageAction[];
  timestamp: Date;
}

interface ChatWidgetProps {
  title?: string;
  subtitle?: string;
  position?: "bottom-right" | "bottom-left";
  embedded?: boolean;
}

// ============================================
// Utilities
// ============================================

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createNewSessionId(): string {
  return `hitech_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "";
  const STORAGE_KEY = "hitech_chat_session_id";
  const TIMESTAMP_KEY = "hitech_chat_session_ts";
  const SESSION_MAX_AGE = 24 * 60 * 60 * 1000;
  const existingId = localStorage.getItem(STORAGE_KEY);
  const existingTs = localStorage.getItem(TIMESTAMP_KEY);
  if (existingId && existingTs) {
    const age = Date.now() - parseInt(existingTs, 10);
    if (age < SESSION_MAX_AGE) return existingId;
  }
  const newId = createNewSessionId();
  localStorage.setItem(STORAGE_KEY, newId);
  localStorage.setItem(TIMESTAMP_KEY, Date.now().toString());
  return newId;
}

function cleanUrl(url: string): string {
  return url.replace(/[,;:.!?]+$/, "");
}

function fmtTime(d?: Date): string {
  return (d || new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

// ============================================
// Markdown Message Renderer
// ============================================

interface MessageRendererProps {
  content: string;
}

function MessageRenderer({ content }: MessageRendererProps) {
  const processedContent = useMemo(() => {
    let text = content;
    text = text.replace(/^🔹\s*/gm, "- ");
    text = text.replace(/^✅\s*/gm, "- ✓ ");
    return text;
  }, [content]);

  return (
    <div className="hw-bubble-content break-words text-[13.5px] leading-[1.58]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children, ...props }) => {
            const cleanHref = href ? cleanUrl(href) : href;
            return (
              <a
                href={cleanHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#003087] hover:text-[#E30613] underline underline-offset-2 font-medium transition-colors break-all"
                {...props}
              >
                {children}
                <ExternalLink className="w-3 h-3 shrink-0 inline" />
              </a>
            );
          },
          p: ({ children }) => (
            <p className="my-[2px] leading-[1.58]">{children}</p>
          ),
          h1: ({ children }) => (
            <h1 className="text-base font-bold my-1 text-[#1A1D23]">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-[14.5px] font-bold my-1 text-[#1A1D23] border-b border-[#E2E6EA] pb-1">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-[13.5px] font-semibold my-0.5 text-[#E30613]">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-[13px] font-semibold my-0.5">{children}</h4>
          ),
          ul: ({ children }) => (
            <ul className="my-1 pl-[18px] list-disc space-y-[2px]">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-1 pl-[18px] list-decimal space-y-[2px]">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-[1.5] [&::marker]:text-[#E30613]">
              {children}
            </li>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-[#1A1D23]">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          code: ({ className, children, ...props }) => {
            const isBlock = className?.includes("language-");
            if (isBlock) {
              return (
                <code
                  className="text-xs font-mono text-[#E8EAF0]"
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code className="text-xs font-mono bg-[#F0F2F5] border border-[#E2E6EA] text-[#c0392b] px-1 py-0.5 rounded">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="bg-[#1E2029] text-[#E8EAF0] rounded-lg p-3 my-2 text-xs overflow-x-auto">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-3 border-[#E30613] pl-3 italic text-[#6B7280] my-2 bg-[rgba(227,6,19,0.06)] rounded-r-md py-1">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="border-[#E2E6EA] my-2" />,
          table: ({ children }) => (
            <div className="overflow-x-auto my-2">
              <table className="w-full border-collapse text-[12.5px]">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead>{children}</thead>
          ),
          tbody: ({ children }) => (
            <tbody>{children}</tbody>
          ),
          tr: ({ children }) => (
            <tr className="even:bg-[#F8F9FC]">{children}</tr>
          ),
          th: ({ children }) => (
            <th className="bg-[rgba(227,6,19,0.08)] text-[#1A1D23] px-2.5 py-1.5 text-left font-semibold border border-[#E2E6EA]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-2.5 py-1.5 border border-[#E2E6EA]">
              {children}
            </td>
          ),
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
}

// ============================================
// Welcome Card
// ============================================

function WelcomeCard() {
  return (
    <div className="flex flex-col items-center text-center px-2 pt-2 pb-1 animate-[hw-fade-up_0.35s_ease]">
      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#E30613] to-[#A8040E] flex items-center justify-center shadow-[0_4px_14px_rgba(227,6,19,0.30)] mb-2.5">
        <Bot className="w-6 h-6 text-white" />
      </div>
      <p className="text-[14px] font-semibold text-[#1A1D23] mb-1">
        Hitech Steel Assistant
      </p>
      <p className="text-[12px] text-[#6B7280] leading-[1.5] max-w-[260px]">
        Ask me about our fencing, gates, barriers, steel products, or get a recommendation.
      </p>
    </div>
  );
}

// ============================================
// Chat Widget Component
// ============================================

export default function ChatWidget({
  title = "Hitech AI Assistant",
  subtitle = "Online — replies instantly",
  position = "bottom-right",
  embedded = false,
}: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(embedded);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>("");
  const [escalated, setEscalated] = useState(false);

  // Lead capture state
  const [leadStep, setLeadStep] = useState<"name" | "email" | "phone" | "complete" | null>(null);
  const [leadData, setLeadData] = useState<{ name: string; email: string; phone: string }>({ name: "", email: "", phone: "" });
  const [leadSaving, setLeadSaving] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Ref to avoid stale closure bug when sessionId updates after handleLeadInput is memoized
  const sessionIdRef = useRef<string>(sessionId);

  // Keep ref in sync with state
  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  // ============ Lead Capture Helpers ============

  const startLeadCapture = useCallback(() => {
    setLeadStep("name");
    const botMsg: Message = {
      id: uid(),
      role: "assistant",
      content: "Welcome to Hitech Steel! 👋 To serve you better, may I know your name?",
      timestamp: new Date(),
    };
    setMessages([botMsg]);
  }, []);

  const handleLeadInput = useCallback(async (input: string) => {
    if (leadStep === "name") {
      if (input.length < 2) {
        const botMsg: Message = {
          id: uid(),
          role: "assistant",
          content: "Your name should be at least 2 characters. Please enter your name.",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
        return;
      }
      const newName = input;
      setLeadData((prev) => {
        const updated = { ...prev, name: newName };
        try { localStorage.setItem("hitech_lead_data", JSON.stringify(updated)); } catch {}
        return updated;
      });
      setLeadStep("email");
      try { localStorage.setItem("hitech_lead_step", "email"); } catch {}
      const botMsg: Message = {
        id: uid(),
        role: "assistant",
        content: `Nice to meet you, ${newName}! Could you please share your email address?`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMsg]);
      return;
    }

    if (leadStep === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(input)) {
        const botMsg: Message = {
          id: uid(),
          role: "assistant",
          content: "That doesn't look like a valid email. Please enter a valid email address.",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
        return;
      }
      const newEmail = input;
      setLeadData((prev) => {
        const updated = { ...prev, email: newEmail };
        try { localStorage.setItem("hitech_lead_data", JSON.stringify(updated)); } catch {}
        return updated;
      });
      setLeadStep("phone");
      try { localStorage.setItem("hitech_lead_step", "phone"); } catch {}
      const botMsg: Message = {
        id: uid(),
        role: "assistant",
        content: "Thank you! And your phone number? (Saudi format: +966 XX XXX XXXX or 05X XXX XXXX)",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMsg]);
      return;
    }

    if (leadStep === "phone") {
      const phoneClean = input.replace(/[\s\-()]/g, "");
      const saudiPhoneRegex = /^(\+966\d{9}|966\d{9}|05\d{8}|5\d{8})$/;
      if (!saudiPhoneRegex.test(phoneClean)) {
        const botMsg: Message = {
          id: uid(),
          role: "assistant",
          content: "Please enter a valid Saudi phone number (e.g., +966551234567 or 0551234567)",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
        return;
      }

      const finalLeadData = { name: leadData.name, email: leadData.email, phone: phoneClean };
      setLeadData(finalLeadData);
      try { localStorage.setItem("hitech_lead_data", JSON.stringify(finalLeadData)); } catch {}

      setLeadSaving(true);
      // Use ref to avoid stale closure — sessionId state may be empty when handleLeadInput runs
      const currentSessionId = sessionIdRef.current || sessionId || getOrCreateSessionId();

      try {
        const response = await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: finalLeadData.name,
            email: finalLeadData.email,
            phone: finalLeadData.phone,
            sessionId: currentSessionId,
          }),
        });

        const responseData = await response.json();

        if (response.ok && responseData.success) {
          console.log('[Lead Capture] Lead saved successfully:', responseData.lead?.id);
          // Sync sessionId if server returned a different one
          if (responseData.lead?.session_id && responseData.lead.session_id !== sessionId) {
            setSessionId(responseData.lead.session_id);
            localStorage.setItem("hitech_chat_session_id", responseData.lead.session_id);
            localStorage.setItem("hitech_chat_session_ts", Date.now().toString());
          }
        } else {
          console.error('[Lead Capture] API error:', responseData.error);
          // If session_id conflict, retry with fresh session
          if (response.status === 400 || response.status === 500) {
            const freshSid = createNewSessionId();
            setSessionId(freshSid);
            localStorage.setItem("hitech_chat_session_id", freshSid);
            localStorage.setItem("hitech_chat_session_ts", Date.now().toString());
            try {
              const retryRes = await fetch("/api/leads", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: finalLeadData.name,
                  email: finalLeadData.email,
                  phone: finalLeadData.phone,
                  sessionId: freshSid,
                }),
              });
              const retryData = await retryRes.json();
              if (retryRes.ok && retryData.success) {
                console.log('[Lead Capture] Retry succeeded:', retryData.lead?.id);
              } else {
                console.error('[Lead Capture] Retry also failed:', retryData.error);
              }
            } catch (retryErr) {
              console.error('[Lead Capture] Retry fetch error:', retryErr);
            }
          }
        }

        // Regardless of API success, complete the lead flow
        setLeadStep("complete");
        setLeadSaved(true);
        try {
          localStorage.setItem("hitech_lead_step", "complete");
          localStorage.setItem("hitech_lead_saved", "true");
        } catch {}

        const botMsg: Message = {
          id: uid(),
          role: "assistant",
          content: `Thank you, ${finalLeadData.name}! You're all set. 🎉 How can I help you with our fencing solutions today?`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
      } catch (fetchErr) {
        console.error('[Lead Capture] Fetch error:', fetchErr);
        setLeadStep("complete");
        setLeadSaved(true);
        try {
          localStorage.setItem("hitech_lead_step", "complete");
          localStorage.setItem("hitech_lead_saved", "true");
        } catch {}

        const botMsg: Message = {
          id: uid(),
          role: "assistant",
          content: `Thank you, ${finalLeadData.name}! You're all set. 🎉 How can I help you with our fencing solutions today?`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
      } finally {
        setLeadSaving(false);
      }
      return;
    }
  }, [leadStep, leadData, sessionId]);

  // Initialize session
  useEffect(() => {
    const sid = getOrCreateSessionId();
    setSessionId(sid);

    // Check if lead was already saved
    const savedLead = localStorage.getItem("hitech_lead_saved");
    if (savedLead === "true") {
      setLeadStep("complete");
      setLeadSaved(true);
      const savedData = localStorage.getItem("hitech_lead_data");
      if (savedData) {
        try { setLeadData(JSON.parse(savedData)); } catch {}
      }
    } else {
      const savedStep = localStorage.getItem("hitech_lead_step");
      if (savedStep && ["name", "email", "phone"].includes(savedStep)) {
        setLeadStep(savedStep as "name" | "email" | "phone");
        const savedData = localStorage.getItem("hitech_lead_data");
        if (savedData) {
          try { setLeadData(JSON.parse(savedData)); } catch {}
        }
      }
    }

    // Restore saved session
    try {
      const saved = localStorage.getItem("hitech_widget_session_v3");
      if (saved) {
        const data = JSON.parse(saved);
        if (Date.now() - data.ts < 24 * 60 * 60 * 1000) {
          if (data.sessionId) {
            setSessionId(data.sessionId);
            localStorage.setItem("hitech_chat_session_id", data.sessionId);
            localStorage.setItem("hitech_chat_session_ts", Date.now().toString());
          }
          if (data.messages && data.messages.length > 0) {
            setMessages(
              data.messages.map((m: Message) => ({
                ...m,
                timestamp: new Date(m.timestamp),
              }))
            );
          }
          if (data.escalated) setEscalated(data.escalated);
        }
      }
    } catch {}
  }, []);

  // Auto-start lead capture when widget opens for first time
  useEffect(() => {
    if (isOpen && messages.length === 0 && leadStep === null && !leadSaved) {
      const timer = setTimeout(() => {
        startLeadCapture();
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [isOpen, messages.length, leadStep, leadSaved, startLeadCapture]);

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && textareaRef.current) {
      setTimeout(() => textareaRef.current?.focus(), 350);
    }
  }, [isOpen]);

  // Auto-focus input after bot response
  useEffect(() => {
    if (
      !isLoading &&
      messages.length > 0 &&
      messages[messages.length - 1].role === "assistant" &&
      isOpen &&
      !escalated &&
      !(leadStep && leadStep !== "complete") &&
      textareaRef.current
    ) {
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  }, [messages, isLoading, isOpen, escalated, leadStep]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 110) + "px";
    }
  }, [inputValue]);

  // Save session to localStorage
  const saveSession = useCallback(() => {
    try {
      localStorage.setItem(
        "hitech_widget_session_v3",
        JSON.stringify({
          sessionId,
          messages: messages.slice(-30),
          escalated,
          ts: Date.now(),
        })
      );
    } catch {}
  }, [sessionId, messages, escalated]);

  // Save whenever messages change
  useEffect(() => {
    if (messages.length > 0) {
      saveSession();
    }
  }, [messages, saveSession]);

  // ============ Toggle Chat ============
  const toggleChat = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  // ============ Clear Chat (single click, no confirmation) ============
  const handleClearChat = useCallback(() => {
    const newSid = createNewSessionId();
    setSessionId(newSid);
    localStorage.setItem("hitech_chat_session_id", newSid);
    localStorage.setItem("hitech_chat_session_ts", Date.now().toString());

    setMessages([]);
    setEscalated(false);
    setInputValue("");

    try {
      localStorage.removeItem("hitech_widget_session_v3");
    } catch {}

    setTimeout(() => textareaRef.current?.focus(), 100);
  }, []);

  // ============ Chat-Flow Product Navigation ============

  const handleShowCategories = useCallback(() => {
    if (isLoading || escalated) return;

    const userMsg: Message = {
      id: uid(),
      role: "user",
      content: "Our Products",
      timestamp: new Date(),
    };

    const categoryActions: MessageAction[] = PRODUCT_MENU.map((cat) => ({
      type: "category" as const,
      label: cat.name,
      payload: cat.name,
    }));

    const botMsg: Message = {
      id: uid(),
      role: "assistant",
      content: "**Our Products** — Select a category to explore:",
      actions: categoryActions,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
  }, [isLoading, escalated]);

  const handleCategoryClick = useCallback((categoryName: string) => {
    if (isLoading || escalated) return;

    const category = PRODUCT_MENU.find((c) => c.name === categoryName);
    if (!category) return;

    const userMsg: Message = {
      id: uid(),
      role: "user",
      content: categoryName,
      timestamp: new Date(),
    };

    const productActions: MessageAction[] = category.products.map((p) => ({
      type: "product" as const,
      label: p,
      payload: p,
    }));

    productActions.unshift({ type: "category", label: "← All Categories", payload: "__back__" });

    const botMsg: Message = {
      id: uid(),
      role: "assistant",
      content: `**${categoryName}** — Choose a product:`,
      actions: productActions,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
  }, [isLoading, escalated]);

  const handleActionClick = useCallback((action: MessageAction) => {
    if (action.type === "category") {
      if (action.payload === "__back__") {
        handleShowCategories();
      } else {
        handleCategoryClick(action.payload);
      }
    } else if (action.type === "product") {
      sendProductQuery(`Tell me about ${action.payload}`);
    }
  }, [handleShowCategories, handleCategoryClick]);

  // ============ Send Product Query (used by chat-flow) ============
  const sendProductQuery = useCallback((msg: string) => {
    const trimmed = msg.trim();
    if (!trimmed || isLoading || escalated) return;

    const userMsg: Message = {
      id: uid(),
      role: "user",
      content: trimmed,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 40000);

    fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: trimmed, sessionId }),
      signal: controller.signal,
    })
      .then((res) => {
        clearTimeout(timeoutId);
        return res.json().then((data) => ({ ok: res.ok, data }));
      })
      .then(({ ok, data }) => {
        if (ok && (data.success || data.response)) {
          const botMsg: Message = {
            id: uid(),
            role: "assistant",
            content: data.response || data.answer || "I couldn't process that.",
            url: data.url || undefined,
            sources: data.sources || [],
            product: data.product || undefined,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, botMsg]);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: uid(),
              role: "assistant",
              content: "I'm having trouble. Please try again.",
              timestamp: new Date(),
            },
          ]);
        }
      })
      .catch((err: unknown) => {
        clearTimeout(timeoutId);
        const isTimeout = err instanceof DOMException && err.name === "AbortError";
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            content: isTimeout
              ? "I'm taking a moment — please try again. 📞 +966 55 501 5798"
              : "Connection error. Please try again or call +966 55 501 5798.",
            timestamp: new Date(),
          },
        ]);
      })
      .finally(() => setIsLoading(false));
  }, [isLoading, escalated, sessionId]);

  // Send message
  const sendMessage = useCallback(async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading || escalated || leadSaving) return;

    // Lead capture flow - intercept messages
    if (leadStep && leadStep !== "complete") {
      const userMsg: Message = {
        id: uid(),
        role: "user",
        content: trimmed,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInputValue("");
      handleLeadInput(trimmed);
      return;
    }

    const userMsg: Message = {
      id: uid(),
      role: "user",
      content: trimmed,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsLoading(true);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 40000);

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          sessionId: sessionId,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (response.status === 429) {
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            content: "⚠️ You're sending messages too quickly. Please wait a moment and try again.",
            timestamp: new Date(),
          },
        ]);
        return;
      }

      if (response.ok && (data.success || data.response)) {
        if (data.sessionId && data.sessionId !== sessionId) {
          setSessionId(data.sessionId);
          localStorage.setItem("hitech_chat_session_id", data.sessionId);
          localStorage.setItem("hitech_chat_session_ts", Date.now().toString());
        }

        const botMsg: Message = {
          id: uid(),
          role: "assistant",
          content: data.response || data.answer || "I couldn't process that. Please try again.",
          url: data.url || undefined,
          sources: data.sources || [],
          product: data.product || undefined,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
      } else {
        const errorMsg = data.error || data.details || "Something went wrong.";
        const isServiceDown = errorMsg.includes("starting up") || errorMsg.includes("timeout");
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            content: isServiceDown
              ? "I'm starting up — please try again in a moment. 📞 +966 55 501 5798"
              : `I'm having trouble: ${errorMsg}`,
            timestamp: new Date(),
          },
        ]);
      }
    } catch (err: unknown) {
      const isTimeout = err instanceof DOMException && err.name === "AbortError";
      const errorContent = isTimeout
        ? "I'm taking a moment to think — please try again. 📞 +966 55 501 5798"
        : "Connection error. Please try again or call +966 55 501 5798.";
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "assistant",
          content: errorContent,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [inputValue, isLoading, sessionId, escalated, leadStep, leadSaving, handleLeadInput]);

  // Handle Talk to Human
  const handleTalkToHuman = useCallback(async () => {
    if (escalated) return;
    if (!window.confirm("Would you like to speak with a human representative? We'll forward your conversation to our team.")) return;

    try {
      await fetch("/api/talk-to-human", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          notes: "Human agent requested.",
        }),
      });

      setEscalated(true);
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "assistant",
          content: `✅ **Request forwarded!**\n\nA representative will contact you shortly.\n\nThank you for reaching out to Hitech Steel Industries.`,
          timestamp: new Date(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "assistant",
          content: "Sorry, unable to connect right now. Please try again.",
          timestamp: new Date(),
        },
      ]);
    }
  }, [escalated, sessionId]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Quick actions
  const quickActions = [
    { label: "Our Products", message: "__show_categories__" },
    { label: "Chain Link Fence", message: "Tell me about chain link fence" },
    { label: "Contact Us", message: "How can I contact you?" },
    { label: "Why Choose Us", message: "Why should I choose Hitech?" },
  ];

  const handleQuickAction = (msg: string) => {
    if (msg === "__show_categories__") {
      handleShowCategories();
      return;
    }
    sendProductQuery(msg);
  };

  // Determine states
  const isLeadCaptureActive = leadStep !== null && leadStep !== "complete";
  const showQuickActions = (leadStep === "complete" || leadSaved) && messages.length === 0;

  // Placeholder text based on lead step
  const getPlaceholder = () => {
    if (escalated) return "Conversation handed off to team";
    if (leadSaving) return "Saving your info...";
    if (leadStep === "name") return "Enter your name...";
    if (leadStep === "email") return "Enter your email address...";
    if (leadStep === "phone") return "Enter your phone number...";
    return "Type your message…";
  };

  // ============ FAB Toggle Button (always visible when not embedded) ============
  const floatingButton = !embedded ? (
    <motion.button
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.08, y: -2 }}
      whileTap={{ scale: 0.92 }}
      onClick={toggleChat}
      className={`fixed z-[999990] w-[60px] h-[60px] rounded-full shadow-[0_6px_24px_rgba(227,6,19,0.40),0_2px_8px_rgba(0,0,0,0.15)] flex items-center justify-center text-white cursor-pointer border-none outline-none transition-all duration-300 ${
        position === "bottom-right" ? "bottom-6 right-6" : "bottom-6 left-6"
      }`}
      style={{
        background: isOpen
          ? "linear-gradient(145deg, #6B7280 0%, #4B5563 100%)"
          : "linear-gradient(145deg, #E30613 0%, #A8040E 100%)",
      }}
      aria-label={isOpen ? "Close chat" : "Open chat with Hitech Steel AI"}
    >
      {/* Pulse ring — only when closed */}
      {!isOpen && (
        <span className="absolute inset-[-6px] rounded-full border-2 border-[rgba(227,6,19,0.35)] animate-[hw-pulse_2.4s_ease-in-out_infinite] pointer-events-none" />
      )}
      <AnimatePresence mode="wait" initial={false}>
        {isOpen ? (
          <motion.div
            key="close"
            initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.2 }}
          >
            <X className="w-6 h-6" />
          </motion.div>
        ) : (
          <motion.div
            key="open"
            initial={{ rotate: 90, opacity: 0, scale: 0.5 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: -90, opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.2 }}
          >
            <MessageCircle className="w-6 h-6" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  ) : null;

  // ============ Chat Panel ============
  const chatPanel = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ duration: 0.3, ease: [0.34, 1.4, 0.64, 1] }}
          className={`${
            embedded
              ? "w-full h-full flex flex-col"
              : `fixed z-[999989] w-[390px] max-w-[calc(100vw-1.5rem)] ${
                  position === "bottom-right"
                    ? "bottom-[88px] right-6"
                    : "bottom-[88px] left-6"
                }`
          }`}
        >
          <div
            className={`relative bg-white rounded-[24px] shadow-[0_20px_60px_rgba(0,0,0,0.18),0_8px_24px_rgba(0,0,0,0.10)] overflow-hidden flex flex-col border border-[rgba(226,230,234,0.6)] font-['Outfit',sans-serif] ${
              embedded ? "h-full" : "h-[600px] max-h-[calc(100vh-120px)]"
            }`}
          >
            {/* ======== Header ======== */}
            <div className="shrink-0 bg-gradient-to-br from-[#E30613] to-[#9A0310] px-4 py-3.5 flex items-center gap-3 relative overflow-hidden">
              {/* Decorative circles */}
              <div className="absolute -top-10 -right-8 w-[120px] h-[120px] rounded-full bg-white/[0.06] pointer-events-none" />
              <div className="absolute -bottom-[50px] -left-5 w-[100px] h-[100px] rounded-full bg-white/[0.04] pointer-events-none" />

              <div className="w-10 h-10 rounded-xl bg-white/[0.18] backdrop-blur-sm border-[1.5px] border-white/25 flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-[14px] font-semibold tracking-tight m-0 mb-[2px]">
                  {title}
                </p>
                <div className="flex items-center gap-[5px] text-[11px] text-white/75">
                  <span className="w-[6px] h-[6px] rounded-full bg-[#4ADE80] shadow-[0_0_6px_rgba(74,222,128,0.8)] animate-[hw-blink_2s_ease-in-out_infinite]" />
                  {subtitle}
                </div>
              </div>

              {/* Header action buttons */}
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Clear chat button — single click, no confirmation */}
                <button
                  onClick={handleClearChat}
                  className="w-[32px] h-[32px] rounded-lg bg-white/[0.12] border border-white/[0.18] cursor-pointer flex items-center justify-center text-white transition-colors hover:bg-white/[0.22] hover:text-[#FFD700]"
                  aria-label="Clear conversation"
                  title="Clear conversation"
                >
                  <Trash2 className="w-[14px] h-[14px]" />
                </button>
              </div>
            </div>

            {/* ======== Body ======== */}
            <div className="flex-1 overflow-hidden flex flex-col bg-[#F8F9FC]">
              {/* Messages */}
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-2.5"
                style={{
                  scrollbarWidth: "thin",
                  scrollbarColor: "#E2E6EA transparent",
                }}
              >
                {/* Welcome card when no messages and lead capture not started */}
                {messages.length === 0 && !isLoading && leadStep === null && <WelcomeCard />}

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2 animate-[hw-fade-up_0.28s_ease] max-w-[92%] ${
                      msg.role === "user"
                        ? "self-end flex-row-reverse"
                        : "self-start"
                    }`}
                  >
                    {/* Avatar */}
                    <div
                      className={`w-[28px] h-[28px] rounded-full flex items-center justify-center shrink-0 mt-[2px] ${
                        msg.role === "assistant"
                          ? "bg-gradient-to-br from-[#E30613] to-[#A8040E]"
                          : "bg-[#003087]"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <Bot className="w-[13px] h-[13px] text-white" />
                      ) : (
                        <User className="w-[13px] h-[13px] text-white" />
                      )}
                    </div>

                    {/* Message body */}
                    <div
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 max-w-full overflow-wrap-anywhere ${
                          msg.role === "user"
                            ? "bg-gradient-to-br from-[#E30613] to-[#A8040E] text-white rounded-br-[4px] shadow-[0_2px_8px_rgba(227,6,19,0.25)]"
                            : "bg-white text-[#1A1D23] rounded-bl-[4px] shadow-[0_1px_3px_rgba(0,0,0,0.08)] border border-[#E2E6EA]"
                        }`}
                      >
                        {msg.role === "assistant" ? (
                          <MessageRenderer content={msg.content} />
                        ) : (
                          <span className="whitespace-pre-wrap break-words text-[13.5px] leading-[1.58]">
                            {msg.content}
                          </span>
                        )}

                        {/* Action Chips for chat-flow navigation */}
                        {msg.actions && msg.actions.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-[#E2E6EA]/50 flex flex-wrap gap-1.5">
                            {msg.actions.map((action, actionIdx) => (
                              <button
                                key={actionIdx}
                                onClick={() => handleActionClick(action)}
                                className={`px-2.5 py-1.5 text-[11px] font-medium rounded-full border transition-colors cursor-pointer ${
                                  action.payload === "__back__"
                                    ? "border-[#6B7280] text-[#6B7280] hover:border-[#1A1D23] hover:text-[#1A1D23] hover:bg-[#F0F2F5]"
                                    : action.type === "category"
                                    ? "border-[#003087] text-[#003087] hover:bg-[#003087] hover:text-white bg-[rgba(0,48,135,0.04)]"
                                    : "border-[#E30613] text-[#E30613] hover:bg-[#E30613] hover:text-white bg-[rgba(227,6,19,0.04)]"
                                }`}
                              >
                                {action.payload === "__back__" ? "← " : ""}
                                {action.label}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Sources */}
                        {msg.sources && msg.sources.length > 1 && (
                          <div className="mt-2 pt-2 border-t border-[#E2E6EA]/50">
                            <p className="text-[10px] text-[#6B7280] font-medium mb-1">
                              Sources:
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {msg.sources
                                .map((s) => cleanUrl(s))
                                .filter(
                                  (s, i, arr) => arr.indexOf(s) === i
                                )
                                .slice(0, 4)
                                .map((source, i) => (
                                  <a
                                    key={i}
                                    href={source}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-[rgba(227,6,19,0.06)] text-[#003087] rounded text-[10px] hover:bg-[rgba(227,6,19,0.12)] transition-colors"
                                  >
                                    <ExternalLink className="w-2.5 h-2.5" />
                                    {i + 1}
                                  </a>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Timestamp */}
                      <span className="text-[10px] text-[#B0B8C5] mt-0.5 font-['Outfit',sans-serif]">
                        {fmtTime(msg.timestamp)}
                      </span>
                    </div>
                  </div>
                ))}

                {/* Typing indicator */}
                {isLoading && (
                  <div className="flex gap-2 self-start animate-[hw-fade-up_0.28s_ease] max-w-[92%]">
                    <div className="w-[28px] h-[28px] rounded-full bg-gradient-to-br from-[#E30613] to-[#A8040E] flex items-center justify-center shrink-0 mt-[2px]">
                      <Bot className="w-[13px] h-[13px] text-white" />
                    </div>
                    <div className="bg-white border border-[#E2E6EA] rounded-2xl rounded-bl-[4px] shadow-[0_1px_3px_rgba(0,0,0,0.08)] px-4 py-3 flex items-center gap-1 w-fit">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#C0C8D5] animate-[hw-typing_1.3s_ease-in-out_infinite]" />
                      <div className="w-1.5 h-1.5 rounded-full bg-[#C0C8D5] animate-[hw-typing_1.3s_ease-in-out_0.18s_infinite]" />
                      <div className="w-1.5 h-1.5 rounded-full bg-[#C0C8D5] animate-[hw-typing_1.3s_ease-in-out_0.36s_infinite]" />
                    </div>
                  </div>
                )}
              </div>

              {/* Quick actions — show when lead capture is complete and no messages */}
              {showQuickActions && !isLoading && (
                <div className="px-3.5 pb-2">
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {quickActions.map((action) => (
                      <button
                        key={action.label}
                        onClick={() =>
                          handleQuickAction(action.message)
                        }
                        className="px-3 py-1.5 text-xs font-medium rounded-full border border-[#E2E6EA] text-[#6B7280] hover:border-[#E30613] hover:text-[#E30613] transition-colors cursor-pointer"
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Talk to Human strip */}
              <div className="shrink-0 py-2 px-3.5 bg-white border-t border-[#E2E6EA] flex justify-center">
                <button
                  onClick={handleTalkToHuman}
                  disabled={escalated}
                  className={`flex items-center gap-[6px] px-4 py-1.5 text-[11px] font-semibold font-['Outfit',sans-serif] rounded-full cursor-pointer transition-all ${
                    escalated
                      ? "text-green-600 border-[1.5px] border-green-500 bg-green-50"
                      : "text-[#003087] border-[1.5px] border-[#003087] bg-transparent hover:bg-[#003087] hover:text-white"
                  }`}
                >
                  {escalated ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      Request Sent
                    </>
                  ) : (
                    <>
                      <Phone className="w-3 h-3" />
                      Talk to a Human
                    </>
                  )}
                </button>
              </div>

              {/* Input area */}
              <div className="shrink-0 px-3.5 py-2.5 bg-white border-t border-[#E2E6EA] flex gap-2 items-end">
                <textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={getPlaceholder()}
                  disabled={isLoading || escalated || leadSaving}
                  rows={1}
                  className="flex-1 resize-none min-h-[40px] max-h-[100px] px-3 py-2.5 text-[13px] font-['Outfit',sans-serif] border-[1.5px] border-[#E2E6EA] rounded-xl bg-[#F8F9FC] text-[#1A1D23] outline-none transition-all leading-[1.4] scrollbar-none disabled:bg-[#E2E6EA] disabled:cursor-not-allowed focus:border-[#E30613] focus:bg-white focus:shadow-[0_0_0_3px_rgba(227,6,19,0.08)] placeholder:text-[#B0B8C5]"
                  style={{ scrollbarWidth: "none" }}
                />
                <button
                  onClick={sendMessage}
                  disabled={isLoading || !inputValue.trim() || escalated || leadSaving}
                  className="w-[40px] h-[40px] rounded-xl bg-gradient-to-br from-[#E30613] to-[#A8040E] border-none cursor-pointer flex items-center justify-center shrink-0 text-white shadow-[0_3px_10px_rgba(227,6,19,0.35)] transition-all hover:scale-105 hover:shadow-[0_5px_14px_rgba(227,6,19,0.45)] disabled:opacity-45 disabled:cursor-not-allowed disabled:scale-100 disabled:shadow-none"
                >
                  {isLoading ? (
                    <Loader2 className="w-[16px] h-[16px] animate-spin" />
                  ) : (
                    <Send className="w-[16px] h-[16px]" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (embedded) {
    return (
      <>
        <style>{`
          @keyframes hw-fade-up {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes hw-pulse {
            0%, 100% { transform: scale(1); opacity: 0.6; }
            50% { transform: scale(1.15); opacity: 0; }
          }
          @keyframes hw-blink {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.3; }
          }
          @keyframes hw-typing {
            0%, 100% { opacity: 0.3; transform: scale(0.8); }
            50% { opacity: 1; transform: scale(1); }
          }
        `}</style>
        {chatPanel}
      </>
    );
  }

  return (
    <>
      {/* CSS keyframes for animations */}
      <style>{`
        @keyframes hw-fade-up {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes hw-pulse {
          0%, 100% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.15); opacity: 0; }
        }
        @keyframes hw-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes hw-typing {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1); }
        }
      `}</style>

      {floatingButton}
      {chatPanel}
    </>
  );
}
