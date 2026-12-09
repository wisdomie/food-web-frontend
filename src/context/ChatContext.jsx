/**
 * Chat Context
 *
 * Manages Diet Advisor conversations. Replies come from the rule-based
 * advisor in lib/chatAdvisor and conversations are saved in this browser.
 */

import React, { createContext, useContext, useState, useCallback } from 'react';
import { respond } from '../lib/chatAdvisor';
import {
  createConversation,
  deleteConversation as removeConversation,
  getConversations,
  getLastAnalysis,
  getMeals,
  saveConversation,
} from '../lib/storage';
import { useUser } from './UserContext';

const ChatContext = createContext(null);

const TITLE_LENGTH = 40;

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const { profile } = useUser();
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const loadConversations = useCallback(() => {
    setConversations(getConversations().map((c) => ({ ...c, message_count: c.messages.length })));
  }, []);

  const loadConversation = useCallback((conversationId) => {
    const conversation = getConversations().find((c) => c.id === conversationId);
    if (conversation) {
      setCurrentConversation(conversation);
      setMessages(conversation.messages);
    }
  }, []);

  const startNewConversation = useCallback(() => {
    setCurrentConversation(null);
    setMessages([]);
  }, []);

  const sendMessage = useCallback((messageText) => {
    const text = messageText.trim();
    if (!text) return;

    const now = new Date().toISOString();
    const reply = respond(text, { profile, meals: getMeals(), lastAnalysis: getLastAnalysis() });
    const newMessages = [
      ...messages,
      { id: `${Date.now()}-u`, role: 'user', content: text, created_at: now },
      { id: `${Date.now()}-a`, role: 'assistant', content: reply, created_at: now },
    ];

    const title = text.length > TITLE_LENGTH ? `${text.slice(0, TITLE_LENGTH)}…` : text;
    const conversation = { ...(currentConversation || createConversation(title)), messages: newMessages };
    saveConversation(conversation);
    setCurrentConversation(conversation);
    setMessages(newMessages);
    loadConversations();
  }, [messages, currentConversation, profile, loadConversations]);

  const deleteConversation = useCallback((conversationId) => {
    removeConversation(conversationId);
    loadConversations();
    if (currentConversation?.id === conversationId) {
      startNewConversation();
    }
  }, [currentConversation, loadConversations, startNewConversation]);

  const value = {
    conversations,
    currentConversation,
    messages,
    loadConversations,
    loadConversation,
    startNewConversation,
    sendMessage,
    deleteConversation,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export default ChatContext;
