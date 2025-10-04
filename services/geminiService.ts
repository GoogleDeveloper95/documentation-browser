import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import type { ChatMessage, ChatOptions, Source } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const formatHistory = (messages: ChatMessage[]) => {
    return messages.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }]
    }));
};

const extractSources = (response: GenerateContentResponse): Source[] => {
    const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
    if (!groundingMetadata?.groundingChunks) {
        return [];
    }
    return groundingMetadata.groundingChunks
        .filter(chunk => chunk.web?.uri && chunk.web?.title)
        .map(chunk => ({
            uri: chunk.web.uri as string,
            title: chunk.web.title as string,
        }));
};

const assembleBookHtml = (title: string, toc: any[], chapterContents: string[]): string => {
    const styles = `
        body {
            font-family: 'Times New Roman', serif;
            line-height: 1.6;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f9f9f9;
            color: #333;
        }
        .book-container {
            background-color: white;
            padding: 40px;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
            border-radius: 8px;
        }
        .book-title {
            text-align: center;
            color: #2c3e50;
            font-size: 2.5em;
            margin-bottom: 20px;
            border-bottom: 3px solid #3498db;
            padding-bottom: 20px;
        }
        .table-of-contents {
            background-color: #ecf0f1;
            padding: 30px;
            border-radius: 8px;
            margin-bottom: 40px;
        }
        .toc-title {
            color: #2c3e50;
            font-size: 1.8em;
            margin-bottom: 20px;
            text-align: center;
        }
        .toc-list {
            list-style-type: none;
            padding-left: 0;
        }
        .toc-list li {
            margin-bottom: 10px;
            font-size: 1.1em;
            color: #34495e;
        }
        .chapter-content {
            margin-bottom: 40px;
        }
        .page-break {
            page-break-before: always;
        }
        h2 {
            color: #2c3e50;
            font-size: 2em;
            margin-bottom: 20px;
            border-bottom: 2px solid #3498db;
            padding-bottom: 10px;
        }
        h3 {
            color: #34495e;
            font-size: 1.5em;
            margin: 30px 0 15px 0;
            border-left: 4px solid #3498db;
            padding-left: 15px;
        }
        p { margin-bottom: 15px; }
        ul, ol { padding-left: 20px; margin-bottom: 15px; }
    `;

    const tocHtml = toc.map(chapter => `<li>${chapter.title}</li>`).join('');

    const bodyContent = `
        <div class="book-container">
            <h1 class="book-title">${title}</h1>
            <div class="table-of-contents">
                <h2 class="toc-title">Table of Contents</h2>
                <ul class="toc-list">${tocHtml}</ul>
            </div>
            ${chapterContents.map(content => `<div class="chapter-content">${content}</div>`).join('<div class="page-break"></div>')}
        </div>
    `;

    return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${title}</title>
            <style>${styles}</style>
        </head>
        <body>${bodyContent}</body>
        </html>
    `;
};


const generateBook = async (prompt: string, options: ChatOptions) => {
    const { numPages, useSearch } = options;
    const model = 'gemini-2.5-flash';
    let allSources: Source[] = [];

    const config: any = {};
    if (useSearch) {
        config.tools = [{ googleSearch: {} }];
    }

    const tocPrompt = `Create a detailed table of contents for a ${numPages}-page book about "${prompt}". The book should be comprehensive and well-structured. Provide the output in JSON format. The root object should have a "chapters" key, which is an array of objects. Each chapter object must have "title" (string, e.g., "Chapter 1: Introduction") and "topics" (array of strings, e.g., ["History of the subject", "Key concepts"]).`;
    
    const tocResponse = await ai.models.generateContent({
        model,
        contents: tocPrompt,
        config: {
            ...config,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    chapters: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                title: { type: Type.STRING },
                                topics: { type: Type.ARRAY, items: { type: Type.STRING } }
                            },
                            required: ['title', 'topics']
                        }
                    }
                }
            }
        }
    });
    
    allSources.push(...extractSources(tocResponse));

    let toc;
    try {
        const parsedText = tocResponse.text.trim();
        toc = JSON.parse(parsedText).chapters;
        if (!Array.isArray(toc)) throw new Error("Parsed TOC is not an array.");
    } catch (e) {
        console.error("Failed to parse TOC:", e, "Raw text:", tocResponse.text);
        return { text: `Error: Failed to generate a valid table of contents. Please try again.`, sources: allSources };
    }

    const chapterContents: string[] = [];
    for (const chapter of toc) {
        const chapterPrompt = `You are an expert author. Write the content for a chapter titled "${chapter.title}" for a book about "${prompt}". The chapter should cover the following topics in detail: ${chapter.topics.join(', ')}. The output must be well-formatted HTML. Use appropriate tags like <h2> for the chapter title, <h3> for sections, <p> for paragraphs, <ul>, <ol>, <li> for lists, and <strong> or <em> for emphasis. Do not include <html>, <head>, or <body> tags. Start directly with the <h2> tag for the chapter title.`;

        const chapterResponse = await ai.models.generateContent({
            model,
            contents: chapterPrompt,
            config
        });
        
        chapterContents.push(chapterResponse.text);
        allSources.push(...extractSources(chapterResponse));
    }

    const bookHtml = assembleBookHtml(prompt, toc, chapterContents);
    const uniqueSources = Array.from(new Map(allSources.map(s => [s.uri, s])).values());
    
    return {
        text: `I have generated the book "${prompt}". You can download it now.`,
        sources: uniqueSources,
        isBook: true,
        bookContent: bookHtml
    };
}


export const generateResponse = async (
    latestMessage: string,
    history: ChatMessage[],
    options: ChatOptions
): Promise<{ text: string, sources: Source[], isBook?: boolean, bookContent?: string }> => {
    
    if (options.useBookGeneration) {
        return generateBook(latestMessage, options);
    }
    
    const model = 'gemini-2.5-flash';
    const contents = [...formatHistory(history), { role: 'user', parts: [{ text: latestMessage }] }];

    const config: any = {};
    if (!options.useThinking) {
        config.thinkingConfig = { thinkingBudget: 0 };
    }
    if (options.useSearch || options.useDeepSearch) {
        config.tools = [{ googleSearch: {} }];
    }

    try {
        const initialResponse = await ai.models.generateContent({ model, contents, config });
        let text = initialResponse.text;
        let sources = extractSources(initialResponse);

        if (options.useDeepSearch && text) {
            const deepSearchPrompt = `Based on the following information:\n\n"${text}"\n\nProvide a more detailed, in-depth, and comprehensive analysis regarding the original query: "${latestMessage}". Synthesize the information and expand on the key points.`;
            
            const deepContents = [...contents, { role: 'model', parts: [{ text }] }, { role: 'user', parts: [{text: deepSearchPrompt}] }];
            const deepResponse = await ai.models.generateContent({ model, contents: deepContents, config });

            text = deepResponse.text;
            const deepSources = extractSources(deepResponse);
            const allSources = [...sources, ...deepSources];
            const uniqueSources = Array.from(new Map(allSources.map(s => [s.uri, s])).values());
            sources = uniqueSources;
        }

        if (!text) {
             throw new Error("Received an empty response from the API.");
        }

        return { text, sources };

    } catch (error) {
        console.error("Error generating response from Gemini API:", error);
        if (error instanceof Error) {
            return { text: `Error: ${error.message}`, sources: [] };
        }
        return { text: "An unknown error occurred.", sources: [] };
    }
};