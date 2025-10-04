import { useState, useEffect, useCallback, useRef } from 'react';
import type { ChatMessage, ChatSession, ChatOptions } from '../types';
import { generateResponse } from '../services/geminiService';

const STORAGE_ENDPOINT = '/.netlify/functions/storage';

export const useChat = () => {
    const [sessions, setSessions] = useState<Record<string, ChatSession>>({});
    const [currentChatId, setCurrentChatId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const sessionsRef = useRef(sessions);
    useEffect(() => {
        sessionsRef.current = sessions;
    }, [sessions]);

    const saveSessions = useCallback(async (updatedSessions: Record<string, ChatSession>) => {
        try {
            const response = await fetch(STORAGE_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedSessions),
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save sessions');
            }
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'Could not save session.';
            console.error("Failed to save chat history to Netlify Blobs", e);
            setError(errorMessage);
        }
    }, []);

    const startNewChat = useCallback(async () => {
        const newId = new Date().toISOString();
        const newSession: ChatSession = {
            id: newId,
            title: 'New Chat',
            messages: [],
            options: { useThinking: true, useSearch: false, useDeepSearch: false, useBookGeneration: false, numPages: 10 },
        };
        const updatedSessions = { ...sessionsRef.current, [newId]: newSession };
        setSessions(updatedSessions);
        setCurrentChatId(newId);
        await saveSessions(updatedSessions);
        return newSession;
    }, [saveSessions]);

    useEffect(() => {
        const loadHistory = async () => {
            setIsLoading(true);
            try {
                const response = await fetch(STORAGE_ENDPOINT);
                if (!response.ok) {
                   const errorData = await response.json();
                   throw new Error(errorData.error || 'Failed to fetch history');
                }
                const savedSessions = await response.json();
                
                if (savedSessions && Object.keys(savedSessions).length > 0) {
                    setSessions(savedSessions);
                    const mostRecentSessionId = Object.keys(savedSessions).sort((a, b) => b.localeCompare(a))[0];
                    setCurrentChatId(mostRecentSessionId);
                } else {
                    await startNewChat();
                }
            } catch (e) {
                const errorMessage = e instanceof Error ? e.message : 'Could not load history.';
                console.error("Failed to load chat history from Netlify Blobs", e);
                setError(errorMessage);
                await startNewChat();
            } finally {
                setIsLoading(false);
            }
        };
        loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const updateCurrentSession = useCallback(async (updatedSessionData: Partial<ChatSession>) => {
        if (!currentChatId || !sessionsRef.current[currentChatId]) return;
        
        const newSession = { ...sessionsRef.current[currentChatId], ...updatedSessionData };
        const updatedSessions = { ...sessionsRef.current, [currentChatId]: newSession };
        
        setSessions(updatedSessions);
        await saveSessions(updatedSessions);
    }, [currentChatId, saveSessions]);

    const sendMessage = async (message: string) => {
        if (!currentChatId || !sessions[currentChatId]) return;

        const currentSession = sessions[currentChatId];
        const userMessage: ChatMessage = { role: 'user', content: message };
        
        const updatedMessages = [...currentSession.messages, userMessage];
        const updatedSession = { 
            ...currentSession, 
            messages: updatedMessages,
            title: currentSession.messages.length === 0 ? message.substring(0, 30) : currentSession.title,
         };
        
        const newSessions = { ...sessions, [currentChatId]: updatedSession };
        setSessions(newSessions);
        setIsLoading(true);
        setError(null);

        let finalSessions = newSessions;
        try {
            const { text, sources, isBook, bookContent } = await generateResponse(message, currentSession.messages, currentSession.options);
            const modelMessage: ChatMessage = { role: 'model', content: text, sources, isBook, bookContent };
            
            const finalMessages = [...updatedMessages, modelMessage];
            const finalSession = { ...updatedSession, messages: finalMessages };
            finalSessions = { ...sessions, [currentChatId]: finalSession };

            setSessions(finalSessions);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(errorMessage);
            const errorBotMessage: ChatMessage = { role: 'model', content: `Sorry, something went wrong: ${errorMessage}` };
            
            const finalMessages = [...updatedMessages, errorBotMessage];
            const finalSession = { ...updatedSession, messages: finalMessages };
            finalSessions = { ...sessions, [currentChatId]: finalSession };
            setSessions(finalSessions);
        } finally {
            await saveSessions(finalSessions);
            setIsLoading(false);
        }
    };
    
    const deleteChat = async (sessionId: string) => {
        const currentSessions = sessionsRef.current;
        if (!currentSessions[sessionId]) return;

        const updatedSessions = { ...currentSessions };
        delete updatedSessions[sessionId];
        
        setSessions(updatedSessions);
        await saveSessions(updatedSessions);

        if (currentChatId === sessionId) {
            const nextSessionId = Object.keys(updatedSessions).sort((a, b) => b.localeCompare(a))[0] || null;
            if (nextSessionId) {
                setCurrentChatId(nextSessionId);
            } else {
                await startNewChat();
            }
        }
    };

    const loadChat = (sessionId: string) => {
        if (sessions[sessionId]) {
            setCurrentChatId(sessionId);
        }
    };

    const setChatOptions = (options: ChatOptions) => {
        updateCurrentSession({ options });
    }

    const currentSession = currentChatId ? sessions[currentChatId] : null;

    return {
        sessions,
        currentSession,
        isLoading,
        error,
        sendMessage,
        startNewChat,
        deleteChat,
        loadChat,
        setChatOptions,
    };
};
