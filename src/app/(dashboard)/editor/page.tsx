import AIChat from "@/components/AIChat";
import Editor from "@/components/TipTap";

export default function EditorPage() {
    return (
        <div className="flex gap-4 pr-[9px]">
            <Editor />
            <AIChat/>
        </div>
    )
}