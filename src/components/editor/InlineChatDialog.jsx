import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '../ui/textarea'

export default function InlineChatDialog({ isOpen, onClose, onSubmit }) {
    const [prompt, setPrompt] = useState('')

    const handleSubmit = async () => {
        if (!prompt.trim()) return
        await onSubmit(prompt)
        setPrompt('')
        onClose()
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit with AI</DialogTitle>
                </DialogHeader>
                <div className="py-4 space-y-4 pt-[9px]">
                    <Textarea
                        placeholder="What would you like to do with this text?"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault()
                                handleSubmit()
                            }
                        }}
                    />
                </div>
                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit}>
                        Apply Changes
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
} 