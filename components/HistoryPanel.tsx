import React from 'react';
import type { ChatSession } from '../types';
import { PlusIcon, TrashIcon } from './icons/Icons';

interface HistoryPanelProps {
    sessions: Record<string, ChatSession>;
    currentSessionId: string | null;
    onNewChat: () => void;
    onLoadChat: (sessionId: string) => void;
    onDeleteChat: (sessionId: string) => void;
    isOpen: boolean;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({
    sessions,
    currentSessionId,
    onNewChat,
    onLoadChat,
    onDeleteChat,
    isOpen
}) => {
    // FIX: Explicitly type `a` and `b` as ChatSession to fix type inference issue.
    const sessionList = Object.values(sessions).sort((a: ChatSession, b: ChatSession) => b.id.localeCompare(a.id));

    return (
        <div className={`absolute lg:relative z-20 h-full bg-surface text-text-primary flex flex-col transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 w-64`}>
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
                <h2 className="text-lg font-semibold">History</h2>
                <button
                    onClick={onNewChat}
                    className="flex items-center justify-center p-2 rounded-md hover:bg-gray-700 transition-colors"
                    title="New Chat"
                >
                    <PlusIcon className="w-5 h-5" />
                </button>
            </div>
            <div className="flex-grow overflow-y-auto">
                <ul className="p-2 space-y-1">
                    {sessionList.map((session) => (
                        <li key={session.id}>
                            <div
                                onClick={() => onLoadChat(session.id)}
                                className={`group flex items-center justify-between p-2 text-sm rounded-md cursor-pointer transition-colors ${
                                    currentSessionId === session.id ? 'bg-primary text-white' : 'hover:bg-gray-700'
                                }`}
                            >
                                <span className="truncate flex-grow">{session.title}</span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDeleteChat(session.id);
                                    }}
                                    className={`p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity ${currentSessionId === session.id ? 'hover:bg-secondary' : 'hover:bg-gray-600'}`}
                                >
                                    <TrashIcon />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="p-4 border-t border-gray-700 text-center text-xs text-on-surface">
                Gemini Pro Chat
            </div>
        </div>
    );
};

export default HistoryPanel;