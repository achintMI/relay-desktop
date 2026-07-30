import { Suspense, lazy } from 'react';
import type { BodyLanguage, Environment } from '../../types';

const CodeEditor = lazy(() => import('./CodeEditor').then((m) => ({ default: m.CodeEditor })));

interface BodyEditorProps {
  body: string;
  bodyLanguage: BodyLanguage;
  onBodyChange: (value: string) => void;
  onBodyLanguageChange: (language: BodyLanguage) => void;
  onBlur: () => void;
  environment: Environment;
}

export function BodyEditor({ body, bodyLanguage, onBodyChange, onBodyLanguageChange, onBlur, environment }: BodyEditorProps) {
  return (
    <>
      <div className="editor-header">
        <h2>Body</h2>
        <label>
          Language
          <select
            value={bodyLanguage}
            onChange={(event) => onBodyLanguageChange(event.target.value as BodyLanguage)}
            aria-label="Body language"
          >
            <option value="json">JSON</option>
            <option value="text">Text</option>
            <option value="xml">XML</option>
          </select>
        </label>
      </div>
      <Suspense fallback={<div className="code-editor-loading">Loading editor…</div>}>
        <CodeEditor
          value={body}
          onChange={onBodyChange}
          onBlur={onBlur}
          bodyLanguage={bodyLanguage}
          environment={environment}
        />
      </Suspense>
    </>
  );
}
