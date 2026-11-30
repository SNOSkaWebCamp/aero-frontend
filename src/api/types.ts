export type UserRole = 'renter' | 'owner';

export interface Session {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  name: string;
  role: UserRole;
}

export type AuthField = 'name' | 'email' | 'password' | 'role';

type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_taken'
  | 'validation'
  | 'registered_sign_in_failed'
  | 'unavailable';

export class AuthError extends Error {
  constructor(readonly code: AuthErrorCode, readonly fields: readonly AuthField[] = []) {
    super(code);
    this.name = 'AuthError';
  }
}

export interface AuthClient {
  getSession(): Promise<Session | null>;
  login(input: Credentials): Promise<Session>;
  register(input: Registration): Promise<Session>;
  logout(): Promise<void>;
}
