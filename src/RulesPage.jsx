import { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import DOMPurify from 'dompurify';
import {
  Bold, Check, FileText, Italic, List, ListOrdered, Quote, Redo2, Strikethrough,
  Underline as UnderlineIcon, Undo2,
} from 'lucide-react';

export default function RulesPage({ rules, isAdmin, onSave }) {
  const [dirty, setDirty] = useState(false);
  const [draft, setDraft] = useState(() => DOMPurify.sanitize(rules));
  const editor = useEditor({
    extensions: [StarterKit, Underline],
    content: draft,
    editable: isAdmin,
    immediatelyRender: false,
    editorProps: { attributes: { class: 'rules-editor-content', 'aria-label': 'League rules rich text' } },
    onUpdate: ({ editor: currentEditor }) => {
      setDraft(currentEditor.getHTML());
      setDirty(true);
    },
  });
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(isAdmin);
  }, [editor, isAdmin]);
  useEffect(() => {
    if (!editor || dirty) return;
    const sanitized = DOMPurify.sanitize(rules);
    if (editor.getHTML() !== sanitized) {
      editor.commands.setContent(sanitized, { emitUpdate: false });
      setDraft(sanitized);
    }
  }, [editor, rules, dirty]);
  const discard = () => {
    const sanitized = DOMPurify.sanitize(rules);
    editor?.commands.setContent(sanitized, { emitUpdate: false });
    setDraft(sanitized);
    setDirty(false);
  };
  const publish = () => {
    const sanitized = DOMPurify.sanitize(draft);
    onSave(sanitized);
    setDraft(sanitized);
    setDirty(false);
  };
  const toolbar = [
    { label: 'Heading 2', icon: <strong>H2</strong>, action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(), active: editor?.isActive('heading', { level: 2 }) },
    { label: 'Heading 3', icon: <strong>H3</strong>, action: () => editor?.chain().focus().toggleHeading({ level: 3 }).run(), active: editor?.isActive('heading', { level: 3 }) },
    { label: 'Bold', icon: <Bold size={16} />, action: () => editor?.chain().focus().toggleBold().run(), active: editor?.isActive('bold') },
    { label: 'Italic', icon: <Italic size={16} />, action: () => editor?.chain().focus().toggleItalic().run(), active: editor?.isActive('italic') },
    { label: 'Underline', icon: <UnderlineIcon size={16} />, action: () => editor?.chain().focus().toggleUnderline().run(), active: editor?.isActive('underline') },
    { label: 'Strikethrough', icon: <Strikethrough size={16} />, action: () => editor?.chain().focus().toggleStrike().run(), active: editor?.isActive('strike') },
    { label: 'Bulleted list', icon: <List size={16} />, action: () => editor?.chain().focus().toggleBulletList().run(), active: editor?.isActive('bulletList') },
    { label: 'Numbered list', icon: <ListOrdered size={16} />, action: () => editor?.chain().focus().toggleOrderedList().run(), active: editor?.isActive('orderedList') },
    { label: 'Quote', icon: <Quote size={16} />, action: () => editor?.chain().focus().toggleBlockquote().run(), active: editor?.isActive('blockquote') },
    { label: 'Undo', icon: <Undo2 size={16} />, action: () => editor?.chain().focus().undo().run(), disabled: !editor?.can().undo() },
    { label: 'Redo', icon: <Redo2 size={16} />, action: () => editor?.chain().focus().redo().run(), disabled: !editor?.can().redo() },
  ];
  return <><div className="page-heading"><div><div className="eyebrow">LEAGUE INFORMATION</div><h1>League rules</h1><p>Official guidelines and policies for players, teams, and supporters.</p></div>{isAdmin && <div className="heading-actions rules-page-actions"><button className="button button-secondary" disabled={!dirty} onClick={discard}>Discard</button><button className="button button-primary" disabled={!dirty} onClick={publish}><Check size={16} /> Publish rules</button></div>}</div>
    <section className="panel rules-panel"><div className="rules-panel-heading"><div><span className="section-kicker">VLSS · OFFICIAL GUIDELINES</span><h2>League handbook</h2><p>{isAdmin ? 'Edit the document below. Changes are published to all league visitors when saved.' : 'The current rules and guidance for the league.'}</p></div><span className="icon-tile lavender"><FileText size={19} /></span></div>
      {isAdmin && <div className="rules-toolbar" role="toolbar" aria-label="Rich text formatting">{toolbar.map((item) => <button type="button" key={item.label} className={`rules-toolbar-button ${item.active ? 'active' : ''}`} aria-label={item.label} title={item.label} disabled={!editor || item.disabled} onClick={item.action}>{item.icon}</button>)}</div>}
      {isAdmin ? <EditorContent editor={editor} /> : <article className="rules-rendered" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(rules) }} />}
      {isAdmin && <div className="rules-editor-footer"><span>{dirty ? 'Unsaved edits' : 'All changes published'}</span><span>Saved with league data</span></div>}
    </section>
  </>;
}
