import { useMemo } from 'react';
import CodeMirror, { EditorView } from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { shell } from '@codemirror/legacy-modes/mode/shell';
import type { ExportLanguage } from '../../utils/codeExport';
import { relayHighlightStyle, relayTheme } from './codeMirrorTheme';

const shellLanguage = StreamLanguage.define(shell);

function languageExtension(language: ExportLanguage) {
  switch (language) {
    case 'curl':
      return [shellLanguage];
    case 'fetch':
      return [javascript()];
    case 'python':
      return [python()];
  }
}

interface SnippetViewerProps {
  code: string;
  language: ExportLanguage;
}

export function SnippetViewer({ code, language }: SnippetViewerProps) {
  const extensions = useMemo(
    () => [...languageExtension(language), syntaxHighlighting(relayHighlightStyle), EditorView.lineWrapping],
    [language],
  );

  return (
    <CodeMirror
      value={code}
      editable={false}
      theme={relayTheme}
      extensions={extensions}
      basicSetup={{ foldGutter: false, highlightActiveLine: false, highlightActiveLineGutter: false }}
      height="100%"
      className="code-editor mono snippet-viewer"
    />
  );
}
