"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { EditorContent, EditorContext, useEditor, useEditorState } from "@tiptap/react"
import type { JSONContent } from "@tiptap/core"

// --- Tiptap Core Extensions ---
import { StarterKit } from "@tiptap/starter-kit"
import { Image } from "@tiptap/extension-image"
import { TaskItem, TaskList } from "@tiptap/extension-list"
import { TextAlign } from "@tiptap/extension-text-align"
import { Typography } from "@tiptap/extension-typography"
import { Highlight } from "@tiptap/extension-highlight"
import { Subscript } from "@tiptap/extension-subscript"
import { Superscript } from "@tiptap/extension-superscript"
import { FindAndReplace } from "@tiptap/extension-find-and-replace"
import { Selection } from "@tiptap/extensions"
import { createTable, Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table"
import { Columns3, Plus, Rows3, Table2, Trash2 } from "lucide-react"

// --- UI Primitives ---
import { Button } from "@/components/tiptap-ui-primitive/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/tiptap-ui-primitive/popover"
import { Spacer } from "@/components/tiptap-ui-primitive/spacer"
import {
  Toolbar,
  ToolbarGroup,
  ToolbarSeparator,
} from "@/components/tiptap-ui-primitive/toolbar"

// --- Tiptap Node ---
import { ImageUploadNode } from "@/components/tiptap-node/image-upload-node/image-upload-node-extension"
import { HorizontalRule } from "@/components/tiptap-node/horizontal-rule-node/horizontal-rule-node-extension"
import "@/components/tiptap-node/blockquote-node/blockquote-node.scss"
import "@/components/tiptap-node/code-block-node/code-block-node.scss"
import "@/components/tiptap-node/horizontal-rule-node/horizontal-rule-node.scss"
import "@/components/tiptap-node/list-node/list-node.scss"
import "@/components/tiptap-node/image-node/image-node.scss"
import "@/components/tiptap-node/heading-node/heading-node.scss"
import "@/components/tiptap-node/paragraph-node/paragraph-node.scss"

// --- Tiptap UI ---
import { HeadingDropdownMenu } from "@/components/tiptap-ui/heading-dropdown-menu"
import { ImageUploadButton } from "@/components/tiptap-ui/image-upload-button"
import { ListDropdownMenu } from "@/components/tiptap-ui/list-dropdown-menu"
import { BlockquoteButton } from "@/components/tiptap-ui/blockquote-button"
import { CodeBlockButton } from "@/components/tiptap-ui/code-block-button"
import {
  ColorHighlightPopover,
  ColorHighlightPopoverContent,
  ColorHighlightPopoverButton,
} from "@/components/tiptap-ui/color-highlight-popover"
import {
  LinkPopover,
  LinkContent,
  LinkButton,
} from "@/components/tiptap-ui/link-popover"
import { MarkButton } from "@/components/tiptap-ui/mark-button"
import { TextAlignButton } from "@/components/tiptap-ui/text-align-button"
import { UndoRedoButton } from "@/components/tiptap-ui/undo-redo-button"
import {
  SearchAndReplace,
  SearchAndReplaceButton,
} from "@/components/tiptap-ui/search-and-replace"

// --- Icons ---
import { ArrowLeftIcon } from "@/components/tiptap-icons/arrow-left-icon"
import { HighlighterIcon } from "@/components/tiptap-icons/highlighter-icon"
import { LinkIcon } from "@/components/tiptap-icons/link-icon"

// --- Hooks ---
import { useIsBreakpoint } from "@/hooks/use-is-breakpoint"
import { useWindowSize } from "@/hooks/use-window-size"
import { useCursorVisibility } from "@/hooks/use-cursor-visibility"

// --- Components ---
import { ThemeToggle } from "@/components/tiptap-templates/simple/theme-toggle"

// --- Lib ---
import { handleImageUpload, MAX_FILE_SIZE } from "@/lib/tiptap-utils"

// --- Styles ---
import "@/components/tiptap-templates/simple/simple-editor.scss"

import content from "@/components/tiptap-templates/simple/data/content.json"

const SEARCH_AND_REPLACE_SCROLL_OPTIONS: ScrollIntoViewOptions = {
  block: "center",
}

const EMPTY_EDITOR_DOC: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
}

