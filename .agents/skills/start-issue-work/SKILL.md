---
name: start-issue-work
description: Check GitHub issue ownership only when the user expresses intent to work on an issue.
---

Before starting a GitHub issue, check the authenticated user's login and current assignees. In autopilot, continue without prompting or changing assignments. Otherwise:

- **Already assigned to the user:** Continue without prompting.
- **Unassigned:** Ask "Are you taking ownership of this issue?" Offer "Assign me and continue" and "Continue without assigning me"; assign only on request.
- **Assigned to someone else:** Ask "Already assigned to **[current assignee]**. Continue anyway?" Replace `[current assignee]` with the actual assignee username(s). Offer Yes/No; proceed only on Yes and leave assignments intact.
