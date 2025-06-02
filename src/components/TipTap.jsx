'use client'

import { useState } from 'react'
import { EditorState } from '@tiptap/pm/state'
import { useEditor, EditorContent } from '@tiptap/react'
import { Bold, DownloadIcon, Italic, LinkIcon, Sparkles, Strikethrough, UnderlineIcon } from 'lucide-react'
import { Button } from './ui/button'
import { BulletList, ListItem, OrderedList } from '@tiptap/extension-list'
import { BubbleMenu } from '@tiptap/react'
import { FontFamily, TextStyle } from '@tiptap/extension-text-style'
import { FontSize } from '@tiptap/extension-text-style'
import { Placeholder } from '@tiptap/extensions'
import { TextAlign } from '@tiptap/extension-text-align'
import { Markdown } from 'tiptap-markdown'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Toggle } from './ui/toggle'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog'
import { Input } from './ui/input'
import Link from '@tiptap/extension-link'
import Menu from './editor/menubar'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Superscript from '@tiptap/extension-superscript'
import Subscript from '@tiptap/extension-subscript'
import Heading from '@tiptap/extension-heading'
import CodeBlock from '@tiptap/extension-code-block'
import Text from '@tiptap/extension-text'
import InlineChatDialog from './editor/InlineChatDialog'


