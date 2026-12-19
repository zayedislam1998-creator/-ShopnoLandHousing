'use client'

import { useState } from 'react'
import { Extension, Mark, Node } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import Document from '@tiptap/extension-document'
import Paragraph from '@tiptap/extension-paragraph'
import Text from '@tiptap/extension-text'
import Bold from '@tiptap/extension-bold'
import Italic from '@tiptap/extension-italic'
import Underline from '@tiptap/extension-underline'
import { history, undo, redo } from '@tiptap/pm/history'
import { Bold as BoldIcon, Italic as ItalicIcon, Underline as UnderlineIcon, Heading, List, ListOrdered, Highlighter, ImagePlus, Undo2, Redo2, RemoveFormatting } from 'lucide-react'
import MediaPickerModal from '@admin/components/media/MediaPickerModal'
import styles from './ProductDocument.module.css'

const extensions = [
  Document, Paragraph, Text, Bold, Italic, Underline,
  Mark.create({
    name: 'highlight',
    parseHTML: () => [{ tag: 'mark' }, { tag: 'span[style*="background-color"]' }],
    renderHTML: () => ['mark', 0],
  }),
  ...['h2', 'h3', 'h4'].map(tag => Node.create({
    name: tag, group: 'block', content: 'inline*', defining: true,
    parseHTML: () => [{ tag }], renderHTML: () => [tag, 0],
  })),
  ...['ul', 'ol'].map(tag => Node.create({
    name: tag, group: 'block list', content: 'listItem+',
    parseHTML: () => [{ tag }], renderHTML: () => [tag, 0],
  })),
  Node.create({
    name: 'listItem', content: 'paragraph block*', defining: true,
    parseHTML: () => [{ tag: 'li' }], renderHTML: () => ['li', 0],
    addKeyboardShortcuts() {
      return {
        Enter: () => this.editor.commands.splitListItem('listItem'),
        Backspace: () => this.editor.state.selection.$from.parentOffset === 0 && this.editor.state.selection.empty && this.editor.commands.liftListItem('listItem'),
      }
    },
  }),
  Node.create({
    name: 'hardBreak', group: 'inline', inline: true, selectable: false,
    parseHTML: () => [{ tag: 'br' }], renderHTML: () => ['br'],
    addKeyboardShortcuts() { return { 'Shift-Enter': () => this.editor.commands.insertContent({ type: 'hardBreak' }) } },
  }),
  Node.create({
    name: 'image', group: 'block', draggable: true,
    addAttributes: () => ({ src: { default: '' }, alt: { default: '' } }),
    parseHTML: () => [{ tag: 'img[src]', getAttrs: el => /^(?:https?:\/\/|\/(?!\/))/i.test(el.getAttribute('src') || '') ? {} : false }],
    renderHTML: ({ HTMLAttributes }) => ['img', HTMLAttributes],
  }),
  Extension.create({
    name: 'documentHistory',
    addProseMirrorPlugins: () => [history()],
    addKeyboardShortcuts() {
      return { 'Mod-z': () => undo(this.editor.state, this.editor.view.dispatch), 'Mod-Shift-z': () => redo(this.editor.state, this.editor.view.dispatch) }
    },
  }),
]

export default function ProductDocument({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const [picker, setPicker] = useState(false)
  const editor = useEditor({
    extensions, immediatelyRender: false,
    content: /<(?:p|div|h[1-6]|span|mark|strong|b|em|i|u|br|ul|ol|img)\b/i.test(value) ? value :
      { type: 'doc', content: value.split(/\r?\n/).map(text => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] })) },
    editorProps: { attributes: { role: 'textbox', 'aria-label': 'Full description', 'aria-multiline': 'true' } },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
    shouldRerenderOnTransaction: true,
  })
  if (!editor) return <div className="p-3">Loading editor…</div>
  const chain = () => editor.chain().focus()
  const tools = [
    { label: 'Undo', icon: Undo2, run: () => undo(editor.state, editor.view.dispatch) },
    { label: 'Redo', icon: Redo2, run: () => redo(editor.state, editor.view.dispatch) },
    { label: 'Heading', icon: Heading, mark: 'h3', run: () => chain().toggleNode('h3', 'paragraph').run() },
    { label: 'Bold', icon: BoldIcon, mark: 'bold', run: () => chain().toggleBold().run() },
    { label: 'Italic', icon: ItalicIcon, mark: 'italic', run: () => chain().toggleItalic().run() },
    { label: 'Underline', icon: UnderlineIcon, mark: 'underline', run: () => chain().toggleUnderline().run() },
    { label: 'Highlight', icon: Highlighter, mark: 'highlight', run: () => chain().toggleMark('highlight').run() },
    { label: 'Bullet list', icon: List, mark: 'ul', run: () => chain().toggleList('ul','listItem').run() },
    { label: 'Numbered list', icon: ListOrdered, mark: 'ol', run: () => chain().toggleList('ol','listItem').run() },
    { label: 'Clear formatting', icon: RemoveFormatting, run: () => chain().unsetAllMarks().clearNodes().run() },
    { label: 'Insert image', icon: ImagePlus, run: () => setPicker(true) },
  ]
  return <div className={styles.document}>
    <div className={styles.tools} role="group" aria-label="Text formatting">
      {tools.map(({label, icon: Icon, run, mark}) => (
        <button key={label} type="button" title={label} aria-label={label} aria-pressed={mark ? editor.isActive(mark) : undefined}
          onMouseDown={e => e.preventDefault()} onClick={() => run()}><Icon size={17} /></button>
      ))}
    </div>
    <EditorContent editor={editor} />
    <MediaPickerModal show={picker} initialFolder="properties" onHide={() => setPicker(false)}
      onSelect={([photo]) => {
        if (photo) chain().insertContent({ type: 'image', attrs: { src: photo.url, alt: photo.altText || photo.title || '' } }).run()
      }} />
  </div>
}
