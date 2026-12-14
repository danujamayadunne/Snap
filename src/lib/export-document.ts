import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx'
import { jsPDF } from 'jspdf'

interface TipTapMark {
    type: string
}

interface TipTapNode {
    type: string
    attrs?: Record<string, unknown>
    content?: TipTapNode[]
    text?: string
    marks?: TipTapMark[]
}

function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
}

export function downloadAsText(text: string, filename = 'document.txt') {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    triggerDownload(blob, filename)
}

export function downloadAsMarkdown(markdown: string, filename = 'document.md') {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
    triggerDownload(blob, filename)
}

function extractNodeText(node: TipTapNode): string {
    if (node.text) return node.text
    if (!node.content) return ''
    return node.content.map(extractNodeText).join('')
}

function buildTextRuns(nodes: TipTapNode[] = []): TextRun[] {
    const runs: TextRun[] = []
    for (const node of nodes) {
        if (node.type === 'text' && node.text) {
            const marks = new Set(node.marks?.map((m) => m.type) ?? [])
            runs.push(
                new TextRun({
                    text: node.text,
                    bold: marks.has('bold'),
                    italics: marks.has('italic'),
                    underline: marks.has('underline') ? {} : undefined,
                    strike: marks.has('strike'),
                })
            )
        } else if (node.type === 'hardBreak') {
            runs.push(new TextRun({ break: 1 }))
        } else if (node.content) {
            runs.push(...buildTextRuns(node.content))
        }
    }
    return runs
}

const HEADING_MAP: Record<number, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
    1: HeadingLevel.HEADING_1,
    2: HeadingLevel.HEADING_2,
    3: HeadingLevel.HEADING_3,
    4: HeadingLevel.HEADING_4,
}

function collectDocxParagraphs(nodes: TipTapNode[] = []): Paragraph[] {
    const paragraphs: Paragraph[] = []

    for (const node of nodes) {
        if (node.type === 'heading') {
            const level = Number(node.attrs?.level ?? 1)
            paragraphs.push(
                new Paragraph({
                    heading: HEADING_MAP[level] ?? HeadingLevel.HEADING_1,
                    children: buildTextRuns(node.content),
                    spacing: { before: 240, after: 120 },
                })
            )
        } else if (node.type === 'paragraph') {
            paragraphs.push(
                new Paragraph({
                    children: buildTextRuns(node.content),
                    spacing: { after: 140 },
                })
            )
        } else if (node.type === 'bulletList' || node.type === 'orderedList') {
            const isOrdered = node.type === 'orderedList'
            node.content?.forEach((item, index) => {
                const itemNodes = item.content ?? []
                itemNodes.forEach((child, childIdx) => {
                    const prefix = childIdx === 0 ? (isOrdered ? `${index + 1}. ` : '• ') : ''
                    const runs = buildTextRuns(child.content)
                    if (prefix) {
                        runs.unshift(new TextRun({ text: prefix }))
                    }
                    paragraphs.push(
                        new Paragraph({
                            children: runs,
                            indent: { left: 360 },
                            spacing: { after: 80 },
                        })
                    )
                })
            })
        } else if (node.type === 'codeBlock') {
            const code = extractNodeText(node)
            paragraphs.push(
                new Paragraph({
                    children: [new TextRun({ text: code, font: 'Courier New', size: 20 })],
                    spacing: { before: 120, after: 120 },
                })
            )
        } else if (node.content) {
            paragraphs.push(...collectDocxParagraphs(node.content))
        }
    }

    return paragraphs
}

export async function downloadAsDocx(
    docJson: TipTapNode | null | undefined,
    fallbackText: string,
    filename = 'document.docx'
) {
    const children = docJson?.content?.length
        ? collectDocxParagraphs(docJson.content)
        : [new Paragraph({ children: [new TextRun(fallbackText)] })]

    const doc = new Document({
        sections: [{ children: children.length ? children : [new Paragraph('')] }],
    })

    const blob = await Packer.toBlob(doc)
    triggerDownload(blob, filename)
}

export function downloadAsPdf(
    docJson: TipTapNode | null | undefined,
    fallbackText: string,
    filename = 'document.pdf'
) {
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' })
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const margin = 56
    const maxWidth = pageWidth - margin * 2
    let y = margin

    const ensureSpace = (needed: number) => {
        if (y + needed > pageHeight - margin) {
            pdf.addPage()
            y = margin
        }
    }

    const writeBlock = (text: string, fontSize: number, bold = false, extraGap = 8, indent = 0) => {
        pdf.setFont('helvetica', bold ? 'bold' : 'normal')
        pdf.setFontSize(fontSize)
        const lineHeight = fontSize * 1.45
        const lines = pdf.splitTextToSize(text || ' ', maxWidth - indent) as string[]
        for (const line of lines) {
            ensureSpace(lineHeight)
            pdf.text(line, margin + indent, y)
            y += lineHeight
        }
        y += extraGap
    }

    const nodes = docJson?.content ?? []
    if (!nodes.length) {
        writeBlock(fallbackText, 11)
    } else {
        for (const node of nodes) {
            if (node.type === 'heading') {
                const level = Number(node.attrs?.level ?? 1)
                const size = level === 1 ? 20 : level === 2 ? 16 : 13
                writeBlock(extractNodeText(node), size, true, 10)
            } else if (node.type === 'paragraph') {
                const text = extractNodeText(node)
                if (text.trim()) {
                    writeBlock(text, 11, false, 8)
                } else {
                    y += 8
                }
            } else if (node.type === 'bulletList' || node.type === 'orderedList') {
                const isOrdered = node.type === 'orderedList'
                node.content?.forEach((item, index) => {
                    const prefix = isOrdered ? `${index + 1}. ` : '• '
                    writeBlock(`${prefix}${extractNodeText(item)}`, 11, false, 4, 14)
                })
                y += 4
            } else if (node.type === 'codeBlock') {
                writeBlock(extractNodeText(node), 10, false, 10, 10)
            } else {
                const text = extractNodeText(node)
                if (text.trim()) writeBlock(text, 11, false, 8)
            }
        }
    }

    pdf.save(filename)
}
