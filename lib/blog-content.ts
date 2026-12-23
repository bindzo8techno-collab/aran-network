import type { JSONContent } from "@tiptap/core";

function isEditorNode(value: unknown): value is JSONContent {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const node = value as Record<string, unknown>;
  if (typeof node.type !== "string") {
    return false;
  }
  if (node.text !== undefined && typeof node.text !== "string") {
    return false;
  }
  if (
    node.content !== undefined &&
    (!Array.isArray(node.content) || !node.content.every(isEditorNode))
  ) {
    return false;
  }

  return true;
}

export function parseBlogContent(serialized: string): JSONContent | null {
  try {
    const value: unknown = JSON.parse(serialized);
    return isEditorNode(value) && value.type === "doc" && Array.isArray(value.content)
      ? value
      : null;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null;
    }

    throw error;
  }
}

export function getBlogContentText(node: unknown): string {
  if (Array.isArray(node)) {
    return node.map(getBlogContentText).filter(Boolean).join(" ");
  }

  if (!node || typeof node !== "object") {
    return "";
  }

  const record = node as Record<string, unknown>;
  const text = typeof record.text === "string" ? record.text : "";
  const children = Array.isArray(record.content)
    ? record.content.map(getBlogContentText).filter(Boolean).join(" ")
    : "";

  return [text, children].filter(Boolean).join(" ");
}

export function getFirstBlogParagraph(node: unknown): string {
  if (!node || typeof node !== "object" || Array.isArray(node)) {
    return "";
  }

  const record = node as Record<string, unknown>;
  if (record.type === "paragraph") {
    return getBlogContentText(record).trim();
  }

  if (!Array.isArray(record.content)) {
    return "";
  }

  for (const child of record.content) {
    const paragraph = getFirstBlogParagraph(child);
    if (paragraph) {
      return paragraph;
    }
  }

  return "";
}
