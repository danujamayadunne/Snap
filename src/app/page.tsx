import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-center h-screen">
      <h1 className="text-4xl font-bold">Snap</h1>
      <p className="text-sm text-gray-500 text-balance max-w-[400px] text-center mt-4">
        Snap is a tool that helps you create and manage your notes with the help of generative AI.
      </p>
      <Link href="/editor" className="mt-4">
        <Button>Go to Editor</Button>
      </Link>
    </main>
  );
}