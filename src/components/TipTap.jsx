'use client'

import { useState, useRef, useCallback } from 'react'
import { useEditor, EditorContent, BubbleMenu } from '@tiptap/react'
import { Bold, DownloadIcon, FileCode, FileText, FileType, Italic, LinkIcon, Loader2, Strikethrough, UnderlineIcon, Zap } from 'lucide-react'
import { Button } from './ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu'
import { downloadAsDocx, downloadAsMarkdown, downloadAsPdf, downloadAsText } from '@/lib/export-document'
import { BulletList, ListItem, OrderedList } from '@tiptap/extension-list'
import { FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style'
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


/**
 * @param {{ onContentChange?: (content: string) => void }} [props]
 */
const Editor = ({ onContentChange } = {}) => {
    const [editorState, setEditorState] = useState(null)
    const [showMenu, setShowMenu] = useState(true)
    const [isInlineChatOpen, setIsInlineChatOpen] = useState(false)
    const [selectedText, setSelectedText] = useState('')
    const [writingStyle, setWritingStyle] = useState('natural')
    const [isGenerating, setIsGenerating] = useState(false)
    const [wordCount, setWordCount] = useState(0)

    const writingStyleRef = useRef(writingStyle)
    writingStyleRef.current = writingStyle
    const isGeneratingRef = useRef(isGenerating)
    isGeneratingRef.current = isGenerating
    const selectionRangeRef = useRef({ from: 0, to: 0 })
    const editorRef = useRef(null)

    const runInlineCompletion = useCallback(async (editorInstance) => {
        if (!editorInstance || isGeneratingRef.current) return

        const { from } = editorInstance.state.selection
        const prompt = editorInstance.state.doc.textBetween(0, from, '\n')
        if (!prompt.trim()) return

        setIsGenerating(true)
        let insertPos = from

        try {
            const response = await fetch('/api/completion', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt,
                    style: writingStyleRef.current,
                }),
            })

            if (!response.ok || !response.body) {
                console.error('Failed to get completion')
                return
            }

            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let buffer = ''

            const insertChunk = (text) => {
                if (!text) return
                const { tr } = editorInstance.state
                tr.insertText(text, insertPos)
                editorInstance.view.dispatch(tr)
                insertPos += text.length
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
                            if (data.text) insertChunk(data.text)
                        } catch (e) {
                            console.error('Error parsing JSON:', e)
                        }
                    }
                }
            }

            if (buffer.trim()) {
                try {
                    const data = JSON.parse(buffer)
                    if (data.text) insertChunk(data.text)
                } catch (e) {
                    console.error('Error parsing final buffer:', e)
                }
            }
        } catch (error) {
            console.error('Error processing stream:', error)
        } finally {
            setIsGenerating(false)
        }
    }, [])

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

    // AI completion & inline edit shortcuts
    const customText = Text.extend({
        addKeyboardShortcuts() {
            return {
                'Tab': ({ editor }) => {
                    if (editor.isActive('listItem') && editor.can().sinkListItem('listItem')) {
                        return false
                    }
                    runInlineCompletion(editor)
                    return true
                },
                'Mod-g': ({ editor }) => {
                    runInlineCompletion(editor)
                    return true
                },
                'Mod-k': ({ editor }) => {
                    const { from, to } = editor.state.selection
                    selectionRangeRef.current = { from, to }
                    setSelectedText(editor.state.doc.textBetween(from, to, '\n'))
                    setIsInlineChatOpen(true)
                    return true
                }
            }
        }
    })

    // Inline chat
    const handleInlineChatSubmit = async (prompt) => {
        if (!editor) return
        setIsInlineChatOpen(false)
        setIsGenerating(true)

        const { from, to } = selectionRangeRef.current
        let insertPos = from
        let hasReplacedSelection = false
        let fullText = ''

        try {
            const response = await fetch('/api/inline-chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt,
                    selectedText,
                    style: writingStyleRef.current,
                    context: editor.getText(),
                }),
            })

            if (!response.ok || !response.body) {
                console.error('Failed to get inline chat response')
                return
            }

            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let buffer = ''

            const applyChunk = (text) => {
                if (!text) return
                fullText += text
                const { tr } = editor.state
                if (!hasReplacedSelection) {
                    tr.insertText(text, from, to)
                    hasReplacedSelection = true
                    insertPos = from + text.length
                } else {
                    tr.insertText(text, insertPos)
                    insertPos += text.length
                }
                editor.view.dispatch(tr)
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
                            if (data.text) applyChunk(data.text)
                        } catch (e) {
                            console.error('Error parsing JSON:', e)
                        }
                    }
                }
            }

            if (buffer.trim()) {
                try {
                    const data = JSON.parse(buffer)
                    if (data.text) applyChunk(data.text)
                } catch (e) {
                    console.error('Error parsing final buffer:', e)
                }
            }

            if (hasReplacedSelection && fullText) {
                const parser = editor.storage?.markdown?.parser
                if (parser) {
                    const hasBlockMarkdown = /(^|\n)\s*(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```)|\n\n/.test(fullText)
                    const parsedHtml = parser.parse(fullText, { inline: !hasBlockMarkdown })
                    editor.commands.insertContentAt({ from, to: insertPos }, parsedHtml)
                }
            }
        } catch (error) {
            console.error('Error in inline chat:', error)
        } finally {
            setIsGenerating(false)
        }
    }

    // Editor
    const editor = useEditor({
        autofocus: true,
        immediatelyRender: false,
        editorProps: {
            handlePaste: (_view, event) => {
                const plainText = event.clipboardData?.getData('text/plain')
                if (!plainText) return false

                const looksLikeMarkdown = /(^|\n)\s*(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```)|\*\*[^*]+\*\*/m.test(plainText)
                if (!looksLikeMarkdown) return false

                const htmlText = event.clipboardData?.getData('text/html') || ''
                const hasRichHtml = /<(h[1-6]|ul|ol|li|strong|b|em|i|pre|code|blockquote|table)\b/i.test(htmlText)
                if (hasRichHtml) return false

                const currentEditor = editorRef.current
                const parser = currentEditor?.storage?.markdown?.parser
                if (!currentEditor || !parser) return false

                event.preventDefault()
                const parsedHtml = parser.parse(plainText)
                currentEditor.commands.insertContent(parsedHtml)
                return true
            },
        },
        extensions: [
            StarterKit.configure({
                text: false,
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
                codeBlock: {
                    HTMLAttributes: {
                        class: 'rounded-md bg-muted p-4 font-mono text-sm',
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
            FontFamily,
            TextStyle,
            FontSize,
            TextAlign,
            Placeholder.configure({
                placeholder: 'Start writing… Press Tab to extend with AI',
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
        content: '',
        onUpdate: ({ editor }) => {
            setEditorState(editor.getHTML())
            const text = editor.getText().trim()
            setWordCount(text ? text.split(/\s+/).length : 0)
            onContentChange?.(editor.storage.markdown?.getMarkdown?.() ?? editor.getText())
        }
    })
    editorRef.current = editor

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
            <div className="flex-1 min-w-0 flex flex-col h-[calc(100vh-5.5rem)] rounded-2xl border border-border/60 bg-background/60 backdrop-blur-sm overflow-hidden">
                {editor && showMenu && (
                    <BubbleMenu editor={editor} options={{ placement: 'top', offset: 8 }}>
                        <div className="flex items-center gap-0.5 bg-popover/95 backdrop-blur-md shadow-lg rounded-xl p-1 border border-border/60">
                            <Button
                                size="sm"
                                className="h-7 px-2.5 text-xs bg-violet-600 text-white hover:bg-violet-700 rounded-lg gap-1.5 mr-0.5"
                                onClick={() => {
                                    const { from, to } = editor.state.selection;
                                    selectionRangeRef.current = { from, to };
                                    setSelectedText(editor.state.doc.textBetween(from, to, '\n'));
                                    setIsInlineChatOpen(true);
                                }}
                            >
                                <Zap className="h-3.5 w-3.5" /> Ask AI
                            </Button>
                            <Toggle size="sm" pressed={editor.isActive('bold')} onPressedChange={() => editor.chain().focus().toggleBold().run()}>
                                <Bold className="h-3.5 w-3.5" />
                            </Toggle>
                            <Toggle size="sm" pressed={editor.isActive('italic')} onPressedChange={() => editor.chain().focus().toggleItalic().run()}>
                                <Italic className="h-3.5 w-3.5" />
                            </Toggle>
                            <Toggle size="sm" pressed={editor.isActive('underline')} onPressedChange={() => editor.chain().focus().toggleUnderline().run()}>
                                <UnderlineIcon className="h-3.5 w-3.5" />
                            </Toggle>
                            <Toggle size="sm" pressed={editor.isActive('strike')} onPressedChange={() => editor.chain().focus().toggleStrike().run()}>
                                <Strikethrough className="h-3.5 w-3.5" />
                            </Toggle>
                            <Toggle size="sm" onPressedChange={setLink} pressed={editor.isActive('link')}>
                                <LinkIcon className="h-3.5 w-3.5" />
                            </Toggle>
                            <Select onValueChange={(value) => { editor.chain().focus().toggleHeading({ level: parseInt(value) }).run() }}>
                                <SelectTrigger className="w-[100px] h-7 text-xs border-0 bg-transparent shadow-none focus:ring-0">
                                    <SelectValue placeholder="Heading" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1">Heading 1</SelectItem>
                                    <SelectItem value="2">Heading 2</SelectItem>
                                    <SelectItem value="3">Heading 3</SelectItem>
                                    <SelectItem value="4">Heading 4</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </BubbleMenu>
                )}
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-border/50 bg-muted/20">
                    <Menu editor={editor} />
                    <div className="flex items-center gap-2 shrink-0">
                        {isGenerating && (
                            <span className="flex items-center gap-1.5 text-xs text-violet-500 font-medium px-2">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Writing…
                            </span>
                        )}
                        <Select value={writingStyle} onValueChange={setWritingStyle}>
                            <SelectTrigger className="w-[128px] h-8 text-xs bg-background border-border/60 rounded-xl shadow-none">
                                <SelectValue placeholder="Style" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="natural">Natural</SelectItem>
                                <SelectItem value="concise">Concise</SelectItem>
                                <SelectItem value="professional">Professional</SelectItem>
                                <SelectItem value="casual">Casual</SelectItem>
                                <SelectItem value="creative">Creative</SelectItem>
                                <SelectItem value="technical">Technical</SelectItem>
                            </SelectContent>
                        </Select>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8 rounded-xl border-border/60 shadow-none"
                                    title="Download document"
                                >
                                    <DownloadIcon className="h-3.5 w-3.5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44 rounded-xl">
                                <DropdownMenuItem
                                    onClick={() => {
                                        if (!editor) return
                                        downloadAsText(editor.getText())
                                    }}
                                    className="text-xs cursor-pointer"
                                >
                                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                                    Text file (.txt)
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => {
                                        if (!editor) return
                                        downloadAsPdf(editor.getJSON(), editor.getText())
                                    }}
                                    className="text-xs cursor-pointer"
                                >
                                    <FileType className="h-3.5 w-3.5 mr-1.5" />
                                    PDF (.pdf)
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => {
                                        if (!editor) return
                                        downloadAsDocx(editor.getJSON(), editor.getText())
                                    }}
                                    className="text-xs cursor-pointer"
                                >
                                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                                    Word (.docx)
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => {
                                        if (!editor) return
                                        const md = editor.storage.markdown?.getMarkdown?.() ?? editor.getText()
                                        downloadAsMarkdown(md)
                                    }}
                                    className="text-xs cursor-pointer"
                                >
                                    <FileCode className="h-3.5 w-3.5 mr-1.5" />
                                    Markdown (.md)
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto px-8 py-8">
                    <div className="prose prose-neutral dark:prose-invert max-w-3xl mx-auto min-h-full focus:outline-none">
                        <EditorContent editor={editor} />
                    </div>
                </div>
                <div className="flex items-center justify-between px-4 py-2 border-t border-border/50 bg-muted/20 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-3">
                        <span>
                            <kbd className="bg-background border border-border/60 rounded px-1.5 py-0.5 font-mono font-medium">Tab</kbd> {' '} Extend with AI
                        </span>
                        <span>·</span>
                        <span>
                            <kbd className="bg-background border border-border/60 rounded px-1.5 py-0.5 font-mono font-medium">⌘ + K</kbd> Write with AI
                        </span>
                    </div>
                    <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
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