const MainToolbarContent = ({
  editor,
  onHighlighterClick,
  onLinkClick,
  onSearchAndReplaceClick,
  isSearchAndReplaceOpen,
  searchAndReplaceButtonRef,
  isMobile,
  internalLinks,
}: {
  editor: ReturnType<typeof useEditor>
  onHighlighterClick: () => void
  onLinkClick: () => void
  onSearchAndReplaceClick: () => void
  isSearchAndReplaceOpen: boolean
  searchAndReplaceButtonRef: React.RefObject<HTMLButtonElement | null>
  isMobile: boolean
  internalLinks: Array<{ label: string; href: string }>
}) => {
  return (
    <>
      <Spacer />

      <ToolbarGroup>
        <UndoRedoButton action="undo" />
        <UndoRedoButton action="redo" />
      </ToolbarGroup>

      <ToolbarSeparator />

      <TableControls editor={editor} />

      <ToolbarSeparator />

      <ToolbarGroup>
        <HeadingDropdownMenu modal={false} levels={[1, 2, 3, 4]} />
        <ListDropdownMenu
          modal={false}
          types={["bulletList", "orderedList", "taskList"]}
        />
        <BlockquoteButton />
        <CodeBlockButton />
      </ToolbarGroup>

      <ToolbarSeparator />

      <ToolbarGroup>
        <MarkButton type="bold" />
        <MarkButton type="italic" />
        <MarkButton type="strike" />
        <MarkButton type="code" />
        <MarkButton type="underline" />
        {!isMobile ? (
          <ColorHighlightPopover />
        ) : (
          <ColorHighlightPopoverButton onClick={onHighlighterClick} />
        )}
        {!isMobile ? <LinkPopover internalLinks={internalLinks} /> : <LinkButton onClick={onLinkClick} />}
      </ToolbarGroup>

      <ToolbarSeparator />

      <ToolbarGroup>
        <MarkButton type="superscript" />
        <MarkButton type="subscript" />
      </ToolbarGroup>

      <ToolbarSeparator />

      <ToolbarGroup>
        <TextAlignButton align="left" />
        <TextAlignButton align="center" />
        <TextAlignButton align="right" />
        <TextAlignButton align="justify" />
      </ToolbarGroup>

      <ToolbarSeparator />

      <ToolbarGroup>
        <ImageUploadButton text="Add" />
      </ToolbarGroup>

      <Spacer />

      {isMobile && <ToolbarSeparator />}

      <ToolbarGroup>
        <SearchAndReplaceButton
          ref={searchAndReplaceButtonRef}
          aria-expanded={isSearchAndReplaceOpen}
          data-active-state={isSearchAndReplaceOpen ? "on" : "off"}
          onClick={onSearchAndReplaceClick}
        />
        <ThemeToggle />
      </ToolbarGroup>
    </>
  )
}

