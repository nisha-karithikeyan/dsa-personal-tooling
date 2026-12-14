import {basicSetup} from "codemirror";
import {EditorView, keymap} from "@codemirror/view";
import {EditorState} from "@codemirror/state";
import {python} from "@codemirror/lang-python";
import {indentWithTab, indentMore, indentLess} from "@codemirror/commands";
import {indentUnit, HighlightStyle, syntaxHighlighting} from "@codemirror/language";
import {tags} from "@lezer/highlight";

let current;
window.destroyPythonEditor = () => {
  current?.destroy();
  current = null;
};
window.mountPythonEditor = (textarea, host) => {
  window.destroyPythonEditor();
  current = new EditorView({
    parent: host,
    state: EditorState.create({
      doc: textarea.value,
      extensions: [
        basicSetup,
        python(),
        indentUnit.of("    "),
        EditorState.tabSize.of(4),
        keymap.of([indentWithTab]),
        EditorView.contentAttributes.of({"aria-label": "Python program", spellcheck: "false"}),
        syntaxHighlighting(HighlightStyle.define([
          {tag: tags.keyword, color: "var(--heading)"},
          {tag: [tags.string, tags.number, tags.bool], color: "var(--accent)"},
          {tag: tags.comment, color: "var(--muted)", fontStyle: "italic"},
        ])),
        EditorView.updateListener.of(update => {
          if (!update.docChanged) return;
          textarea.value = update.state.doc.toString();
          textarea.dispatchEvent(new Event("input", {bubbles: true}));
        }),
      ]
    }),
  });
  return current;
};
window.indentPythonEditor = (outdent = false) => {
  if (!current) return;
  (outdent ? indentLess : indentMore)(current);
  current.focus();
};
