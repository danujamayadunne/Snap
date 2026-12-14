'use client'

import { useState } from "react";
import AIChat from "@/components/AIChat";
import Editor from "@/components/TipTap";

export default function EditorPage() {
    const [documentContent, setDocumentContent] = useState("");

    return (
        <div className="flex gap-4 px-4 pb-4">
            <Editor onContentChange={setDocumentContent} />
            <AIChat documentContent={documentContent} />
        </div>
    )
}