function TableControls({ editor }: { editor: ReturnType<typeof useEditor> }) {
  const [open, setOpen] = useState(false)
  const inTable = useEditorState({ editor, selector: ({ editor: currentEditor }) => currentEditor?.isActive("table") ?? false })
  if (!editor) return null
  const run = (action: () => boolean) => { action(); setOpen(false) }
  const insertTable = (size: number) => {
    const table = createTable(editor.schema, size, size, true)
    return editor.chain().focus().insertContent(table).run()
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant={inTable ? "secondary" : "ghost"} aria-label="Table options" aria-expanded={open} tooltip="Table">
          <Table2 className="tiptap-button-icon" /><span className="tiptap-button-text">Table</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="table-controls-popover" align="start" aria-label="Table options">
        <div className="table-controls-heading"><strong>{inTable ? "Edit table" : "Insert table"}</strong><span>{inTable ? "Manage rows, columns, and headers" : "Choose a starting size"}</span></div>
        {!inTable ? (
          <div className="table-insert-grid" role="group" aria-label="Insert table size">
            {[2, 3, 4, 5].map((size) => <Button key={size} variant="outline" size="small" onClick={() => run(() => insertTable(size))}>{size} × {size}</Button>)}
          </div>
        ) : (
          <div className="table-action-grid">
            <Button variant="ghost" onClick={() => run(() => editor.chain().focus().addRowAfter().run())}><Rows3 className="tiptap-button-icon" />Add row below</Button>
            <Button variant="ghost" onClick={() => run(() => editor.chain().focus().addColumnAfter().run())}><Columns3 className="tiptap-button-icon" />Add column right</Button>
            <Button variant="ghost" onClick={() => run(() => editor.chain().focus().deleteRow().run())}><Rows3 className="tiptap-button-icon" />Delete row</Button>
            <Button variant="ghost" onClick={() => run(() => editor.chain().focus().deleteColumn().run())}><Columns3 className="tiptap-button-icon" />Delete column</Button>
            <Button variant="ghost" onClick={() => run(() => editor.chain().focus().toggleHeaderRow().run())}><Plus className="tiptap-button-icon" />Toggle header row</Button>
            <Button variant="ghost" className="table-delete-action" onClick={() => run(() => editor.chain().focus().deleteTable().run())}><Trash2 className="tiptap-button-icon" />Delete table</Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

const MobileToolbarContent = ({
  type,
  onBack,
  internalLinks,
}: {
  type: "highlighter" | "link"
  onBack: () => void
  internalLinks: Array<{ label: string; href: string }>
}) => (
  <>
    <ToolbarGroup>
      <Button variant="ghost" onClick={onBack}>
        <ArrowLeftIcon className="tiptap-button-icon" />
        {type === "highlighter" ? (
          <HighlighterIcon className="tiptap-button-icon" />
        ) : (
          <LinkIcon className="tiptap-button-icon" />
        )}
      </Button>
    </ToolbarGroup>

    <ToolbarSeparator />

    {type === "highlighter" ? (
      <ColorHighlightPopoverContent />
    ) : (
      <LinkContent internalLinks={internalLinks} />
    )}
  </>
)

export function SimpleEditor({
  value,
  onChange,
  className,
  internalLinks = [],
  editable = true,
}: {
  value?: JSONContent
  onChange?: (value: JSONContent) => void
  className?: string
  internalLinks?: Array<{ label: string; href: string }>
  editable?: boolean
}) {
  const isMobile = useIsBreakpoint()
  const { height } = useWindowSize()
  const [mobileView, setMobileView] = useState<"main" | "highlighter" | "link">(
    "main"
  )
  const [isSearchAndReplaceOpen, setIsSearchAndReplaceOpen] = useState(false)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const searchAndReplaceButtonRef = useRef<HTMLButtonElement>(null)

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    editorProps: {
      attributes: {
        autocomplete: "off",
        autocorrect: "off",
        autocapitalize: "off",
        "aria-label": editable ? "Main content area, start typing to enter text." : "Post content preview",
        class: "simple-editor",
      },
    },
    extensions: [
      StarterKit.configure({
        horizontalRule: false,
        link: {
          openOnClick: !editable,
          enableClickSelection: true,
        },
      }),
      HorizontalRule,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Highlight.configure({ multicolor: true }),
      Image,
      Typography,
      Superscript,
      Subscript,
      Selection,
      FindAndReplace.configure({
        searchDebounceMs: 500,
        injectCSS: false,
      }),
      ImageUploadNode.configure({
        accept: "image/png,image/jpeg,image/webp,image/avif,image/gif",
        maxSize: MAX_FILE_SIZE,
        limit: 3,
        upload: handleImageUpload,
        onError: (error) => console.error("Upload failed:", error),
      }),
    ],
    content:
      value?.type === "doc" && Array.isArray(value.content)
        ? value
        : value
          ? EMPTY_EDITOR_DOC
          : content,
    onUpdate: ({ editor }) => onChange?.(editor.getJSON()),
  })

  useEffect(() => {
    if (!editor || !value || value.type !== "doc" || !Array.isArray(value.content)) return
    if (JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) {
      editor.commands.setContent(value, { emitUpdate: false })
    }
  }, [editor, value])

  const rect = useCursorVisibility({
    editor,
    overlayHeight: toolbarRef.current?.getBoundingClientRect().height ?? 0,
  })

  useEffect(() => {
    if (!isMobile && mobileView !== "main") {
      setMobileView("main")
    }
  }, [isMobile, mobileView])

  const openSearchAndReplace = useCallback(() => {
    setMobileView("main")
    setIsSearchAndReplaceOpen(true)
  }, [])

  const closeSearchAndReplace = useCallback(() => {
    setIsSearchAndReplaceOpen(false)
    searchAndReplaceButtonRef.current?.focus()
  }, [])

  const toggleSearchAndReplace = useCallback(() => {
    if (isSearchAndReplaceOpen) {
      closeSearchAndReplace()
      return
    }

    openSearchAndReplace()
  }, [closeSearchAndReplace, isSearchAndReplaceOpen, openSearchAndReplace])

  return (
    <div className={className ?? "simple-editor-wrapper"}>
      {editor ? (
        <EditorContext.Provider value={{ editor }}>
          {editable && (
            <>
              <Toolbar
                ref={toolbarRef}
                style={{
                  ...(isMobile
                    ? {
                        bottom: `calc(100% - ${height - rect.y}px)`,
                      }
                    : {}),
                }}
              >
                {mobileView === "main" ? (
                  <MainToolbarContent
                    editor={editor}
                    onHighlighterClick={() => setMobileView("highlighter")}
                    onLinkClick={() => setMobileView("link")}
                    onSearchAndReplaceClick={toggleSearchAndReplace}
                    isSearchAndReplaceOpen={isSearchAndReplaceOpen}
                    searchAndReplaceButtonRef={searchAndReplaceButtonRef}
                    isMobile={isMobile}
                    internalLinks={internalLinks}
                  />
                ) : (
                  <MobileToolbarContent
                    type={mobileView === "highlighter" ? "highlighter" : "link"}
                    onBack={() => setMobileView("main")}
                    internalLinks={internalLinks}
                  />
                )}
              </Toolbar>

              <SearchAndReplace
                className="simple-editor-search-and-replace"
                open={isSearchAndReplaceOpen}
                onOpen={openSearchAndReplace}
                onClose={closeSearchAndReplace}
                scrollIntoViewOptions={SEARCH_AND_REPLACE_SCROLL_OPTIONS}
              />
            </>
          )}

          <EditorContent
            editor={editor}
            role={editable ? "presentation" : undefined}
            className="simple-editor-content"
          />
        </EditorContext.Provider>
      ) : null}
    </div>
  )
}
