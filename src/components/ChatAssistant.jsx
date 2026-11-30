import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, Trash2, Bot, User, Sparkles, MapPin } from 'lucide-react';
import { sendChatMessage } from '../services/aiService';
import { getAQIInfo } from '../utils/airQualityUtils';
import { formatLocationLabel } from '../services/geocodingService';

const SUGGESTED_QUESTIONS = [
  'Check the air quality in my city.',
  'Fetch air quality details for Nagercoil.',
  'How can I reduce indoor pollution?',
  'What should I do during severe smog?',
  'Is it safe to go jogging today?',
  'How can I commute more sustainably?',
];

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hi! I'm **AirAware AI**. Ask me about air quality in any city, safe timing for outdoor exercise, indoor clean-air habits, or sustainable commuting.",
  mode: null,
};

function renderInlineMarkdown(text) {
  // Split inline code `...`, bold **...**, and italic *...*
  const tokens = String(text || '').split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[12px] text-slate-900"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-950">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={idx} className="italic opacity-90">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function renderMarkdown(text, isUser = false) {
  if (isUser) {
    return <p className="whitespace-pre-wrap leading-relaxed">{text}</p>;
  }

  const lines = String(text || '').split('\n');
  const elements = [];
  let listItems = [];
  let listType = null;

  const flushList = (keySuffix) => {
    if (listItems.length === 0) return;
    if (listType === 'ol') {
      elements.push(
        <ol key={`ol-${keySuffix}`} className="list-decimal pl-5 space-y-1.5 my-1.5">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul key={`ul-${keySuffix}`} className="list-disc pl-5 space-y-1.5 my-1.5">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ul>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, i) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(i);
      return;
    }

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushList(i);
      elements.push(
        <h4 key={`h-${i}`} className="font-bold text-slate-900 text-sm mt-2 mb-1">
          {renderInlineMarkdown(headingMatch[1])}
        </h4>
      );
      return;
    }

    const bulletMatch = line.match(/^[-*]\s+(.+)$/);
    if (bulletMatch) {
      if (listType !== 'ul') flushList(i);
      listType = 'ul';
      listItems.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      if (listType !== 'ol') flushList(i);
      listType = 'ol';
      listItems.push(orderedMatch[1]);
      return;
    }

    flushList(i);
    elements.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInlineMarkdown(line)}
      </p>
    );
  });

  flushList('end');
  return elements;
}

