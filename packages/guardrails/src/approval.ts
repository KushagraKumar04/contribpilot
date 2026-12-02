import type { GuardrailResult } from './types';

export function assertApprovedForPush(status: string): GuardrailResult {
  if (status === 'approved') {
    return {
      id: 'GR-1',
      status: 'pass',
      message: 'Draft has been approved by the user'
    };
  }
  return {
    id: 'GR-1',
    status: 'fail',
    message:
      'The draft has not been approved. Open the workspace, review the full diff, and click Approve patch before proceeding.',
    details: { status }
  };
}