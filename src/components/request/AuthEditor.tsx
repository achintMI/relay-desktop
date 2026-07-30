import type { AuthConfig, Environment, RequestAuth } from '../../types';
import { describeAuth } from '../../utils/auth';
import { AuthFieldsEditor } from './AuthFieldsEditor';

interface AuthEditorProps {
  auth: RequestAuth;
  onChange: (auth: RequestAuth) => void;
  environment: Environment;
  isBound: boolean;
  collectionAuth: AuthConfig | undefined;
}

export function AuthEditor({ auth, onChange, environment, isBound, collectionAuth }: AuthEditorProps) {
  const isInherited = auth.type === 'inherit';

  return (
    <div className="auth-editor">
      <div className="editor-header">
        <h2>Auth</h2>
      </div>

      {isBound && (
        <label className="inherit-toggle">
          <input
            type="checkbox"
            checked={isInherited}
            onChange={(event) => onChange(event.target.checked ? { type: 'inherit' } : { type: 'none' })}
          />
          Inherit from collection ({describeAuth(collectionAuth ?? { type: 'none' })})
        </label>
      )}

      {!isInherited && <AuthFieldsEditor auth={auth as AuthConfig} onChange={onChange} environment={environment} />}
    </div>
  );
}
