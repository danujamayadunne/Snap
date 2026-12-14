import { GoogleGenAI } from "@google/genai";
import { NextResponse } from 'next/server';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const STYLE_INSTRUCTIONS = {
    natural: 'Preserve the original voice and tone unless the instruction asks to change it.',
    concise: 'Aim for crisp, concise phrasing with zero fluff.',
    professional: 'Use a polished, clear, professional tone.',
    casual: 'Use a natural, conversational tone.',
    creative: 'Use vivid, engaging, and expressive phrasing.',
    technical: 'Use precise, structured technical language.',
};

export async function POST(req) {
    try {
        const { prompt, selectedText, style = 'natural', context = '' } = await req.json();

        if (!prompt || !prompt.trim()) {
            return NextResponse.json(
                { error: 'Missing prompt' },
                { status: 400 }
            );
        }

        const styleGuide = STYLE_INSTRUCTIONS[style] || STYLE_INSTRUCTIONS.natural;

        const systemInstruction = `You are Snap, a precision inline text editor embedded in a document.
Your job is to transform the selected text (or generate new text at the cursor) according to the user's instruction.

Strict rules:
1. Output ONLY the final replacement or generated text — nothing else.
2. Never include preamble ("Here is..."), explanations, notes, or surrounding quotes.
3. Preserve the original meaning, facts, and formatting intent unless explicitly asked to change them.
4. If no selected text is provided, generate clean text that fits naturally into the surrounding document.
5. Style guidance: ${styleGuide}`;

        const userMessage = [
            context ? `Document context (for tone/reference only, do not repeat):\n${context.slice(0, 1500)}\n` : '',
            selectedText ? `Selected text to edit:\n${selectedText}\n` : 'No text selected (insert at cursor).\n',
            `Instruction: ${prompt}`
        ].filter(Boolean).join('\n');

        const response = await ai.models.generateContentStream({
            model: "gemini-3.5-flash-lite",
            contents: [
                {
                    role: "user",
                    parts: [{ text: userMessage }]
                }
            ],
            config: {
                systemInstruction,
                temperature: 0.25,
                topK: 20,
                topP: 0.85,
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
        console.error('Error in inline chat:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
