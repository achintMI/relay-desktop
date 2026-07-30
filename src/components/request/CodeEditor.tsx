import { useMemo } from 'react';
import CodeMirror, { EditorView } from '@uiw/react-codemirror';
import type { Extension, ViewUpdate } from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { xml } from '@codemirror/lang-xml';
import { syntaxHighlighting } from '@codemirror/language';
import { Decoration, ViewPlugin } from '@codemirror/view';
import type { DecorationSet } from '@codemirror/view';
import { RangeSetBuilder } from '@codemirror/state';
import type { BodyLanguage, Environment } from '../../types';
import { findUnresolvedVariables } from '../../utils/interpolation';
import { relayHighlightStyle, relayTheme } from './codeMirrorTheme';

const VARIABLE_REGEX = /{{\s*([a-zA-Z0-9_.-]+)\s*}}/g;

function buildVariableDecorations(text: string, environment: Environment): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  let match: RegExpExecArray | null;
  VARIABLE_REGEX.lastIndex = 0;
  while ((match = VARIABLE_REGEX.exec(text))) {
    const name = match[1];
    const isUnresolved = findUnresolvedVariables(match[0], environment).length > 0;
    const start = match.index;
    const end = start + match[0].length;
    builder.add(
      start,
      end,
      Decoration.mark({
        class: isUnresolved ? 'var-token unresolved' : 'var-token',
        attributes: isUnresolved ? { title: `Missing variable: ${name}` } : {},
      }),
    );
  }
  return builder.finish();
}

function variableTokenPlugin(environment: Environment) {
  return ViewPlugin.define(
    (view) => ({
      decorations: buildVariableDecorations(view.state.doc.toString(), environment),
      update(update: ViewUpdate) {
        if (update.docChanged) {
          this.decorations = buildVariableDecorations(update.state.doc.toString(), environment);
        }
      },
    }),
    { decorations: (instance) => instance.decorations },
  );
}

function languageExtension(bodyLanguage: BodyLanguage): Extension[] {
  if (bodyLanguage === 'json') return [json()];
  if (bodyLanguage === 'xml') return [xml()];
  return [];
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  bodyLanguage: BodyLanguage;
  environment: Environment;
}

export function CodeEditor({ value, onChange, onBlur, bodyLanguage, environment }: CodeEditorProps) {
  const extensions = useMemo(
    () => [
      ...languageExtension(bodyLanguage),
      syntaxHighlighting(relayHighlightStyle),
      variableTokenPlugin(environment),
      EditorView.lineWrapping,
    ],
    [bodyLanguage, environment],
  );

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      theme={relayTheme}
      extensions={extensions}
      basicSetup={{ foldGutter: false, highlightActiveLine: true }}
      height="220px"
      className="code-editor mono"
    />
  );
}
