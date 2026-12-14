import type { BuiltLevel } from '@ology/core';

export interface ViewProps {
  readonly level: BuiltLevel;
  /** Called once the attempt is decided. `explanation` is the teaching payload. */
  onResolve(solved: boolean, explanation: string): void;
}
