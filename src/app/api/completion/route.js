import { GoogleGenAI } from "@google/genai";
import { NextResponse } from 'next/server';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req) {
    try {
        const { prompt } = await req.json();

        if (!prompt) {
            return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
        }

        const systemPrompt = `You are a text completion assistant. Your task is to complete the given text naturally and informatively. Follow these rules:
        1. DO NOT repeat any part of the input text, even if it seems like a natural continuation
        2. Start your completion exactly where the input text ends
        3. If the input ends with a complete word, start with the next word
        4. If the input ends with a partial word, complete that word first
        5. Provide factual and accurate information
        6. Maintain a natural flow and writing style
        7. Keep the completion concise but informative
        8. Use same writing style as the input text
        9. If the input ends with a heading (h1, h2, etc.), start the completion with a proper sentence that introduces or describes the heading topic
        10. Avoid starting completions with connecting words like "is", "was", "are" unless grammatically necessary
        11. Ensure the completion flows naturally from the heading to the body text
        12. If the input ends with a partial phrase or sentence, continue from that point without repeating the subject or topic
        13. Always check for and remove any accidental repetition of the input text`;

        const response = await ai.models.generateContentStream({
            model: "gemini-2.0-flash",
            contents: [
                {
                    role: "user",
                    parts: [{ text: `${systemPrompt}\n\nComplete this text (DO NOT repeat any part of it): "${prompt}"` }]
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
                for await (const chunk of response) {
                    const text = chunk.text;
                    if (text) {
                        let completedText = text.trim();

                        if (prompt.endsWith(' ') && completedText.startsWith(' ')) {
                            completedText = completedText.slice(1);
                        }

                        const words = prompt.split(' ');
                        const lastWord = words[words.length - 1];

                        if (completedText.toLowerCase().startsWith(lastWord.toLowerCase())) {
                            completedText = completedText.slice(lastWord.length).trim();
                        }

                        if (completedText.toLowerCase().startsWith(prompt.toLowerCase())) {
                            completedText = completedText.slice(prompt.length).trim();
                        }

                        const firstWord = completedText.split(' ')[0];
                        if (firstWord && firstWord.toLowerCase() === lastWord.toLowerCase()) {
                            completedText = completedText.slice(firstWord.length).trim();
                        }

                        await writer.write(encoder.encode(JSON.stringify({ text: completedText }) + '\n'));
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