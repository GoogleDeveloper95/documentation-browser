import React from 'react';
import type { ChatMessage as ChatMessageType } from '../types';
import { UserIcon, BotIcon, LinkIcon, BookIcon } from './icons/Icons';

interface ChatMessageProps {
    message: ChatMessageType;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
    const { role, content, sources, isBook, bookContent } = message;
    const isModel = role === 'model';

    const handleDownload = () => {
        if (!bookContent) return;
        const blob = new Blob([bookContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const safeTitle = content.replace(/[^a-z0-9]/gi, '_').toLowerCase().substring(0, 50);
        a.download = `${safeTitle || 'generated_book'}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };


    return (
        <div className={`py-6 px-4 flex gap-4 ${isModel ? 'bg-surface' : ''}`}>
            <div className="w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center bg-gray-600 text-white">
                {isModel ? <BotIcon className="w-6 h-6" /> : <UserIcon className="w-6 h-6" />}
            </div>
            <div className="flex flex-col flex-grow">
                <p className="text-text-primary whitespace-pre-wrap">{content}</p>

                {isBook && bookContent && (
                    <div className="mt-4">
                        <button
                            onClick={handleDownload}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white font-semibold rounded-md hover:bg-secondary transition-colors"
                        >
                            <BookIcon className="w-5 h-5" />
                            Download Book
                        </button>
                    </div>
                )}

                {sources && sources.length > 0 && (
                    <div className="mt-4">
                        <h4 className="text-sm font-semibold text-on-surface mb-2">Sources:</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {sources.map((source, index) => (
                                <a
                                    key={index}
                                    href={source.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-start gap-2 p-2 bg-gray-800 rounded-md hover:bg-gray-700 transition-colors text-sm"
                                >
                                    <LinkIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-primary" />
                                    <span className="text-text-secondary truncate" title={source.title}>{source.title}</span>
                                </a>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatMessage;