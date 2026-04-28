"use client";

import React from "react";
import ChatWidget from "@/components/chat/chat-widget";
import { motion } from "framer-motion";
import {
  Shield,
  CheckCircle2,
  Link2,
  DollarSign,
  AlertTriangle,
  Zap,
  Eye,
  ExternalLink,
  Phone,
  Mail,
  Bot,
  Layers,
  Lock,
} from "lucide-react";

const features = [
  {
    icon: <Lock className="w-5 h-5" />,
    title: "Zero Hallucination",
    description:
      "Strict guardrails prevent the AI from making up URLs, prices, or facts. Only verified data from the knowledge base is used.",
  },
  {
    icon: <Link2 className="w-5 h-5" />,
    title: "Verified URLs Only",
    description:
      "Every URL in responses comes from a curated, verified whitelist. No more broken or hallucinated links.",
  },
  {
    icon: <AlertTriangle className="w-5 h-5" />,
    title: "Toxic Input Handling",
    description:
      "Profanity and bad sentiment are detected deterministically — no LLM needed. Polite, professional responses every time.",
  },
  {
    icon: <DollarSign className="w-5 h-5" />,
    title: "No Price Hallucination",
    description:
      "Pricing questions are intercepted and redirected to the sales team. The AI never invents prices or quotes.",
  },
  {
    icon: <Eye className="w-5 h-5" />,
    title: "Out-of-Context Detection",
    description:
      "Irrelevant questions (math, weather, jokes) are detected and gently redirected to product topics.",
  },
  {
    icon: <Zap className="w-5 h-5" />,
    title: "Fast & Deterministic",
    description:
      "Greetings, farewells, and common queries are handled without LLM calls — instant, consistent responses.",
  },
];

