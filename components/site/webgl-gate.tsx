"use client";

import { Component, useEffect, useState } from "react";

// Renders a WebGL scene only where WebGL works, and catches it if it throws anyway.
// Without this, a browser with WebGL off takes the whole page down with it.
class Catch extends Component<{ fallback: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() {}
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function WebGLGate({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      setOk(!!(c.getContext("webgl2") || c.getContext("webgl")));
    } catch { setOk(false); }
  }, []);
  if (!ok) return <>{fallback}</>;
  return <Catch fallback={fallback}>{children}</Catch>;
}
