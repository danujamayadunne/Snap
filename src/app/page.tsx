import { Button } from "@/components/ui/button";
import { ArrowRight, Zap } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-6 bg-background">
      <div className="flex flex-col items-center text-center max-w-md space-y-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-border/60 bg-muted/40 text-xs text-muted-foreground">
          <Zap className="h-3.5 w-3.5 text-violet-500" />
          Minimal AI Writing Studio
        </div>
        <h1 className="text-5xl font-semibold tracking-tight">Snap</h1>
        <p className="text-sm text-muted-foreground text-balance leading-relaxed">
          Write without friction. Press Tab to extend thoughts inline, select text to refine with AI, and shape your voice across writing styles.
        </p>
        <Link href="/editor" className="pt-1">
          <Button size="lg" className="rounded-xl gap-2 px-6">
            Open Editor
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </main>
  );
}
