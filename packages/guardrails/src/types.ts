export type GuardrailId =
  | 'GR-1'
  | 'GR-2'
  | 'GR-3'
  | 'GR-4'
  | 'GR-5'
  | 'GR-6'
  | 'GR-7'
  | 'GR-8'
  | 'GR-9'
  | 'GR-10'
  | 'GR-11';

export type GuardrailStatus = 'pass' | 'warn' | 'fail';

export interface GuardrailResult {
  id: GuardrailId;
  status: GuardrailStatus;
  message: string;
  details?: Record<string, unknown>;
}