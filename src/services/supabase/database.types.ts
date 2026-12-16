// Generated database schema lives in database.generated.types.ts.
// Keep application-specific unions here until database enums replace text checks.
export type { Database } from './database.generated.types';
export type AccountStatus = 'pending' | 'active' | 'disabled';
export type AccountRole = 'member' | 'instructor' | 'personal_trainer' | 'nutritionist' | 'admin';
