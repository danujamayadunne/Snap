'use client'

import { useState, useRef, useEffect } from 'react'
import { ArrowUp, Check, Copy, Loader2, PanelRightClose, PanelRightOpen, Trash2, Zap } from 'lucide-react'
import { Button } from './ui/button'
import { Input } from './ui/input'

interface Message {
    role: 'user' | 'assistant'
    content: string
}

const STARTERS = [
    'Outline an article on...',
    'Give me 5 punchy headlines',
    'Critique my writing tone',
]

export default function AIChat({ documentContent = '' }: { documentContent?: string }) {
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [copiedIdx, setCopiedIdx] = useState<number | null>(null)
    const [isCollapsed, setIsCollapsed] = useState(false)
    const bottomRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const sendMessage = async (textOverride?: string) => {
        const text = (textOverride ?? input).trim()
        if (!text || isLoading) return

        const nextMessages: Message[] = [...messages, { role: 'user', content: text }]
        setMessages([...nextMessages, { role: 'assistant', content: '' }])
        setInput('')
        setIsLoading(true)

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: nextMessages, documentContent }),
            })

            if (!response.ok || !response.body) {
                throw new Error('Failed to get response')
            }

            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let buffer = ''
            let assistantText = ''

            const updateLast = (chunk: string) => {
                assistantText += chunk
                setMessages((prev) => {
                    const updated = [...prev]
                    updated[updated.length - 1] = { role: 'assistant', content: assistantText }
                    return updated
                })
            }

            while (true) {
                const { done, value } = await reader.read()
                if (done) break

                buffer += decoder.decode(value, { stream: true })
                const lines = buffer.split('\n')
                buffer = lines.pop() || ''

                for (const line of lines) {
                    if (line.trim()) {
                        try {
                            const data = JSON.parse(line)
                            if (data.text) updateLast(data.text)
                        } catch {
                            // ignore partial line
                        }
                    }
                }
            }

            if (buffer.trim()) {
                try {
                    const data = JSON.parse(buffer)
                    if (data.text) updateLast(data.text)
                } catch {
                    // ignore
                }
            }
        } catch {
            setMessages((prev) => {
                const updated = [...prev]
                updated[updated.length - 1] = {
                    role: 'assistant',
                    content: 'Something went wrong. Please check your GEMINI_API_KEY and try again.',
                }
                return updated
            })
        } finally {
            setIsLoading(false)
        }
    }

    const handleCopy = async (content: string, idx: number) => {
        await navigator.clipboard.writeText(content)
        setCopiedIdx(idx)
        setTimeout(() => setCopiedIdx(null), 1500)
    }

    if (isCollapsed) {
        return (
            <aside className="w-11 shrink-0 border border-border/60 bg-card/50 backdrop-blur-sm flex flex-col items-center py-3 gap-3 rounded-2xl h-[calc(100vh-5.5rem)] transition-all duration-200">
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    onClick={() => setIsCollapsed(false)}
                    title="Expand Snap AI"
                    aria-label="Expand Snap AI"
                >
                    <PanelRightOpen className="h-4 w-4" />
                </Button>
                <button
                    type="button"
                    onClick={() => setIsCollapsed(false)}
                    className="flex flex-col items-center gap-2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer pt-1"
                    title="Open Snap AI"
                >
                    <Zap className="h-4 w-4 text-violet-500" />
                    <span className="text-[11px] font-medium tracking-tight [writing-mode:vertical-rl] rotate-180">
                        Snap AI
                    </span>
                </button>
            </aside>
        )
    }

    return (
        <aside className="w-80 shrink-0 border border-border/60 bg-card/50 backdrop-blur-sm flex flex-col rounded-2xl overflow-hidden h-[calc(100vh-5.5rem)] transition-all duration-200">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
                <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-violet-500" />
                    <span className="text-sm font-medium tracking-tight">Snap AI</span>
                </div>
                <div className="flex items-center gap-1">
                    {messages.length > 0 && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={() => setMessages([])}
                            title="Clear chat"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        onClick={() => setIsCollapsed(true)}
                        title="Collapse Snap AI"
                        aria-label="Collapse Snap AI"
                    >
                        <PanelRightClose className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-2 gap-4">
                        <div className="h-10 w-10 rounded-full bg-violet-500/10 flex items-center justify-center">
                            <Zap className="h-5 w-5 text-violet-500" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-medium">Writing Partner</p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Brainstorm ideas, ask for feedback, or draft sections alongside your document.
                            </p>
                        </div>
                        <div className="flex flex-col gap-1.5 w-full pt-2">
                            {STARTERS.map((starter) => (
                                <button
                                    key={starter}
                                    type="button"
                                    onClick={() => setInput(starter)}
                                    className="text-left text-xs px-3 py-2 rounded-xl border border-border/60 bg-background/60 hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                >
                                    {starter}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    messages.map((msg, idx) => (
                        <div
                            key={idx}
                            className={`flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                        >
                            <div
                                className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed max-w-[92%] whitespace-pre-wrap ${
                                    msg.role === 'user'
                                        ? 'bg-primary text-primary-foreground rounded-br-sm'
                                        : 'bg-muted/70 text-foreground rounded-bl-sm'
                                }`}
                            >
                                {msg.content || (
                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                        Thinking…
                                    </span>
                                )}
                            </div>
                            {msg.role === 'assistant' && msg.content && (
                                <button
                                    type="button"
                                    onClick={() => handleCopy(msg.content, idx)}
                                    className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground px-1 transition-colors cursor-pointer"
                                >
                                    {copiedIdx === idx ? (
                                        <>
                                            <Check className="h-3 w-3 text-emerald-500" />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3 w-3" />
                                            Copy
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    ))
                )}
                <div ref={bottomRef} />
            </div>

            <div className="p-3 border-t border-border/50 bg-background/40">
                <form
                    onSubmit={(e) => {
                        e.preventDefault()
                        sendMessage()
                    }}
                    className="flex items-center gap-1.5"
                >
                    <Input
                        type="text"
                        placeholder="Ask anything…"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        disabled={isLoading}
                        className="h-9 text-xs rounded-xl bg-background border-border/60 shadow-none focus-visible:ring-1"
                    />
                    <Button
                        type="submit"
                        size="icon"
                        disabled={!input.trim() || isLoading}
                        className="h-9 w-9 shrink-0 rounded-xl shadow-none"
                    >
                        {isLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <ArrowUp className="h-3.5 w-3.5" />
                        )}
                    </Button>
                </form>
            </div>
        </aside>
    )
}
