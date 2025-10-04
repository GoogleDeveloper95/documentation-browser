import React, { useState, useRef, useEffect } from 'react';
import type { ChatOptions } from '../types';
import ToggleSwitch from './ToggleSwitch';
import { BrainIcon, SearchIcon, BookIcon } from './icons/Icons';

interface ChatInputProps {
    onSendMessage: (message: string) => void;
    isLoading: boolean;
    options: ChatOptions;
    setOptions: (options: ChatOptions) => void;
}

const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading, options, setOptions }) => {
    const [message, setMessage] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [message]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (message.trim() && !isLoading) {
            onSendMessage(message.trim());
            setMessage('');
        }
    };
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };
    
    const handleOptionsChange = (newOptions: Partial<ChatOptions>) => {
        let updatedOptions = { ...options, ...newOptions };
        if (updatedOptions.useDeepSearch) {
            updatedOptions.useSearch = true;
        }
        setOptions(updatedOptions);
    };

    return (
        <div className="px-4 pb-4 bg-background">
            <form onSubmit={handleSubmit} className="w-full max-w-4xl mx-auto p-4 bg-surface rounded-xl shadow-lg">
                 <div className="flex items-start gap-4 mb-3 pb-3 border-b border-gray-600 flex-wrap">
                    <div className="flex gap-4">
                        <ToggleSwitch
                            id="thinking-toggle"
                            checked={options.useThinking}
                            onChange={(checked) => handleOptionsChange({ useThinking: checked })}
                            label={<><BrainIcon /> Thinking</>}
                        />
                        <ToggleSwitch
                            id="search-toggle"
                            checked={options.useSearch}
                            onChange={(checked) => handleOptionsChange({ useSearch: checked, useDeepSearch: checked ? options.useDeepSearch : false })}
                            label={<><SearchIcon /> Search</>}
                        />
                         <ToggleSwitch
                            id="deep-search-toggle"
                            checked={options.useDeepSearch}
                            onChange={(checked) => handleOptionsChange({ useDeepSearch: checked })}
                            disabled={!options.useSearch}
                            label={<><SearchIcon className="w-5 h-5 font-bold" /> Deep Search</>}
                        />
                    </div>
                     <div className="flex-grow min-w-full md:min-w-0 md:flex-grow-0">
                         <ToggleSwitch
                            id="book-gen-toggle"
                            checked={options.useBookGeneration}
                            onChange={(checked) => handleOptionsChange({ useBookGeneration: checked })}
                            label={<><BookIcon /> Generate Book</>}
                        />
                    </div>
                </div>

                {options.useBookGeneration && (
                    <div className="mb-3">
                        <label htmlFor="page-slider" className="block text-sm font-medium text-text-secondary mb-1">Number of Pages: {options.numPages}</label>
                        <input
                            id="page-slider"
                            type="range"
                            min="1"
                            max="75"
                            value={options.numPages}
                            onChange={(e) => handleOptionsChange({ numPages: parseInt(e.target.value, 10) })}
                            className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-primary"
                        />
                        <p className="text-xs text-on-surface mt-1">Note: Book generation may take several minutes, especially for a higher page count.</p>
                    </div>
                )}

                <div className="flex items-end">
                    <textarea
                        ref={textareaRef}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={options.useBookGeneration ? "Enter a book title or topic..." : "Type your message..."}
                        rows={1}
                        className="flex-grow bg-transparent text-text-primary placeholder-on-surface resize-none focus:outline-none max-h-48"
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !message.trim()}
                        className="ml-4 px-4 py-2 bg-primary text-white font-semibold rounded-md disabled:bg-gray-600 disabled:cursor-not-allowed hover:bg-secondary transition-colors"
                    >
                        Send
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ChatInput;