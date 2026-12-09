/**
 * Diet Advisor: rule-based chat about your last scan, any of the 101 foods,
 * and your meal log. Conversations are kept in this browser.
 */

import React, { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import { ChatProvider, useChat } from '../context/ChatContext';

const PROMPTS = [
  'Is my last meal healthy?',
  'How am I doing today?',
  'What should I eat for dinner?',
  'Healthier alternatives to pizza',
  'Am I getting enough protein?',
];

/** Escape HTML, then apply **bold** and line breaks. */
function formatMessage(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>');
}

const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function Advisor() {
  const {
    conversations, currentConversation, messages,
    loadConversations, loadConversation, startNewConversation, sendMessage, deleteConversation,
  } = useChat();
  const [text, setText] = useState('');
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { loadConversations(); }, [loadConversations]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages]);

  const send = (value) => {
    if (!value.trim()) return;
    sendMessage(value);
    setText('');
    inputRef.current?.focus();
  };

  return (
    <div className="advisor page-enter">
      <aside className="convos" aria-label="Conversations">
        <button type="button" className="btn btn-ghost" onClick={startNewConversation}>
          <Icon name="plus" size={18} />New chat
        </button>
        {conversations.map((c) => (
          <div key={c.id} className={`convo${currentConversation?.id === c.id ? ' active' : ''}`}>
            <button type="button" className="convo-open" onClick={() => loadConversation(c.id)}>
              <span className="convo-title">{c.title}</span>
              <span className="muted small">{c.message_count} messages</span>
            </button>
            <button type="button" className="convo-del" onClick={() => deleteConversation(c.id)} aria-label={`Delete “${c.title}”`}>
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
      </aside>

      <section className="card chat">
        <div className="chat-top">
          <div>
            <h2 style={{ fontSize: '1.6rem' }}>Diet Advisor</h2>
            <p className="muted small">Rule-based · uses your profile and meal log</p>
          </div>
          {messages.length > 0 && (
            <button type="button" className="btn btn-ghost" onClick={startNewConversation}>
              <Icon name="plus" size={18} />New
            </button>
          )}
        </div>

        <div className="chat-scroll" aria-live="polite">
          {messages.length === 0 ? (
            <div className="chat-welcome">
              <Icon name="chat" size={40} strokeWidth={1.5} />
              <p>
                Ask about your last scanned meal, any of the 101 foods I know, or how your day and week are going.
              </p>
              <div className="prompt-chips">
                {PROMPTS.map((p) => (
                  <button key={p} type="button" className="chip" onClick={() => send(p)}>{p}</button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`bubble ${m.role}`}>
                <div dangerouslySetInnerHTML={{ __html: formatMessage(m.content) }} />
                <time dateTime={m.created_at}>{time(m.created_at)}</time>
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <label htmlFor="advisor-input" className="sr-only">Message</label>
          <textarea
            id="advisor-input"
            ref={inputRef}
            rows={1}
            value={text}
            placeholder="Ask about calories, portions, swaps…"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(text);
              }
            }}
          />
          <button type="submit" className="send" disabled={!text.trim()} aria-label="Send">
            <Icon name="send" />
          </button>
        </form>
      </section>
    </div>
  );
}

function AdvisorPage() {
  return (
    <ChatProvider>
      <Advisor />
    </ChatProvider>
  );
}

export default AdvisorPage;
