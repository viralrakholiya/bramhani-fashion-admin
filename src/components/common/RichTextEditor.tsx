"use client";

import * as React from "react";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  RemoveFormatting,
  Underline,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  className?: string;
  minHeightClass?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Write a detailed description...",
  className,
  minHeightClass = "min-h-[160px]",
}: RichTextEditorProps) {
  const editorRef = React.useRef<HTMLDivElement>(null);
  const lastHtmlRef = React.useRef<string>(value);

  React.useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value !== lastHtmlRef.current && el.innerHTML !== value) {
      el.innerHTML = value || "";
      lastHtmlRef.current = value;
    }
  }, [value]);

  const emitChange = () => {
    const html = editorRef.current?.innerHTML ?? "";
    const text = editorRef.current?.textContent?.trim() ?? "";
    const normalized = text ? html : "";
    lastHtmlRef.current = normalized;
    onChange(normalized);
  };

  const exec = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const handleLink = () => {
    const url = window.prompt("Enter link URL (https://... or /...)");
    if (!url) return;
    const trimmed = url.trim();
    if (
      !trimmed.startsWith("https://") &&
      !trimmed.startsWith("http://") &&
      !trimmed.startsWith("/")
    ) {
      return;
    }
    exec("createLink", trimmed);
  };

  const toolbarButtons: Array<{
    label: string;
    icon: React.ReactNode;
    command: string;
    arg?: string;
  }> = [
    { label: "Bold", icon: <Bold className="h-3.5 w-3.5" />, command: "bold" },
    {
      label: "Italic",
      icon: <Italic className="h-3.5 w-3.5" />,
      command: "italic",
    },
    {
      label: "Underline",
      icon: <Underline className="h-3.5 w-3.5" />,
      command: "underline",
    },
    {
      label: "Heading 2",
      icon: <Heading2 className="h-3.5 w-3.5" />,
      command: "formatBlock",
      arg: "h2",
    },
    {
      label: "Heading 3",
      icon: <Heading3 className="h-3.5 w-3.5" />,
      command: "formatBlock",
      arg: "h3",
    },
    {
      label: "Bullet list",
      icon: <List className="h-3.5 w-3.5" />,
      command: "insertUnorderedList",
    },
    {
      label: "Numbered list",
      icon: <ListOrdered className="h-3.5 w-3.5" />,
      command: "insertOrderedList",
    },
    {
      label: "Insert link",
      icon: <LinkIcon className="h-3.5 w-3.5" />,
      command: "__link__",
    },
    {
      label: "Clear formatting",
      icon: <RemoveFormatting className="h-3.5 w-3.5" />,
      command: "removeFormat",
    },
  ];

  return (
    <div
      className={cn(
        "overflow-hidden rounded-admin-md border border-admin-border-strong bg-admin-surface shadow-admin-sm focus-within:ring-2 focus-within:ring-admin-ring focus-within:border-admin-ring",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-0.5 border-b border-admin-border bg-admin-surface-muted/60 px-2 py-1.5">
        {toolbarButtons.map((btn) => (
          <button
            key={btn.label}
            type="button"
            title={btn.label}
            aria-label={btn.label}
            onMouseDown={(e) => {
              e.preventDefault();
              if (btn.command === "__link__") {
                handleLink();
              } else {
                exec(btn.command, btn.arg);
              }
            }}
            className="inline-flex h-7 w-7 items-center justify-center rounded-admin-sm text-admin-fg-muted transition-colors hover:bg-admin-surface-hover hover:text-admin-fg cursor-pointer"
          >
            {btn.icon}
          </button>
        ))}
      </div>

      <div className="relative">
        {!value && (
          <p className="pointer-events-none absolute left-3.5 top-3 text-sm text-admin-fg-subtle">
            {placeholder}
          </p>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={emitChange}
          className={cn(
            "px-3.5 py-2.5 text-sm text-admin-fg focus:outline-none",
            "[&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-2 [&_h2]:mb-1",
            "[&_h3]:text-sm [&_h3]:font-semibold [&_h3]:mt-2 [&_h3]:mb-1",
            "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1.5",
            "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1.5",
            "[&_a]:underline [&_a]:text-admin-accent",
            minHeightClass
          )}
        />
      </div>
    </div>
  );
}
