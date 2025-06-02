import { Toggle } from "../ui/toggle";
import { Bold, Code, Heading1, Heading2, Heading3, Italic, Link, List, ListOrdered, Strikethrough, Subscript, Superscript, Underline } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { useState } from "react"
import { Editor } from '@tiptap/react'

export default function Menu({ editor }: { editor: Editor }) {
    const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false)
    const [linkUrl, setLinkUrl] = useState("")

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
            <div className="flex flex-wrap gap-2 border border-gray-200 p-[4px] rounded-lg">
                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleBold().run() }}>
                    <Bold />
                </Toggle>
                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleItalic().run() }}>
                    <Italic />
                </Toggle>
                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleUnderline().run() }}>
                    <Underline />
                </Toggle>
                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleStrike().run() }}>
                    <Strikethrough />
                </Toggle>

                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleSuperscript().run() }}>
                    <Superscript />
                </Toggle>
                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleSubscript().run() }}>
                    <Subscript />
                </Toggle>

                <Toggle className="hover:text-black" onClick={setLink} pressed={editor?.isActive('link')}>
                    <Link />
                </Toggle>

                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleHeading({ level: 1 }).run() }}>
                    <Heading1 />
                </Toggle>
                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleHeading({ level: 2 }).run() }}>
                    <Heading2 />
                </Toggle>
                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleHeading({ level: 3 }).run() }}>
                    <Heading3 />
                </Toggle>

                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleBulletList().run() }}>
                    <List />
                </Toggle>
                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleOrderedList().run() }}>
                    <ListOrdered />
                </Toggle>

                <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleCodeBlock().run() }}>
                    <Code />
                </Toggle>
            </div>

            <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add Link</DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                        <Input
                            placeholder="Enter URL"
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
                        <Button variant="outline" onClick={() => setIsLinkDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleLinkSubmit}>
                            Add Link
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}