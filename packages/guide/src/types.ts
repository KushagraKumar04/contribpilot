export interface GuideCommand {
  label: string;
  command: string;
}

export interface GuideStep {
  id: number;
  title: string;
  why: string;
  commands: GuideCommand[];
  notes: string[];
}

export interface GuideContext {
  owner: string;
  name: string;
  defaultBranch: string;
  repoFullName: string;
  userLogin: string;
  rules: {
    issueFirst: boolean;
    claRequired: boolean;
    dcoRequired: boolean;
    branchNaming?: string | undefined;
    commitConvention: string;
    setupCommands: string[];
    lintCommands: string[];
    testCommands: string[];
    requiredChecks: string[];
  };
  opportunity: {
    title: string;
    type: string;
    files: string[];
  };
  linkedIssueNumber?: number | undefined;
}

export interface Guide {
  steps: GuideStep[];
  checklistMarkdown: string;
}