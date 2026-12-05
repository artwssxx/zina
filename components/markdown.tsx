"use client";

import { useEffect, useId, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { cn } from "@/lib/utils";

/** Mermaid diagrams are rendered client-side with securityLevel "strict" (no HTML labels, no scripts). */
function Mermaid({ code }: { code: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        const dark = document.documentElement.classList.contains("dark");
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          fontFamily: "var(--font-onest), sans-serif",
          themeVariables: dark
            ? { primaryColor: "#133029", primaryTextColor: "#E8F0EC", primaryBorderColor: "#22A689", lineColor: "#6F8079", background: "#161E1B" }
            : { primaryColor: "#E3F3EE", primaryTextColor: "#13201C", primaryBorderColor: "#0E7C66", lineColor: "#8A9A93", background: "#FFFFFF" },
        });
        const { svg } = await mermaid.render(`m${id}`, code);
        if (!cancelled && ref.current) ref.current.innerHTML = svg;
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, id]);
  if (failed)
    return (
      <pre>
        <code>{code}</code>
      </pre>
    );
  return <div ref={ref} className="my-3 flex justify-center overflow-x-auto rounded-xl border border-line bg-card p-3 [&_svg]:max-w-full" />;
}

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("prose-zina", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          pre(props) {
            const child = props.children as { props?: { className?: string } } | undefined;
            if (child?.props?.className?.includes("language-mermaid")) return <>{props.children}</>;
            return <pre>{props.children}</pre>;
          },
          code(props) {
            const { className: cls, children: ch } = props;
            const lang = /language-(\w+)/.exec(cls || "")?.[1];
            if (lang === "mermaid") return <Mermaid code={String(ch).trim()} />;
            return <code className={cls}>{ch}</code>;
          },
          a(props) {
            return <a href={props.href} target="_blank" rel="noopener noreferrer nofollow">{props.children}</a>;
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
