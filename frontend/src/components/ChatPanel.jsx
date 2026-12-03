import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { chatWithAI } from '../api';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const QUICK_QUESTIONS = [
  'How do I know when oil is hot enough?',
  'What can I substitute for cream?',
  'My rice is too sticky, what do I do?',
  'How long should I marinate chicken?',
];

const MSG_VARIANTS = {
  initial: { opacity: 0, y: 20, scale: 0.95 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.25, ease: 'easeOut' } },
  exit: { opacity: 0, scale: 0.9, transition: { duration: 0.15 } },
};

// ---------------------------------------------------------------------------
// TypingIndicator — bouncing dots while AI responds
// ---------------------------------------------------------------------------

function TypingIndicator() {
  return (
    <motion.div
      className="flex items-start gap-3 mb-4"
      variants={MSG_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <div className="shrink-0 w-8 h-8 rounded-lg bg-purple-300 border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center text-sm font-black">
        🤖
      </div>
      <div className="neu-card rounded-xl rounded-tl-none px-4 py-3 max-w-[75%]" style={{ boxShadow: '3px 3px 0px #000' }}>
        <div className="flex items-center gap-1.5" aria-label="AI is typing">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="block w-2.5 h-2.5 bg-gray-500 rounded-full"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// MessageBubble — single chat message
// ---------------------------------------------------------------------------

function MessageBubble({ message, index }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      className={`flex items-start gap-3 mb-4 ${isUser ? 'flex-row-reverse' : ''}`}
      variants={MSG_VARIANTS}
      initial="initial"
      animate="animate"
      layout
      transition={{ delay: index * 0.03 }}
    >
      {/* Avatar */}
      <div
        className={`
          shrink-0 w-8 h-8 rounded-lg border-2 border-black shadow-[2px_2px_0px_#000]
          flex items-center justify-center text-sm font-black
          ${isUser ? 'bg-blue-300' : 'bg-purple-300'}
        `}
      >
        {isUser ? '👤' : '🤖'}
      </div>

      {/* Bubble */}
      <div
        className={`
          max-w-[75%] rounded-xl px-4 py-3 border-3 border-black
          ${isUser
            ? 'bg-blue-400 text-white rounded-tr-none shadow-[3px_3px_0px_#000]'
            : 'bg-white text-gray-900 rounded-tl-none shadow-[3px_3px_0px_#000]'
          }
        `}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.content}
        </p>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function ChatPanel() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // --- Auto-scroll on new messages -------------------------------------------

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // --- Auto-resize textarea --------------------------------------------------

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    // Clamp between 1 line (~40px) and 4 lines (~120px)
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  // --- Send message ----------------------------------------------------------

  const sendMessage = useCallback(
    async (text) => {
      const content = (text ?? input).trim();
      if (!content || loading) return;

      const userMsg = { role: 'user', content };
      const updatedMessages = [...messages, userMsg];

      setMessages(updatedMessages);
      setInput('');
      setLoading(true);

      try {
        const res = await chatWithAI(updatedMessages);
        const reply = res?.reply ?? res?.data?.reply ?? res?.message ?? 'Sorry, I couldn\u2019t generate a response.';
        setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `⚠️ ${err.message || 'Something went wrong. Please try again.'}` },
        ]);
      } finally {
        setLoading(false);
        // Re-focus the textarea after response
        setTimeout(() => textareaRef.current?.focus(), 50);
      }
    },
    [input, messages, loading],
  );

  // --- Keyboard handling -----------------------------------------------------

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    },
    [sendMessage],
  );

  // --- Quick question --------------------------------------------------------

  const handleQuickQuestion = useCallback(
    (question) => {
      if (loading) return;
      sendMessage(question);
    },
    [loading, sendMessage],
  );

  // --- Clear chat ------------------------------------------------------------

  const clearChat = useCallback(() => {
    setMessages([]);
    setInput('');
    setLoading(false);
  }, []);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  const isEmpty = messages.length === 0;

  return (
    <section className="flex flex-col h-[calc(100vh-12rem)] max-h-[700px] w-full max-w-3xl mx-auto">
      {/* Header */}
      <div className="neu-card rounded-xl px-5 py-3 mb-4 flex items-center justify-between" style={{ boxShadow: '4px 4px 0px #000' }}>
        <h2 className="text-xl font-black flex items-center gap-2">
          🤖 AI Cooking Assistant
        </h2>
        {messages.length > 0 && (
          <button
            type="button"
            className="neu-btn bg-red-300 rounded-lg px-4 py-1.5 text-sm"
            onClick={clearChat}
            aria-label="Clear chat"
          >
            🗑️ Clear
          </button>
        )}
      </div>

      {/* Messages area */}
      <div className="neu-card rounded-xl flex-1 overflow-y-auto p-5 mb-4" style={{ boxShadow: '4px 4px 0px #000' }}>
        <AnimatePresence mode="popLayout">
          {/* Quick questions when empty */}
          {isEmpty && !loading && (
            <motion.div
              key="empty-state"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.3 } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="flex flex-col items-center justify-center h-full text-center"
            >
              <span className="text-5xl mb-4" aria-hidden="true">👨‍🍳</span>
              <h3 className="text-lg font-black mb-1">Ask me anything about cooking!</h3>
              <p className="text-sm text-gray-500 mb-6">I can help with techniques, substitutions, timing, and more.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="neu-btn bg-yellow-200 rounded-lg px-4 py-3 text-sm text-left hover:bg-yellow-300 whitespace-normal break-words leading-snug"
                    onClick={() => handleQuickQuestion(q)}
                  >
                    💬 {q}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Message list */}
          {messages.map((msg, i) => (
            <MessageBubble key={`${i}-${msg.role}`} message={msg} index={i} />
          ))}

          {/* Typing indicator */}
          {loading && <TypingIndicator key="typing" />}
        </AnimatePresence>

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="neu-card rounded-xl p-3 flex items-end gap-3" style={{ boxShadow: '4px 4px 0px #000' }}>
        <textarea
          ref={textareaRef}
          className="neu-input flex-1 rounded-lg px-4 py-2.5 text-sm bg-white resize-none overflow-hidden"
          placeholder="Ask a cooking question…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          style={{ minHeight: '40px', maxHeight: '120px' }}
          aria-label="Chat message input"
          disabled={loading}
        />
        <button
          type="button"
          className={`
            neu-btn rounded-lg px-5 py-2.5 text-sm shrink-0
            ${input.trim() && !loading
              ? 'bg-green-400 hover:bg-green-500'
              : 'bg-gray-200 cursor-not-allowed opacity-60'
            }
          `}
          disabled={!input.trim() || loading}
          onClick={() => sendMessage()}
          aria-label="Send message"
        >
          {loading ? (
            <svg
              className="animate-spin h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              />
            </svg>
          ) : (
            '📨 Send'
          )}
        </button>
      </div>
    </section>
  );
}