export function ChatAssistant({ airQuality, location, aqiScale, profile }) {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [chatMode, setChatMode] = useState(null);
  const [chatLocationContext, setChatLocationContext] = useState(null);
  const [streamingMsgId, setStreamingMsgId] = useState(null);
  const [revealedChars, setRevealedChars] = useState(0);

  const scrollContainerRef = useRef(null);
  const textareaRef = useRef(null);
  const lastSendRef = useRef({ text: '', time: 0 });

  // Reset chat-specific city override if user changes dashboard location or AQI scale
  useEffect(() => {
    setChatLocationContext(null);
  }, [location?.latitude, location?.longitude, aqiScale]);

  // Smooth progressive text reveal for newly received assistant responses
  useEffect(() => {
    if (!streamingMsgId) return undefined;
    const target = messages.find((m) => m.id === streamingMsgId);
    if (!target) return undefined;
    const totalLen = String(target.content || '').length;
    if (revealedChars >= totalLen) {
      setStreamingMsgId(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      setRevealedChars((prev) => Math.min(totalLen, prev + 24));
    }, 16);
    return () => clearTimeout(timer);
  }, [streamingMsgId, revealedChars, messages]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, loading, revealedChars]);

  // Auto-resize textarea height cleanly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  const buildDashboardContext = () => {
    const current = airQuality?.current || {};
    const rawAqi = aqiScale === 'eu' ? current.european_aqi : current.us_aqi;
    const info = getAQIInfo(rawAqi, aqiScale);
    return {
      location: formatLocationLabel(location),
      aqiScale,
      aqi: rawAqi ?? null,
      category: info.label,
      pm2_5: current.pm2_5 ?? null,
      pm10: current.pm10 ?? null,
      nitrogen_dioxide: current.nitrogen_dioxide ?? null,
      ozone: current.ozone ?? null,
      sulphur_dioxide: current.sulphur_dioxide ?? null,
      carbon_monoxide: current.carbon_monoxide ?? null,
      lifestyle: profile?.lifestyle || 'general',
      isDemoData: Boolean(airQuality?.isDemo),
      lastMode: chatMode,
    };
  };

  const activeContext = chatLocationContext
    ? { ...chatLocationContext, lifestyle: profile?.lifestyle || 'general', lastMode: chatMode }
    : buildDashboardContext();

  const handleSend = async (customText) => {
    const text = (customText ?? input).trim();
    if (!text || loading) return;

    // Duplicate-submission safeguard within 1.2 seconds
    const now = Date.now();
    if (lastSendRef.current.text === text.toLowerCase() && now - lastSendRef.current.time < 1200) {
      return;
    }
    lastSendRef.current = { text: text.toLowerCase(), time: now };

    setError('');
    if (!customText) setInput('');

    const userMsg = {
      id: `user-${now}`,
      role: 'user',
      content: text,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setLoading(true);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome' && m.id !== 'welcome-reset')
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await sendChatMessage({
        message: text,
        history: historyPayload,
        context: activeContext,
      });

      if (res.mode) {
        setChatMode(res.mode);
      }
      if (res.updatedContext) {
        setChatLocationContext(res.updatedContext);
      }

      const aiMsgId = `ai-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: aiMsgId,
          role: 'assistant',
          content: res.reply,
          mode: res.mode || null,
          resolvedLocation: res.resolvedLocation || null,
        },
      ]);
      setRevealedChars(24);
      setStreamingMsgId(aiMsgId);
    } catch (err) {
      setError(err.message || 'Unable to get a response right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    setStreamingMsgId(null);
    setRevealedChars(0);
    setChatLocationContext(null);
    setMessages([
      {
        ...WELCOME_MESSAGE,
        id: 'welcome-reset',
        content:
          'Conversation cleared. Ask about any city’s air quality, indoor air tips, or pollution-smart daily planning.',
      },
    ]);
    setError('');
  };

  const showInitialSuggestions = messages.length <= 1;

  return (
    <section
      id="ai-assistant"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
      aria-labelledby="chat-assistant-heading"
    >
      {/* Header with subtle mode & active context metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="chat-assistant-heading" className="text-base font-bold">
                AirAware AI Assistant
              </h2>
              {chatMode && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    chatMode === 'gemini'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                  }`}
                >
                  {chatMode === 'gemini' ? 'Gemini AI' : 'Demo Mode'}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mt-0.5">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                Context: {activeContext.location}
                {activeContext.aqi !== null && activeContext.aqi !== undefined
                  ? ` (${activeContext.aqiScale === 'eu' ? 'EU' : 'US'} AQI ${Math.round(
                      activeContext.aqi
                    )})`
                  : ''}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          New Chat
        </button>
      </div>

      {/* Scrollable Conversation Area */}
      <div
        ref={scrollContainerRef}
        role="log"
        aria-label="Chat conversation history"
        aria-live="polite"
        className="h-96 sm:h-[26rem] overflow-y-auto p-5 space-y-5 bg-white custom-scrollbar"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const safeContent = String(msg.content || '');
          const visibleContent =
            !isUser && msg.id === streamingMsgId
              ? safeContent.slice(0, revealedChars)
              : safeContent;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  isUser
                    ? 'bg-slate-900 text-white'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {isUser ? (
                  <User className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Bot className="h-4 w-4" aria-hidden="true" />
                )}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-[76%] rounded-2xl px-4 py-3 text-sm space-y-2 ${
                  isUser
                    ? 'bg-slate-900 text-white rounded-tr-sm shadow-xs'
                    : 'bg-slate-50 text-slate-800 rounded-tl-sm border border-slate-200/90'
                }`}
              >
                {!isUser && msg.resolvedLocation && (
                  <div className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900">
                    <MapPin className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                    <span>Open-Meteo: {msg.resolvedLocation}</span>
                  </div>
                )}
                {renderMarkdown(visibleContent, isUser)}
              </div>
            </div>
          );
        })}

        {/* Suggested Prompts shown cleanly in the initial conversation state */}
        {showInitialSuggestions && !loading && (
          <div className="pl-11 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-2">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>Try asking:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 transition text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Subtle Three-Dot Typing Indicator */}
        {loading && (
          <div className="flex items-start gap-3" aria-label="Assistant is typing">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="rounded-2xl rounded-tl-sm bg-slate-50 border border-slate-200/90 px-4 py-3.5 flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full bg-emerald-600 animate-bounce"
                style={{ animationDelay: '0ms' }}
              />
              <span
                className="h-2 w-2 rounded-full bg-emerald-600 animate-bounce"
                style={{ animationDelay: '150ms' }}
              />
              <span
                className="h-2 w-2 rounded-full bg-emerald-600 animate-bounce"
                style={{ animationDelay: '300ms' }}
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mx-5 mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Modern Multiline Input Bar */}
      <div className="border-t border-slate-200 bg-slate-50/90 p-3.5 sm:p-4">
        <div className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white px-3 py-2 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition">
          <label htmlFor="chat-input" className="sr-only">
            Message AirAware AI
          </label>
          <textarea
            ref={textareaRef}
            id="chat-input"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message AirAware AI... (Enter to send, Shift+Enter for new line)"
            className="flex-1 resize-none bg-transparent py-1 text-sm text-slate-900 placeholder-slate-400 focus:outline-none max-h-32"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="inline-flex h-9 w-9 sm:w-auto sm:px-3.5 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-40 transition"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-slate-400 text-center">
          Environmental guidance only — follow local official advisories for health decisions.
        </p>
      </div>
    </section>
  );
}
