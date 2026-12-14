import { GoogleGenAI } from "@google/genai";
import { NextResponse } from 'next/server';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const STYLE_INSTRUCTIONS = {
    natural: 'Match the exact voice, tone, tense, and rhythm of the existing text seamlessly.',
    concise: 'Be crisp, direct, and economical with words. Say more with less and avoid filler.',
    professional: 'Use a polished, articulate, and executive-ready tone with clear structure.',
    casual: 'Use a warm, conversational, and effortless human tone.',
    creative: 'Use vivid imagery, engaging cadence, and expressive, original phrasing.',
    technical: 'Use precise terminology, logical clarity, and structured technical explanations.',
};

export async function POST(req) {
    try {
        const { prompt, style = 'natural' } = await req.json();

        if (!prompt || !prompt.trim()) {
            return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
        }

        const styleGuide = STYLE_INSTRUCTIONS[style] || STYLE_INSTRUCTIONS.natural;

        // Keep only the most recent ~3000 chars for fast, low-budget context
        const contextWindow = prompt.length > 3000 ? prompt.slice(-3000) : prompt;

        const systemInstruction = `You are Snap, an intelligent inline writing copilot embedded inside a rich-text editor.
Your sole job is to seamlessly continue the user's text from the exact character where their cursor sits.

Strict rules:
1. Output ONLY the continuation text — never repeat, echo, or paraphrase any part of the user's existing text.
2. Never wrap your output in quotes, markdown fences, or meta-commentary.
3. Spacing & word boundaries:
   - If the text ends mid-word (e.g. "implem"), complete that word immediately with NO leading space (e.g. "entation of...").
   - If the text ends with a complete word and NO trailing space, begin with a single leading space if the next token is a word.
   - If the text already ends with a space or newline, do NOT add an extra leading space.
4. Line & paragraph flow:
   - Continue inline on the SAME line/sentence by default.
   - Only start on a new line if the text ends with a standalone heading/title or a completed paragraph where a new paragraph is clearly needed.
5. Length & quality:
   - Write 1 to 3 natural, high-signal sentences that move the thought forward.
   - Maintain factual accuracy and logical coherence.
6. Writing style: ${styleGuide}`;

        const response = await ai.models.generateContentStream({
            model: "gemini-3.5-flash-lite",
            contents: [
                {
                    role: "user",
                    parts: [{ text: contextWindow }]
                }
            ],
            config: {
                systemInstruction,
                temperature: 0.35,
                topK: 25,
                topP: 0.85,
                maxOutputTokens: 300,
            }
        });

        const stream = new TransformStream();
        const writer = stream.writable.getWriter();
        const encoder = new TextEncoder();

        (async () => {
            try {
                let isFirstChunk = true;
                for await (const chunk of response) {
                    let text = chunk.text;
                    if (!text) continue;

                    if (isFirstChunk) {
                        isFirstChunk = false;
                        // Guard against accidental echo of the prompt's tail
                        if (text.startsWith(contextWindow)) {
                            text = text.slice(contextWindow.length);
                        }
                        if (contextWindow.endsWith(' ') && text.startsWith(' ')) {
                            text = text.slice(1);
                        }
                    }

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
        console.error('Error:', error);
        return NextResponse.json(
            { error: 'Failed to generate content' },
            { status: 500 }
        );
    }
}