const Editor = () => {
    const [editorState, setEditorState] = useState(null)
    const [showMenu, setShowMenu] = useState(true)
    const [isInlineChatOpen, setIsInlineChatOpen] = useState(false)
    const [selectedText, setSelectedText] = useState('')

    //Markdown
    const handleMarkdownContent = (markdownContent) => {
        if (!editor) return;

        const cleanedContent = markdownContent
            .replace(/```(\w+)?\n/g, '```$1\n')
            .replace(/([^\n])(#{1,6}\s)/g, '$1\n$2')
            .replace(/([^\n])([-*+]\s)/g, '$1\n$2')
            .replace(/([^\n])(\d+\.\s)/g, '$1\n$2')
            .replace(/([-*+]\s*)(\n\s*[-*+])/g, '$1\n$2')
            .replace(/(\d+\.\s*)(\n\s*\d+\.)/g, '$1\n$2')
            .replace(/([-*+]\s*)\n\s*([-*+])/g, '$1\n\n$2')
            .replace(/(\d+\.\s*)\n\s*(\d+\.)/g, '$1\n\n$2')
            .replace(/([^\n])(>\s)/g, '$1\n$2')
            .replace(/([^\n])(---)/g, '$1\n$2')
            .replace(/([-*+]\s.*)\n([^\s-*+])/g, '$1\n\n$2')
            .replace(/(\d+\.\s.*)\n([^\s\d])/g, '$1\n\n$2');

        try {
            editor.commands.setContent(cleanedContent);
        } catch (error) {
            console.error('Error setting content:', error);
            try {
                const basicContent = cleanedContent
                    .replace(/\n\s*[-*+]\s*/g, '\n- ')
                    .replace(/\n\s*\d+\.\s*/g, '\n1. ');
                editor.commands.setContent(basicContent);
            } catch (fallbackError) {
                console.error('Fallback content setting failed:', fallbackError);
            }
        }
    };

    // AI completion
    const customText = Text.extend({
        addKeyboardShortcuts() {
            return {
                'CTRL-g': async ({ editor }) => {
                    console.log('Sending request to completion API');
                    const response = await fetch('/api/completion', {
                        method: 'POST',
                        body: JSON.stringify({ prompt: editor.getText() })
                    });

                    if (!response.ok) {
                        console.error('Failed to get completion');
                        return;
                    }

                    const reader = response.body.getReader();
                    const decoder = new TextDecoder();
                    let buffer = '';
                    let accumulatedText = '';

                    try {
                        while (true) {
                            const { done, value } = await reader.read();
                            if (done) break;

                            buffer += decoder.decode(value, { stream: true });
                            console.log('Received buffer:', buffer);

                            const lines = buffer.split('\n');
                            buffer = lines.pop() || '';

                            for (const line of lines) {
                                if (line.trim()) {
                                    try {
                                        const data = JSON.parse(line);
                                        console.log('Parsed data:', data);
                                        if (data.text) {
                                            accumulatedText += data.text;
                                            console.log('Accumulated text:', accumulatedText);
                                            const { state } = editor;
                                            const { from } = state.selection;
                                            editor.commands.insertContentAt(from, data.text);
                                        }
                                    } catch (e) {
                                        console.error('Error parsing JSON:', e, 'Line:', line);
                                    }
                                }
                            }
                        }

                        if (buffer.trim()) {
                            try {
                                const data = JSON.parse(buffer);
                                if (data.text) {
                                    accumulatedText += data.text;
                                    const { state } = editor;
                                    const { from } = state.selection;
                                    editor.commands.insertContentAt(from, data.text);
                                }
                            } catch (e) {
                                console.error('Error parsing final buffer:', e);
                            }
                        }
                    } catch (error) {
                        console.error('Error processing stream:', error);
                    }
                },
                'CTRL-k': ({ editor }) => {
                    const { from, to } = editor.state.selection
                    const selectedText = editor.state.doc.textBetween(from, to)
                    setSelectedText(selectedText)
                    setIsInlineChatOpen(true)
                    return true
                }
            }
        }
    })

    // Inline chat
    const handleInlineChatSubmit = async (prompt) => {

        setIsInlineChatOpen(false);

        try {
            const response = await fetch('/api/inline-chat', {
                method: 'POST',
                body: JSON.stringify({
                    prompt,
                    selectedText
                })
            });

            if (!response.ok) {
                console.error('Failed to get inline chat response');
                return;
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let accumulatedText = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });

                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    if (line.trim()) {
                        try {
                            const data = JSON.parse(line);
                            if (data.text) {
                                accumulatedText = data.text;
                                editor.commands.deleteSelection();
                                editor.commands.insertContent(accumulatedText);
                            }
                        } catch (e) {
                            console.error('Error parsing JSON:', e, 'Line:', line);
                        }
                    }
                }
            }

            if (buffer.trim()) {
                try {
                    const data = JSON.parse(buffer);
                    if (data.text) {
                        accumulatedText = data.text;
                        editor.commands.deleteSelection();
                        editor.commands.insertContent(accumulatedText);
                    }
                } catch (e) {
                    console.error('Error parsing final buffer:', e);
                }
            }
        } catch (error) {
            console.error('Error in inline chat:', error);
        }
    }

    // Editor
    const editor = useEditor({
        autofocus: true,
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                bulletList: {
                    HTMLAttributes: {
                        class: 'list-disc pl-4',
                    },
                },
                orderedList: {
                    HTMLAttributes: {
                        class: 'list-decimal pl-4',
                    },
                },
                listItem: {
                    HTMLAttributes: {
                        class: 'my-1',
                    },
                },
            }),
            customText,
            Underline,
            Superscript,
            Subscript,
            Link.configure({
                openOnClick: false,
                HTMLAttributes: {
                    class: 'text-blue-500 underline hover:text-blue-700',
                },
            }),
            Heading,
            BulletList.configure({
                HTMLAttributes: {
                    class: 'list-disc pl-4',
                },
            }),
            ListItem.configure({
                HTMLAttributes: {
                    class: 'my-1',
                },
            }),
            OrderedList.configure({
                HTMLAttributes: {
                    class: 'list-decimal pl-4',
                },
            }),
            CodeBlock.configure({
                HTMLAttributes: {
                    class: 'rounded-md bg-gray-100 p-4 font-mono text-sm',
                },
            }),
            FontFamily,
            TextStyle,
            FontSize,
            Placeholder,
            TextAlign,
            Placeholder.configure({
                placeholder: 'Write something …',
            }),
            Markdown.configure({
                html: true,
                tightLists: true,
                tightListClass: 'tight',
                bulletListMarker: '-',
                linkify: true,
                breaks: true,
                transformPastedText: true,
                transformCopiedText: true,
                parseOptions: {
                    preserveWhitespace: 'full',
                },
                extensions: {
                    codeBlock: {
                        HTMLAttributes: {
                            class: 'rounded-md bg-gray-100 p-4 font-mono text-sm',
                        },
                    },
                    blockquote: {
                        HTMLAttributes: {
                            class: 'border-l-4 border-gray-300 pl-4 italic',
                        },
                    },
                    horizontalRule: {
                        HTMLAttributes: {
                            class: 'my-4 border-t border-gray-300',
                        },
                    },
                    bulletList: {
                        HTMLAttributes: {
                            class: 'list-disc pl-4',
                        },
                    },
                    orderedList: {
                        HTMLAttributes: {
                            class: 'list-decimal pl-4',
                        },
                    },
                    listItem: {
                        HTMLAttributes: {
                            class: 'my-1',
                        },
                    },
                },
            }),
        ],
        content: EditorState,
        onUpdate: ({ editor }) => {
            setEditorState(editor.getHTML())
        }
    })

    // Link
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
            <div className="w-3/4 rounded-xl p-4 pt-0 relative min-h-[80vh]">
                {editor && showMenu && (
                    <BubbleMenu editor={editor} options={{ placement: 'bottom', offset: 0 }}>
                        <div className="flex items-center bg-transparent backdrop-blur-xl rounded-lg p-[4px] border">
                            <Button className="bg-purple-500 text-white hover:bg-purple-500" onClick={() => {
                                const { from, to } = editor.state.selection;
                                const selectedText = editor.state.doc.textBetween(from, to);
                                setSelectedText(selectedText);
                                setIsInlineChatOpen(true);
                            }}>
                                <Sparkles /> Ask AI
                            </Button>
                            <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleBold().run() }}>
                                <Bold />
                            </Toggle>
                            <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleItalic().run() }}>
                                <Italic />
                            </Toggle>
                            <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleUnderline().run() }}>
                                <UnderlineIcon />
                            </Toggle>
                            <Toggle className="hover:text-black" onClick={() => { editor.chain().focus().toggleStrike().run() }}>
                                <Strikethrough />
                            </Toggle>
                            <Toggle className="hover:text-black" onClick={setLink} pressed={editor?.isActive('link')}>
                                <LinkIcon />
                            </Toggle>
                            <Select onValueChange={(value) => { editor.chain().focus().toggleHeading({ level: parseInt(value) }).run() }}     >
                                <SelectTrigger className="w-[180px] bg-white"        >
                                    <SelectValue placeholder="Select a heading" />
                                </SelectTrigger>
                                <SelectContent className="bg-white"     >
                                    <SelectItem value="1">Heading 1</SelectItem>
                                    <SelectItem value="2">Heading 2</SelectItem>
                                    <SelectItem value="3">Heading 3</SelectItem>
                                    <SelectItem value="4">Heading 4</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </BubbleMenu>
                )}
                <div className="flex justify-between pb-4">
                    <Menu editor={editor} />
                    <div className="flex gap-2 bg-transaprent border rounded-lg p-[4px]">
                        <Button variant="icon">
                            <DownloadIcon />
                        </Button>
                    </div>
                </div>
                <div className="prose w-full max-h-[80vh] overflow-y-auto" style={{ maxWidth: 'none' }}>
                    <EditorContent editor={editor} />
                </div>
                <div className="text-sm text-gray-500 fixed bottom-4 left-4">
                    <p>
                        <span className="font-bold">Tips: </span>
                        Press <kbd className="bg-gray-100 text-xs rounded-md px-2 py-1 font-bold">CTRL</kbd> + <kbd className="bg-gray-100 text-xs rounded-md px-2 py-1 font-bold">G</kbd> to get AI to complete your text.
                    </p>
                </div>

                <InlineChatDialog
                    isOpen={isInlineChatOpen}
                    onClose={() => setIsInlineChatOpen(false)}
                    onSubmit={handleInlineChatSubmit}
                    selectedText={selectedText}
                />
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

export default Editor