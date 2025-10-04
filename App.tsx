import React, { useState, useRef, useEffect } from 'react';
import { useChat } from './hooks/useChat';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import HistoryPanel from './components/HistoryPanel';
import { BotIcon, ThinkingIcon, HamburgerIcon } from './components/icons/Icons';

const App: React.FC = () => {
    const {
        sessions,
        currentSession,
        isLoading,
        sendMessage,
        startNewChat,
        deleteChat,
        loadChat,
        setChatOptions,
    } = useChat();
    
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const chatContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [currentSession?.messages, isLoading]);

    return (
        <div className="h-screen w-screen bg-background text-text-primary flex overflow-hidden">
            <HistoryPanel
                sessions={sessions}
                currentSessionId={currentSession?.id || null}
                onNewChat={startNewChat}
                onLoadChat={loadChat}
                onDeleteChat={deleteChat}
                isOpen={isHistoryOpen}
            />
            
            <div className="flex flex-col flex-grow h-full">
                <header className="flex items-center p-4 border-b border-gray-800 lg:hidden">
                    <button onClick={() => setIsHistoryOpen(!isHistoryOpen)} className="p-2 rounded-md hover:bg-surface">
                        <HamburgerIcon />
                    </button>
                    <h1 className="text-lg font-semibold ml-4 truncate">{currentSession?.title || 'Chat'}</h1>
                </header>

                <main ref={chatContainerRef} className="flex-grow overflow-y-auto">
                    {currentSession && currentSession.messages.length > 0 ? (
                        currentSession.messages.map((msg, index) => (
                            <ChatMessage key={index} message={msg} />
                        ))
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-on-surface">
                            <BotIcon className="w-16 h-16 mb-4"/>
                            <h1 className="text-2xl font-bold">How can I help you today?</h1>
                        </div>
                    )}
                    {isLoading && (
                        <div className="py-6 px-4 flex gap-4 bg-surface">
                            <div className="w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center bg-gray-600 text-white">
                                <ThinkingIcon />
                            </div>
                            <div className="flex items-center">
                               <p className="text-text-primary">Thinking...</p>
                            </div>
                        </div>
                    )}
                </main>
                
                {currentSession && (
                    <ChatInput
                        onSendMessage={sendMessage}
                        isLoading={isLoading}
                        options={currentSession.options}
                        setOptions={setChatOptions}
                    />
                )}
            </div>
             {isHistoryOpen && <div onClick={() => setIsHistoryOpen(false)} className="fixed inset-0 bg-black/50 z-10 lg:hidden"></div>}
        </div>
    );
};

export default App;
