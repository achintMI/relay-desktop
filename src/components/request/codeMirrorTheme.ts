import { EditorView } from '@uiw/react-codemirror';
import { HighlightStyle } from '@codemirror/language';
import { tags } from '@lezer/highlight';

export const relayTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#14161b',
      color: '#e4e6ea',
      fontSize: '0.82rem',
      border: 'none',
    },
    '.cm-content': {
      fontFamily: "'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas, monospace",
      padding: '10px 0',
      caretColor: '#e4e6ea',
    },
    '.cm-gutters': { backgroundColor: '#14161b', color: '#6b7078', border: 'none' },
    '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.03)' },
    '.cm-activeLineGutter': { backgroundColor: 'rgba(255,255,255,0.03)' },
    '.cm-selectionBackground, ::selection': { backgroundColor: 'rgba(255,108,55,0.25) !important' },
    '&.cm-focused': { outline: 'none' },
  },
  { dark: true },
);

export const relayHighlightStyle = HighlightStyle.define([
  { tag: tags.propertyName, color: '#79b8ff' },
  { tag: tags.string, color: '#7ee2a8' },
  { tag: tags.number, color: '#6cc4ff' },
  { tag: tags.bool, color: '#eab766' },
  { tag: tags.null, color: '#c9a6ff' },
  { tag: tags.keyword, color: '#eab766' },
  { tag: tags.tagName, color: '#79b8ff' },
  { tag: tags.attributeName, color: '#6cc4ff' },
  { tag: tags.punctuation, color: '#8b909a' },
  { tag: tags.comment, color: '#6b7078' },
  { tag: tags.variableName, color: '#e4e6ea' },
  { tag: tags.function(tags.variableName), color: '#79b8ff' },
  { tag: tags.operator, color: '#8b909a' },
  { tag: tags.definitionKeyword, color: '#eab766' },
  { tag: tags.controlKeyword, color: '#eab766' },
]);
