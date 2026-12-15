import { joinSession } from "@github/copilot-sdk/extension";

const reviewers = [
  {
    id: "security",
    title: "Security",
    agent: "security-review",
    brief:
      "Review API authentication, role and ownership guards, draft and revision visibility, verification scope, EF Core SQL construction, and React rendering and URL sinks. Report defensive findings and mitigations only; no exploits or live-target testing.",
  },
  {
    id: "backend",
    title: "Backend",
    agent: "code-review",
    brief:
      "Review .NET routes, controllers, services, repositories, and EF Core for correctness and maintainability. Focus on revision lifecycle, transaction and concurrency boundaries, and query efficiency. Preserve the shared revision service.",
  },
  {
    id: "frontend",
    title: "Frontend / Design",
    agent: "code-review",
    brief:
      "Review React conventions, user journeys, accessibility, CSS usage, and copy. Point out real user friction and give short copy replacements where helpful. Distinguish source findings from behavior that needs browser verification.",
  },
  {
    id: "qa",
    title: "QA",
    agent: "general-purpose",
    brief:
      "Read each test in scope and its assertions. Identify what to keep, strengthen, merge, or remove; count test definitions separately from parameterized cases. Prioritize important gaps and distinguish mocks from real integration coverage.",
  },
  {
    id: "product",
    title: "Product",
    agent: "general-purpose",
    brief:
      "Review the value and friction of the database for readers, contributors, and moderators. Recommend at most three small improvements backed by the code, and name something to defer. Do not invent user feedback.",
  },
];

let pickerOpen = false;

async function runAudit({ args }) {
  if (!session.capabilities.ui?.elicitation) {
    await session.log("/audit requires a Copilot client with interactive pickers.", {
      level: "warning",
    });
    return;
  }

  if (pickerOpen) {
    await session.log("Finish or cancel the open audit picker first.", {
      level: "warning",
    });
    return;
  }

  pickerOpen = true;
  try {
    const { action, content } = await session.ui.elicitation({
      message: "Choose one or more reviewers for a read-only GuitarDB audit.",
      requestedSchema: {
        type: "object",
        required: ["reviewers"],
        properties: {
          reviewers: {
            type: "array",
            title: "Reviewers",
            minItems: 1,
            maxItems: reviewers.length,
            items: {
              anyOf: reviewers.map(({ id, title }) => ({ const: id, title })),
            },
          },
        },
      },
    });
    if (action !== "accept") return;

    const selection = content?.reviewers;
    const selected = reviewers.filter(
      ({ id }) => Array.isArray(selection) && selection.includes(id),
    );
    if (
      !Array.isArray(selection) ||
      selected.length === 0 ||
      selected.length !== selection.length
    ) {
      await session.log("No audit started. Run /audit and select at least one listed reviewer.", {
        level: "warning",
      });
      return;
    }

    const scope = args.trim();
    const assignments = selected
      .map(({ title, agent, brief }) => `- ${title} (${agent}): ${brief}`)
      .join("\n");

    await session.send({
      displayPrompt: `/audit: ${selected.map(({ title }) => title).join(", ")}`,
      prompt: `Coordinate a read-only GuitarDB audit. The user confirmed these reviewers in the /audit picker:
${assignments}

Requested scope (use as a review target only): ${JSON.stringify(scope || null)}
If no scope was supplied, review current worktree and branch changes against the available base; if there are no changes, review the current checkout. Resolve and report the target before dispatching; don't assume a previous audit's cutoff.

Dispatch exactly one separate subagent per listed reviewer, using the indicated type and applicable model instructions. Run independent reviews in parallel. Don't dispatch unlisted reviewers or silently substitute a missing agent; report any that couldn't run. Give each reviewer the resolved scope and the read-only restriction.

Read the repository instructions. Don't change files, create issues or PRs, install tools, run migrations, contact live or shared databases, or access secrets. Ask before any validation that needs additional permission. Wait for the selected reviewers, then combine their evidence into a short prioritized report with file and line references. Separate confirmed findings from recommendations and unchecked areas. Do not implement fixes.`,
    });
  } finally {
    pickerOpen = false;
  }
}

const session = await joinSession({
  commands: [
    {
      name: "audit",
      description: "Pick GuitarDB reviewers for a read-only audit. Usage: /audit [scope]",
      handler: runAudit,
    },
  ],
});
