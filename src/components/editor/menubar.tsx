import { Toggle } from "../ui/toggle";
import { Bold, Code, Heading1, Heading2, Heading3, Italic, Link, List, ListOrdered, Strikethrough, Subscript, Superscript, Underline } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { useState } from "react"
import { Editor } from '@tiptap/react'

export default function Menu({ editor }: { editor: Editor | null }) {
    const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false)
    const [linkUrl, setLinkUrl] = useState("")

    if (!editor) return null

    const setLink = () => {
        if (editor.isActive('link')) {
            editor.chain().focus().unsetLink().run()
            return
        }
        setIsLinkDialogOpen(true)
    }

    const handleLinkSubmit = () => {
        if (linkUrl) {
            editor.chain().focus().setLink({ href: linkUrl }).run()
        }
        setIsLinkDialogOpen(false)
        setLinkUrl("")
    }

    return (
        <>
            <div className="flex flex-wrap items-center gap-0.5 border border-border/60 bg-background/80 backdrop-blur-sm p-1 rounded-xl">
                <Toggle size="sm" pressed={editor.isActive('bold')} onPressedChange={() => editor.chain().focus().toggleBold().run()} aria-label="Bold">
                    <Bold className="h-3.5 w-3.5" />
                </Toggle>
                <Toggle size="sm" pressed={editor.isActive('italic')} onPressedChange={() => editor.chain().focus().toggleItalic().run()} aria-label="Italic">
                    <Italic className="h-3.5 w-3.5" />
                </Toggle>
                <Toggle size="sm" pressed={editor.isActive('underline')} onPressedChange={() => editor.chain().focus().toggleUnderline().run()} aria-label="Underline">
                    <Underline className="h-3.5 w-3.5" />
                </Toggle>
                <Toggle size="sm" pressed={editor.isActive('strike')} onPressedChange={() => editor.chain().focus().toggleStrike().run()} aria-label="Strikethrough">
                    <Strikethrough className="h-3.5 w-3.5" />
                </Toggle>

                <div className="w-px h-4 bg-border/60 mx-1" />

                <Toggle size="sm" pressed={editor.isActive('superscript')} onPressedChange={() => editor.chain().focus().toggleSuperscript().run()} aria-label="Superscript">
                    <Superscript className="h-3.5 w-3.5" />
                </Toggle>
                <Toggle size="sm" pressed={editor.isActive('subscript')} onPressedChange={() => editor.chain().focus().toggleSubscript().run()} aria-label="Subscript">
                    <Subscript className="h-3.5 w-3.5" />
                </Toggle>
                <Toggle size="sm" pressed={editor.isActive('link')} onPressedChange={setLink} aria-label="Link">
                    <Link className="h-3.5 w-3.5" />
                </Toggle>

                <div className="w-px h-4 bg-border/60 mx-1" />

                <Toggle size="sm" pressed={editor.isActive('heading', { level: 1 })} onPressedChange={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} aria-label="Heading 1">
                    <Heading1 className="h-3.5 w-3.5" />
                </Toggle>
                <Toggle size="sm" pressed={editor.isActive('heading', { level: 2 })} onPressedChange={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} aria-label="Heading 2">
                    <Heading2 className="h-3.5 w-3.5" />
                </Toggle>
                <Toggle size="sm" pressed={editor.isActive('heading', { level: 3 })} onPressedChange={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} aria-label="Heading 3">
                    <Heading3 className="h-3.5 w-3.5" />
                </Toggle>

                <div className="w-px h-4 bg-border/60 mx-1" />

                <Toggle size="sm" pressed={editor.isActive('bulletList')} onPressedChange={() => editor.chain().focus().toggleBulletList().run()} aria-label="Bullet List">
                    <List className="h-3.5 w-3.5" />
                </Toggle>
                <Toggle size="sm" pressed={editor.isActive('orderedList')} onPressedChange={() => editor.chain().focus().toggleOrderedList().run()} aria-label="Ordered List">
                    <ListOrdered className="h-3.5 w-3.5" />
                </Toggle>
                <Toggle size="sm" pressed={editor.isActive('codeBlock')} onPressedChange={() => editor.chain().focus().toggleCodeBlock().run()} aria-label="Code Block">
                    <Code className="h-3.5 w-3.5" />
                </Toggle>
            </div>

            <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-sm font-medium">Add Link</DialogTitle>
                    </DialogHeader>
                    <div className="py-2">
                        <Input
                            autoFocus
                            placeholder="https://example.com"
                            value={linkUrl}
                            onChange={(e) => setLinkUrl(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    handleLinkSubmit()
                                }
                            }}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" size="sm" onClick={() => setIsLinkDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button size="sm" onClick={handleLinkSubmit}>
                            Add Link
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
