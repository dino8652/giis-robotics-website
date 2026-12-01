"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Mail, Camera, TerminalSquare, Check, Plus } from "lucide-react";
import { ExpandMenu } from "@/components/unlumen-ui/expand-menu";

// Unlumen ExpandMenu as the contact quick actions.
export function ContactActions({ email, instagram }: { email: string; instagram: string }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-4">
      <ExpandMenu
        direction="right"
        showLabels
        triggerIcon={<Plus className="size-5" />}
        items={[
          { icon: copied ? <Check className="size-5" /> : <Copy className="size-5" />, label: copied ? "Copied" : "Copy email", onClick: () => { navigator.clipboard?.writeText(email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }); } },
          { icon: <Mail className="size-5" />, label: "Email", onClick: () => { location.href = `mailto:${email}`; } },
          { icon: <Camera className="size-5" />, label: "Instagram", onClick: () => { window.open(instagram, "_blank", "noopener"); } },
          { icon: <TerminalSquare className="size-5" />, label: "Terminal", onClick: () => router.push("/") },
        ]}
      />
      <span className="text-sm text-muted-foreground">Quick actions</span>
    </div>
  );
}
