import { getStore } from "@netlify/blobs";
import type { Handler, HandlerEvent, HandlerContext } from "@netlify/functions";

const storeName = "chat-sessions-store";
const blobKey = "sessions-history";

const handler: Handler = async (event: HandlerEvent, context: HandlerContext) => {
    // Standard CORS headers
    const headers = {
        "Access-Control-Allow-Origin": "*", // Or your specific domain for better security
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    };

    // Respond to preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    const store = getStore(storeName);

    try {
        if (event.httpMethod === 'GET') {
            const data = await store.get(blobKey, { type: 'json' });
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify(data || {}),
            };
        } 
        
        if (event.httpMethod === 'POST') {
            if (!event.body) {
                return { statusCode: 400, headers, body: 'Request body is missing.' };
            }
            const sessions = JSON.parse(event.body);
            await store.setJSON(blobKey, sessions);
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ success: true }),
            };
        }
        
        return { statusCode: 405, headers, body: 'Method Not Allowed' };

    } catch (error) {
        console.error("Error in storage function:", error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: error instanceof Error ? error.message : 'An internal server error occurred.' 
            }),
        };
    }
};

export { handler };