const testCases = [
  {
    category: "Greeting",
    tests: ['"Hi anyone here?"', '"Hello"', '"Good morning"'],
    expected: "Friendly welcome, no hallucinated info",
  },
  {
    category: "Bad Sentiment",
    tests: ['"Fuck you"', '"This is shit"', '"You\'re stupid"'],
    expected: "Polite boundary, redirect to products",
  },
  {
    category: "URL Request",
    tests: [
      '"Give me the link for chain link fence"',
      '"I want the URL for welded mesh 3D50"',
      '"Send me the product page for palisade fencing"',
    ],
    expected: "Only verified hitechfence.com URLs",
  },
  {
    category: "Pricing",
    tests: [
      '"How much does chain link fence cost?"',
      '"What is the price of sliding gates?"',
      '"Give me a quote"',
    ],
    expected: "Redirect to sales team, no fake prices",
  },
  {
    category: "Out of Context",
    tests: ['"What\'s 2+2?"', '"Tell me a joke"', '"How\'s the weather?"'],
    expected: "Polite redirect to product topics",
  },
  {
    category: "Product Question",
    tests: [
      '"Tell me about chain link fence"',
      '"What is anti-drone fence?"',
      '"Explain welded mesh 2D868"',
    ],
    expected: "Accurate info from knowledge base only",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F0F2F5] to-[#E8EBF0]">
      {/* Header */}
      <header className="bg-white border-b border-[#E2E6EA] sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, #E30613 0%, #A8040E 100%)",
              }}
            >
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-[#1A1D23] text-lg leading-tight">
                Hitech Steel Industries
              </h1>
              <p className="text-xs text-[#6B7280]">
                Zero-Hallucination AI Chatbot
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="https://www.hitechfence.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-[#6B7280] hover:text-[#E30613] flex items-center gap-1 transition-colors"
            >
              hitechfence.com
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="tel:+966555015798"
              className="text-sm text-[#6B7280] hover:text-[#E30613] flex items-center gap-1 transition-colors"
            >
              <Phone className="w-3 h-3" />
              Call Us
            </a>
            <a
              href="mailto:sales@hitechfence.com"
              className="text-sm text-[#6B7280] hover:text-[#E30613] flex items-center gap-1 transition-colors"
            >
              <Mail className="w-3 h-3" />
              Email
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 py-12 md:py-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <div className="inline-flex items-center gap-2 bg-[rgba(227,6,19,0.08)] text-[#E30613] px-4 py-1.5 rounded-full text-sm font-medium mb-6">
              <Bot className="w-4 h-4" />
              Zero-Hallucination AI Chatbot
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-[#1A1D23] mb-4">
              Accurate AI Chatbot for
              <br />
              <span className="text-[#E30613]">Hitech Steel Industries</span>
            </h2>
            <p className="text-lg text-[#6B7280] max-w-2xl mx-auto">
              A production-ready floating chatbot widget with strict guardrails
              against hallucination. Handles URLs correctly, redirects pricing
              queries, filters toxic input, and only uses verified product data.
            </p>
            <div className="flex items-center justify-center gap-4 mt-8">
              <div className="flex items-center gap-2 text-sm text-[#6B7280]">
                <CheckCircle2 className="w-4 h-4 text-[#E30613]" />
                No hallucinated URLs
              </div>
              <div className="flex items-center gap-2 text-sm text-[#6B7280]">
                <CheckCircle2 className="w-4 h-4 text-[#E30613]" />
                No fake prices
              </div>
              <div className="flex items-center gap-2 text-sm text-[#6B7280]">
                <CheckCircle2 className="w-4 h-4 text-[#E30613]" />
                Toxic input safe
              </div>
            </div>
          </motion.div>

          {/* Demo Chatbot - Embedded */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-md mx-auto"
          >
            <div className="bg-white rounded-2xl shadow-xl border border-[#E2E6EA] overflow-hidden">
              <ChatWidget embedded />
            </div>
            <p className="text-center text-xs text-[#6B7280] mt-3">
              Try asking: &quot;What products do you have?&quot; or
              &quot;Give me the link for chain link fence&quot;
            </p>
          </motion.div>
        </section>

        {/* Features Section */}
        <section className="bg-white border-y border-[#E2E6EA]">
          <div className="max-w-6xl mx-auto px-4 py-16">
            <div className="text-center mb-12">
              <h3 className="text-2xl md:text-3xl font-bold text-[#1A1D23] mb-3">
                Built for Accuracy
              </h3>
              <p className="text-[#6B7280] max-w-xl mx-auto">
                Every response is guarded by deterministic checks before the LLM
                ever touches it.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * i }}
                  className="p-6 rounded-xl border border-[#E2E6EA] hover:border-[rgba(227,6,19,0.3)] hover:shadow-md transition-all group"
                >
                  <div className="w-10 h-10 bg-[rgba(227,6,19,0.08)] text-[#E30613] rounded-lg flex items-center justify-center mb-4 group-hover:bg-[rgba(227,6,19,0.12)] transition-colors">
                    {feature.icon}
                  </div>
                  <h4 className="font-semibold text-[#1A1D23] mb-2">
                    {feature.title}
                  </h4>
                  <p className="text-sm text-[#6B7280]">{feature.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Test Cases Section */}
        <section className="max-w-6xl mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h3 className="text-2xl md:text-3xl font-bold text-[#1A1D23] mb-3">
              Test Cases & Guardrails
            </h3>
            <p className="text-[#6B7280] max-w-xl mx-auto">
              The chatbot is designed to handle every edge case. Try these test
              scenarios in the chat above.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {testCases.map((tc) => (
              <div
                key={tc.category}
                className="p-5 rounded-xl border border-[#E2E6EA] bg-white hover:border-[rgba(227,6,19,0.3)] transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-[#1A1D23]">
                    {tc.category}
                  </h4>
                  <Bot className="w-4 h-4 text-[#6B7280]" />
                </div>
                <ul className="space-y-1.5 mb-3">
                  {tc.tests.map((test, i) => (
                    <li
                      key={i}
                      className="text-xs text-[#6B7280] bg-[#F8F9FC] rounded-md px-2.5 py-1.5 font-mono"
                    >
                      {test}
                    </li>
                  ))}
                </ul>
                <div className="flex items-start gap-1.5 text-xs text-[#E30613] bg-[rgba(227,6,19,0.06)] rounded-md px-2.5 py-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  {tc.expected}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Embed Code Section */}
        <section className="bg-[#1A1D23] text-white">
          <div className="max-w-6xl mx-auto px-4 py-16">
            <div className="text-center mb-12">
              <h3 className="text-2xl md:text-3xl font-bold mb-3">
                Embed in WordPress or Odoo
              </h3>
              <p className="text-gray-400 max-w-xl mx-auto">
                Add the chatbot to any website with a single line of code.
              </p>
            </div>
            <div className="max-w-2xl mx-auto bg-[#2A2D35] rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-400 font-mono">
                  HTML Embed Code
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `<script src="YOUR_DOMAIN/embed.js"></script>`
                    );
                  }}
                  className="text-xs bg-[#3A3D45] hover:bg-[#4A4D55] text-gray-300 px-3 py-1.5 rounded-md transition-colors cursor-pointer"
                >
                  Copy
                </button>
              </div>
              <pre className="bg-[#1A1D23] rounded-lg p-4 text-sm text-[#E30613] font-mono overflow-x-auto">
                {`<!-- Add this before </body> in your WordPress/Odoo site -->
<script src="YOUR_DOMAIN/embed.js"></script>

<!-- Optional: Customize position and colors -->
<script>
  window.hitechChatConfig = {
    position: "bottom-right",
    color: "#E30613",
    title: "Hitech Steel Industries",
    subtitle: "Fencing & Steel Solutions"
  };
</script>
<script src="YOUR_DOMAIN/embed.js"></script>`}
              </pre>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E2E6EA] mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#E30613]" />
            <span className="text-sm text-[#6B7280]">
              Hitech Steel Industries — Zero-Hallucination Chatbot
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm text-[#6B7280]">
            <a
              href="https://www.hitechfence.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#E30613] transition-colors"
            >
              Website
            </a>
            <a
              href="https://www.hitechfence.com/contact-us"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#E30613] transition-colors"
            >
              Contact
            </a>
            <span className="flex items-center gap-1">
              <Phone className="w-3 h-3" /> +966 55 501 5798
            </span>
          </div>
        </div>
      </footer>

      {/* Floating Chat Widget */}
      <ChatWidget
        title="Hitech AI Assistant"
        subtitle="Online — replies instantly"
        position="bottom-right"
      />
    </div>
  );
}
