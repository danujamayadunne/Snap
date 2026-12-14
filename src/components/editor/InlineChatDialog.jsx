'use client'

import { useState } from 'react'
import { ArrowUp, Zap } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '../ui/textarea'

const QUICK_ACTIONS = [
    { label: 'Improve', prompt: 'Improve clarity, flow, and word choice while keeping the meaning' },
    { label: 'Fix grammar', prompt: 'Fix any grammar, spelling, and punctuation issues' },
    { label: 'Shorter', prompt: 'Make this more concise without losing key information' },
    { label: 'Expand', prompt: 'Expand on this with more helpful detail and depth' },
    { label: 'Professional', prompt: 'Rewrite in a polished, professional tone' },
]

export default function InlineChatDialog({ isOpen, onClose, onSubmit, selectedText }) {
    const [prompt, setPrompt] = useState('')

    const handleSubmit = async (customPrompt) => {
        const finalPrompt = (customPrompt ?? prompt).trim()
        if (!finalPrompt) return
        setPrompt('')
        await onSubmit(finalPrompt)
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[480px] p-0 gap-0 overflow-hidden border-border/60 shadow-xl rounded-2xl">
                <DialogHeader className="px-4 pt-4 pb-2">
                    <DialogTitle className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <Zap className="h-4 w-4 text-violet-500" />
                        {selectedText ? 'Edit selection with AI' : 'Write with AI'}
                    </DialogTitle>
                </DialogHeader>

                {selectedText && (
                    <div className="mx-4 mb-2 rounded-lg bg-muted/50 border border-border/50 px-3 py-2 text-xs text-muted-foreground line-clamp-3">
                        {selectedText}
                    </div>
                )}

                <div className="px-4 py-2">
                    <Textarea
                        autoFocus
                        rows={3}
                        placeholder={selectedText ? 'How should AI edit this text?' : 'What would you like AI to write?'}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault()
                                handleSubmit()
                            }
                        }}
                        className="resize-none border-border/60 bg-background/50 focus-visible:ring-1 text-sm rounded-xl"
                    />
                </div>

                {selectedText && (
                    <div className="px-4 pb-3 flex flex-wrap gap-1.5">
                        {QUICK_ACTIONS.map((action) => (
                            <button
                                key={action.label}
                                type="button"
                                onClick={() => handleSubmit(action.prompt)}
                                className="text-xs px-2.5 py-1 rounded-full bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            >
                                {action.label}
                            </button>
                        ))}
                    </div>
                )}

                <div className="flex items-center justify-between px-4 py-3 bg-muted/30 border-t border-border/50">
                    <span className="text-[11px] text-muted-foreground">
                        Press <kbd className="bg-background border border-border/60 rounded px-1 py-0.5 font-mono">Enter</kbd> to apply
                    </span>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={onClose} className="h-8 text-xs">
                            Cancel
                        </Button>
                        <Button
                            size="sm"
                            onClick={() => handleSubmit()}
                            disabled={!prompt.trim()}
                            className="h-8 text-xs gap-1.5 rounded-lg"
                        >
                            Apply
                            <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
