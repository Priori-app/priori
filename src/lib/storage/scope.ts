export type ProjectScope =
  | { kind: 'anonymous'; owner: 'local' }
  | { kind: 'account-device' | 'cloud'; owner: string }

export function deviceScope(accountId?: string): ProjectScope {
  return accountId
    ? { kind: 'account-device', owner: accountId }
    : { kind: 'anonymous', owner: 'local' }
}
