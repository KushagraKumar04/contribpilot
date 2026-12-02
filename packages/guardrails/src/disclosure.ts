import type { GuardrailResult } from './types';

export function ensureDisclosure(
  prBody: string,
  disclosureText: string,
  required: boolean
): { body: string; result: GuardrailResult } {
  if (!required) {
    return {
      body: prBody,
      result: {
        id: 'GR-8',
        status: 'pass',
        message: 'Disclosure is not required by policy'
      }
    };
  }

  if (prBody.toLowerCase().includes(disclosureText.toLowerCase())) {
    return {
      body: prBody,
      result: {
        id: 'GR-8',
        status: 'pass',
        message: 'Disclosure line is present in the pull request body'
      }
    };
  }

  const separator = prBody.trim().length > 0 ? '\n\n' : '';
  const body = `${prBody.trimEnd()}${separator}${disclosureText}`;

  return {
    body,
    result: {
      id: 'GR-8',
      status: 'warn',
      message: 'Disclosure line was missing and has been added to the pull request body'
    }
  };
}