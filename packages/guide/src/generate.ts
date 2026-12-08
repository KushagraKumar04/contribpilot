import type { Guide, GuideCommand, GuideContext, GuideStep } from './types';

function branchSlug(input: string): string {
  const ascii = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii.slice(0, 40) || 'change';
}

function defaultBranchName(ctx: GuideContext): string {
  const slug = branchSlug(ctx.opportunity.title);
  const prefix = typePrefix(ctx.opportunity.type);
  if (ctx.rules.branchNaming && ctx.rules.branchNaming.length > 0) {
    return `${ctx.rules.branchNaming.replace(/[<>]/g, '').trim()}/${slug}`;
  }
  return `${prefix}/${slug}`;
}

function typePrefix(type: string): string {
  switch (type) {
    case 'typo':
    case 'broken_link':
    case 'docs_gap':
    case 'api_docs':
      return 'docs';
    case 'test_gap':
      return 'test';
    case 'ci':
      return 'ci';
    case 'dependency':
      return 'chore';
    case 'a11y':
      return 'fix';
    case 'labeled_issue':
    case 'actionable_issue':
    case 'feature_request':
      return 'fix';
    default:
      return 'chore';
  }
}

function commitSubject(ctx: GuideContext): string {
  const convention = ctx.rules.commitConvention;
  const title = ctx.opportunity.title.replace(/[\r\n]+/g, ' ').slice(0, 80);
  if (convention === 'conventional') {
    const prefix = typePrefix(ctx.opportunity.type);
    const scope = ctx.opportunity.files[0]?.split('/')[0] ?? ctx.name;
    return `${prefix}(${scope}): ${title}`;
  }
  if (convention === 'gitmoji') {
    return `:memo: ${title}`;
  }
  return title;
}

function claimStep(ctx: GuideContext, id: number): GuideStep | null {
  if (!ctx.rules.issueFirst) return null;
  return {
    id,
    title: 'Comment on the issue first',
    why: 'This repository asks contributors to discuss before opening a pull request.',
    commands: [],
    notes: [
      'Post a short comment saying you would like to work on this. Wait for a maintainer to respond.',
      'Do not open the pull request until you have a go-ahead.'
    ]
  };
}

function forkCommands(ctx: GuideContext): GuideCommand[] {
  return [
    {
      label: `Fork ${ctx.repoFullName} to your account`,
      command: `gh repo fork ${ctx.repoFullName} --clone=false`
    }
  ];
}

function cloneCommands(ctx: GuideContext): GuideCommand[] {
  return [
    {
      label: 'Clone your fork',
      command: `git clone https://github.com/${ctx.userLogin}/${ctx.name}.git`
    },
    {
      label: 'Enter the repository',
      command: `cd ${ctx.name}`
    },
    {
      label: 'Add upstream',
      command: `git remote add upstream https://github.com/${ctx.owner}/${ctx.name}.git`
    },
    {
      label: 'Fetch upstream',
      command: 'git fetch upstream'
    }
  ];
}

function branchCommands(ctx: GuideContext): GuideCommand[] {
  const branch = defaultBranchName(ctx);
  return [
    {
      label: `Create the branch from upstream/${ctx.defaultBranch}`,
      command: `git checkout -b ${branch} upstream/${ctx.defaultBranch}`
    }
  ];
}

function setupCommands(ctx: GuideContext): GuideCommand[] {
  if (ctx.rules.setupCommands.length > 0) {
    return ctx.rules.setupCommands.map((cmd) => ({
      label: 'Run the setup command from the repository docs',
      command: cmd
    }));
  }
  return [
    {
      label: 'Install dependencies',
      command: 'pnpm install'
    }
  ];
}

