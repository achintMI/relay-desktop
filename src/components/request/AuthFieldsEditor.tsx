import type { AuthConfig, Environment } from '../../types';
import { createAuthOfType } from '../../utils/auth';
import { VariableAwareInput } from './VariableAwareInput';

interface AuthFieldsEditorProps {
  auth: AuthConfig;
  onChange: (auth: AuthConfig) => void;
  environment: Environment;
}

export function AuthFieldsEditor({ auth, onChange, environment }: AuthFieldsEditorProps) {
  return (
    <div className="auth-fields">
      <label>
        Type
        <select value={auth.type} onChange={(event) => onChange(createAuthOfType(event.target.value as AuthConfig['type']))}>
          <option value="none">No Auth</option>
          <option value="bearer">Bearer Token</option>
          <option value="basic">Basic Auth</option>
          <option value="apiKey">API Key</option>
        </select>
      </label>

      {auth.type === 'bearer' && (
        <label>
          Token
          <VariableAwareInput
            className="auth-input"
            value={auth.token}
            onChange={(token) => onChange({ ...auth, token })}
            environment={environment}
            placeholder="{{authToken}}"
            ariaLabel="Bearer token"
          />
        </label>
      )}

      {auth.type === 'basic' && (
        <>
          <label>
            Username
            <VariableAwareInput
              className="auth-input"
              value={auth.username}
              onChange={(username) => onChange({ ...auth, username })}
              environment={environment}
              placeholder="username"
              ariaLabel="Basic auth username"
            />
          </label>
          <label>
            Password
            <VariableAwareInput
              className="auth-input"
              value={auth.password}
              onChange={(password) => onChange({ ...auth, password })}
              environment={environment}
              placeholder="password"
              ariaLabel="Basic auth password"
            />
          </label>
        </>
      )}

      {auth.type === 'apiKey' && (
        <>
          <label>
            Key
            <VariableAwareInput
              className="auth-input"
              value={auth.key}
              onChange={(key) => onChange({ ...auth, key })}
              environment={environment}
              placeholder="X-API-Key"
              ariaLabel="API key name"
            />
          </label>
          <label>
            Value
            <VariableAwareInput
              className="auth-input"
              value={auth.value}
              onChange={(value) => onChange({ ...auth, value })}
              environment={environment}
              placeholder="{{apiKey}}"
              ariaLabel="API key value"
            />
          </label>
          <label>
            Add to
            <select
              value={auth.placement}
              onChange={(event) => onChange({ ...auth, placement: event.target.value as 'header' | 'query' })}
            >
              <option value="header">Header</option>
              <option value="query">Query Param</option>
            </select>
          </label>
        </>
      )}
    </div>
  );
}
