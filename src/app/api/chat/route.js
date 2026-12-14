import { GoogleGenAI } from "@google/genai";
import { NextResponse } from 'next/server';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req) {
    try {
        const { messages = [], documentContent = '' } = await req.json();

        if (!messages.length) {
            return NextResponse.json({ error: 'Messages are required' }, { status: 400 });
        }

        const trimmedNote = typeof documentContent === 'string' ? documentContent.trim().slice(0, 12000) : '';
        const noteContext = trimmedNote
            ? `\n\nCurrent document/note content (use this as context when answering, critiquing, or drafting):\n"""\n${trimmedNote}\n"""`
            : '\n\nThe current document is empty.';

        const systemInstruction = `You are Snap AI, a thoughtful, concise writing partner inside a minimalist document editor.
Help the user brainstorm, outline, critique, research, or refine their writing.
Keep answers clear, structured, and easy to skim. Use short paragraphs or bullet points when helpful.${noteContext}`;

        const contents = messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
        }));

        const response = await ai.models.generateContentStream({
            model: "gemini-3.5-flash-lite",
            contents,
            config: {
                systemInstruction,
                temperature: 0.5,
                topK: 30,
                topP: 0.9,
                maxOutputTokens: 1024,
            }
        });

        const stream = new TransformStream();
        const writer = stream.writable.getWriter();
        const encoder = new TextEncoder();

        (async () => {
            try {
                for await (const chunk of response) {
                    const text = chunk.text;
                    if (text) {
                        await writer.write(encoder.encode(JSON.stringify({ text }) + '\n'));
                    }
                }
            } catch (error) {
                console.error('Chat stream error:', error);
            } finally {
                await writer.close();
            }
        })();

        return new Response(stream.readable, {
            headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
            },
        });
    } catch (error) {
        console.error('Error in chat:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
