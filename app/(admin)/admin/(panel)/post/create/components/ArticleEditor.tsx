'use client'

import { useEffect } from 'react'
import { EditorContent, useEditor, type JSONContent } from '@tiptap/react'
import Document from '@tiptap/extension-document'
import Paragraph from '@tiptap/extension-paragraph'
import Text from '@tiptap/extension-text'
import Bold from '@tiptap/extension-bold'
import Italic from '@tiptap/extension-italic'
import Underline from '@tiptap/extension-underline'
import { articleRuns, encodeArticle, type ArticleRun } from '@/lib/article'

const extensions = [Document, Paragraph, Text, Bold, Italic, Underline]
const marks = ['bold', 'italic', 'underline'] as const

function documentFor(value: string): JSONContent {
  const content: JSONContent[] = [{ type: 'paragraph', content: [] }]
  for (const run of articleRuns(value)) {
    const segments = run.insert.split('\n')
    for (const [index, text] of segments.entries()) {
      if (index) content.push({ type: 'paragraph', content: [] })
      if (text) content.at(-1)?.content?.push({
        type: 'text',
        text,
        marks: marks.filter(mark => run.attributes?.[mark]).map(type => ({ type })),
      })
    }
  }
  return { type: 'doc', content }
}

function articleFor(doc: JSONContent) {
  const runs: ArticleRun[] = []
  for (const [index, paragraph] of (doc.content ?? []).entries()) {
    if (index) runs.push({ insert: '\n' })
    for (const node of paragraph.content ?? []) {
      if (node.text) runs.push({
        insert: node.text,
        attributes: Object.fromEntries((node.marks ?? []).map(mark => [mark.type, true])),
      })
    }
  }
  return encodeArticle(runs)
}

export default function ArticleEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const editor = useEditor({
    extensions,
    content: documentFor(value),
    immediatelyRender: false,
    editorProps: { attributes: { class: 'p-3', style: 'min-height: 12rem', 'aria-label': 'Article body' } },
    onUpdate: ({ editor }) => onChange(articleFor(editor.getJSON())),
  })

  useEffect(() => {
    if (editor && articleFor(editor.getJSON()) !== value) {
      const document = documentFor(value)
      if (!editor.state.doc.eq(editor.schema.nodeFromJSON(document))) {
        editor.commands.setContent(document, { emitUpdate: false })
      }
    }
  }, [editor, value])

  return (
    <div className="border rounded">
      <div className="border-bottom p-2 d-flex gap-2">
        {marks.map(mark => (
          <button
            key={mark}
            type="button"
            className="btn btn-outline-secondary btn-sm text-capitalize"
            disabled={!editor}
            onClick={() => editor?.chain().focus().toggleMark(mark).run()}
          >
            {mark}
          </button>
        ))}
        <button type="button" className="btn btn-outline-secondary btn-sm" disabled={!editor}
          onClick={() => editor?.chain().focus().unsetAllMarks().run()}>
          Clear formatting
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
