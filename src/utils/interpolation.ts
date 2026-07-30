import type { Environment, InterpolationResult } from '../types';

const VARIABLE_REGEX = /{{\s*([a-zA-Z0-9_.-]+)\s*}}/g;

export const NO_ENVIRONMENT_ID = 'no-environment';

export const DEFAULT_ENVIRONMENTS: Environment[] = [
  {
    id: NO_ENVIRONMENT_ID,
    name: 'No Environment',
    variables: [],
  },
];

export function interpolateVariables(input: string, environment: Environment): InterpolationResult {
  if (environment.id === NO_ENVIRONMENT_ID) {
    const unresolved = [...input.matchAll(VARIABLE_REGEX)].map((m) => m[1]);
    return { output: input, unresolved, secretSubstrings: [] };
  }

  const map = new Map(environment.variables.map((v) => [v.key, v]));
  const unresolved = new Set<string>();
  const secretSubstrings = new Set<string>();

  const output = input.replace(VARIABLE_REGEX, (_full, key: string) => {
    const variable = map.get(key);
    if (!variable) {
      unresolved.add(key);
      return `{{${key}}}`;
    }
    if (variable.secret && variable.value) {
      secretSubstrings.add(variable.value);
    }
    return variable.value;
  });

  return { output, unresolved: [...unresolved], secretSubstrings: [...secretSubstrings] };
}

export function findUnresolvedVariables(input: string, environment: Environment): string[] {
  return interpolateVariables(input, environment).unresolved;
}
