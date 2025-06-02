import { Send } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export default function AIChat() {
    return (
        <div className="w-1/4 bg-accent min-h-[690px] flex flex-col rounded-lg p-4">
            <p className="text-sm font-medium flex-1">AI Chat</p>
            <div className="bottom-0 left-0 right-0 mt-auto">
                <div className="flex items-center gap-2">
                    <Input type="text" placeholder="Type your message..." />
                    <Button><Send/></Button>
                </div>
            </div>
        </div>
    )
}