function checkCommands(ctx: GuideContext): GuideCommand[] {
  const out: GuideCommand[] = [];
  for (const cmd of ctx.rules.lintCommands) {
    out.push({ label: 'Lint', command: cmd });
  }
  for (const cmd of ctx.rules.testCommands) {
    out.push({ label: 'Test', command: cmd });
  }
  if (out.length === 0) {
    out.push({ label: 'Run the repository checks', command: 'pnpm test' });
  }
  return out;
}

function commitCommands(ctx: GuideContext): GuideCommand[] {
  const message = commitSubject(ctx);
  const signed = ctx.rules.dcoRequired ? ' -s' : '';
  const withIssue =
    ctx.linkedIssueNumber !== undefined
      ? `${message}\n\nFixes #${ctx.linkedIssueNumber}`
      : message;
  return [
    {
      label: 'Stage changes',
      command: 'git add -A'
    },
    {
      label: 'Commit',
      command: `git commit${signed} -m "${withIssue.replace(/"/g, '\\"')}"`
    }
  ];
}

function pushCommands(ctx: GuideContext): GuideCommand[] {
  const branch = defaultBranchName(ctx);
  return [
    {
      label: 'Push the branch to your fork',
      command: `git push -u origin ${branch}`
    }
  ];
}

function openPrCommands(ctx: GuideContext): GuideCommand[] {
  const branch = defaultBranchName(ctx);
  const title = ctx.opportunity.title.replace(/"/g, '\\"').slice(0, 100);
  return [
    {
      label: 'Open the pull request as a draft',
      command: `gh pr create --repo ${ctx.repoFullName} --base ${ctx.defaultBranch} --head ${ctx.userLogin}:${branch} --title "${title}" --draft --fill`
    }
  ];
}

function stepsFor(ctx: GuideContext): GuideStep[] {
  const steps: GuideStep[] = [
    {
      id: 1,
      title: 'Confirm the repository welcomes contributions',
      why: 'An active repository with recent external pull requests is more likely to review your work.',
      commands: [
        {
          label: 'Look at recent merged pull requests',
          command: `gh pr list --repo ${ctx.repoFullName} --state merged --limit 10`
        }
      ],
      notes: ['Check that a maintainer merged a pull request from outside the team in the last few months.']
    },
    {
      id: 2,
      title: 'Read the repository rules',
      why: 'Contribution rules change what is expected in a pull request. Following them avoids review churn.',
      commands: [],
      notes: [
        ctx.rules.claRequired ? 'A CLA is required for this repository.' : 'No CLA was detected.',
        ctx.rules.dcoRequired ? 'Commits must be signed off.' : 'Sign-off is not required.',
        ctx.rules.issueFirst
          ? 'This repository asks contributors to open an issue first.'
          : 'You can open a pull request directly.'
      ]
    }
  ];

  const claim = claimStep(ctx, steps.length + 1);
  if (claim) steps.push(claim);

  let counter = steps.length + 1;
  const nextId = (): number => {
    const value = counter;
    counter += 1;
    return value;
  };

  steps.push(
    {
      id: nextId(),
      title: 'Fork the repository',
      why: 'Your fork is where you push the branch. Maintainers never need write access to your account.',
      commands: forkCommands(ctx),
      notes: []
    },
    {
      id: nextId(),
      title: 'Clone your fork and add upstream',
      why: 'Upstream is the original repository. Keeping it as a remote makes it easy to stay current.',
      commands: cloneCommands(ctx),
      notes: []
    },
    {
      id: nextId(),
      title: 'Create a branch from the latest upstream commit',
      why: 'A new branch keeps your work separate from the default branch and simplifies review.',
      commands: branchCommands(ctx),
      notes: []
    },
    {
      id: nextId(),
      title: 'Set up the project',
      why: 'Tests and lint only run if dependencies are installed exactly as the maintainers expect.',
      commands: setupCommands(ctx),
      notes: []
    },
    {
      id: nextId(),
      title: 'Make the change',
      why: 'Keep the change focused on the opportunity. Unrelated edits slow review and often get rejected.',
      commands: [],
      notes: [
        ctx.opportunity.files.length > 0
          ? `Expected files to touch: ${ctx.opportunity.files.join(', ')}`
          : 'The files to touch are listed on the opportunity page.'
      ]
    },
    {
      id: nextId(),
      title: 'Run the repository checks locally',
      why: 'Catching failures before pushing saves reviewer time and avoids noisy CI runs.',
      commands: checkCommands(ctx),
      notes: []
    },
    {
      id: nextId(),
      title: 'Commit the change',
      why: ctx.rules.dcoRequired
        ? 'This repository requires a Signed-off-by line on every commit.'
        : 'A clear commit message makes the pull request easier to review.',
      commands: commitCommands(ctx),
      notes: []
    },
    {
      id: nextId(),
      title: 'Push the branch to your fork',
      why: 'The push creates the branch that GitHub compares against the upstream default branch.',
      commands: pushCommands(ctx),
      notes: []
    },
    {
      id: nextId(),
      title: 'Open the pull request',
      why: 'A draft pull request makes CI run without asking for review yet.',
      commands: openPrCommands(ctx),
      notes: [
        'Title and body follow the repository template when one exists.',
        'Mark the pull request ready for review only after CI passes.'
      ]
    },
    {
      id: nextId(),
      title: 'Fill the pull request description',
      why: 'Maintainers read the description first. It should explain what changed and why.',
      commands: [],
      notes: [
        'What changed and why.',
        'How you tested it.',
        ctx.linkedIssueNumber !== undefined
          ? `Reference the issue: Fixes #${ctx.linkedIssueNumber}`
          : 'Reference the issue if one exists.',
        'Disclose AI assistance when required by the repository policy.'
      ]
    },
    {
      id: nextId(),
      title: 'Respond to CI and review',
      why: 'Small, prompt replies keep the pull request alive. Long silences often mean abandoned work.',
      commands: [
        {
          label: 'See the current status',
          command: `gh pr checks --repo ${ctx.repoFullName}`
        }
      ],
      notes: [
        'Read failing checks carefully before pushing again.',
        'Push fixes with new commits. Do not force-push unless a maintainer asks.'
      ]
    },
    {
      id: nextId(),
      title: 'After the merge',
      why: 'A clean up keeps your fork in sync and makes the next contribution easier.',
      commands: [
        {
          label: 'Sync your fork',
          command: `gh repo sync ${ctx.userLogin}/${ctx.name} --source ${ctx.repoFullName}`
        },
        {
          label: 'Delete the local branch',
          command: `git branch -D ${defaultBranchName(ctx)}`
        }
      ],
      notes: []
    }
  );

  return steps;
}

function checklistMarkdown(ctx: GuideContext): string {
  const lines = [
    `## Contributing to ${ctx.repoFullName}`,
    '',
    `- [ ] Read CONTRIBUTING when it exists.`,
    ctx.rules.issueFirst ? '- [ ] Comment on the issue and wait for go-ahead.' : '',
    ctx.rules.claRequired ? '- [ ] Sign the CLA before opening the pull request.' : '',
    ctx.rules.dcoRequired ? '- [ ] Commit with -s to sign off.' : '',
    `- [ ] Branch from upstream/${ctx.defaultBranch}.`,
    `- [ ] Touch only the files the opportunity lists.`,
    '- [ ] Run lint and tests locally.',
    '- [ ] Write a clear commit message and pull request body.',
    ctx.linkedIssueNumber !== undefined
      ? `- [ ] Reference Fixes #${ctx.linkedIssueNumber} in the pull request body.`
      : '',
    '- [ ] Disclose AI assistance when the repository requires it.'
  ].filter((line) => line.length > 0);
  return lines.join('\n');
}

export function generateGuide(ctx: GuideContext): Guide {
  return {
    steps: stepsFor(ctx),
    checklistMarkdown: checklistMarkdown(ctx)
  };
}