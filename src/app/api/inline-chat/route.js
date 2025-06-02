import { GoogleGenAI } from "@google/genai";
import { NextResponse } from 'next/server';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req) {
    try {
        const { prompt, selectedText } = await req.json()

        if (!prompt) {
            return NextResponse.json(
                { error: 'Missing prompt' },
                { status: 400 }
            )
        }

        const systemPrompt = `You are a text editing assistant. Your task is to edit or generate text according to the user's request. Follow these rules:
        1. Respond with ONLY the text, nothing else
        2. Do not wrap the response in quotes
        3. If editing existing text, maintain the original meaning and context
        4. Keep the same writing style
        5. Make the requested changes precisely
        6. Do not add any explanations or notes
        7. Do not repeat or duplicate any text
        8. If no text is provided to edit, generate new text based on the user's request`;

        const response = await ai.models.generateContentStream({
            model: "gemini-2.0-flash",
            contents: [
                {
                    role: "user",
                    parts: [{ text: `${systemPrompt}\n\n${selectedText ? `Text to edit: ${selectedText}\n\n` : ''}User request: ${prompt}` }]
                }
            ],
            generationConfig: {
                temperature: 0.2,
                topK: 10,
                topP: 0.7,
                maxOutputTokens: 1024,
            }
        });

        const stream = new TransformStream();
        const writer = stream.writable.getWriter();
        const encoder = new TextEncoder();

        (async () => {
            try {
                let accumulatedText = '';
                for await (const chunk of response) {
                    const text = chunk.text;
                    if (text) {
                        const cleanText = text.replace(/^["']|["']$/g, '');
                        accumulatedText = cleanText;
                        await writer.write(encoder.encode(JSON.stringify({ text: accumulatedText }) + '\n'));
                    }
                }
            } catch (error) {
                console.error('Stream processing error:', error);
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
        console.error('Error in inline chat:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
} 