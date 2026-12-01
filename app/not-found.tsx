import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, TerminalSquare } from "lucide-react";
import { PixelLiquidBg } from "@/components/unlumen-ui/pixel-liquid-bg";
import { WebGLGate } from "@/components/site/webgl-gate";

export const metadata: Metadata = { title: "Lost", description: "This page does not exist." };

export default function NotFound() {
  return (
    <main id="main" className="relative isolate min-h-svh overflow-hidden">
      <WebGLGate fallback={<div className="circuit-grid absolute inset-0 -z-10" />}>
        <PixelLiquidBg className="absolute inset-0 -z-10" lightPalette={["#eceef1", "#e0d8fc", "#c3b2f9", "#9670f7", "#5b21f0"]} darkPalette={["#eceef1", "#e0d8fc", "#c3b2f9", "#9670f7", "#5b21f0"]} pixelSize={16} autoDemo />
      </WebGLGate>
      <div className="pointer-events-none mx-auto flex min-h-svh max-w-6xl flex-col justify-end px-5 pb-28">
        <p className="font-mono text-uv">Error 404</p>
        <h1 className="mt-3 font-display text-[clamp(3rem,8vw,8.5rem)] font-black leading-[0.88] tracking-[-0.045em]">Lost.</h1>
        <p className="mt-5 max-w-md text-xl text-muted-foreground">That page broke, and not in the fun way. Move your cursor to stir the pixels while you’re here.</p>
        <div className="pointer-events-auto mt-8 flex flex-wrap gap-3">
          <Link href="/gui" className="btn"><ArrowLeft className="size-4" /> Back to the site</Link>
          <Link href="/" className="btn btn-line"><TerminalSquare className="size-4" /> Open the terminal</Link>
        </div>
      </div>
    </main>
  );
}
