/**
 * AI ticket auto-resolve.
 *
 * Pipeline: Ticket → Claude (proposes a code fix as JSON) → GitHub (branch + PR).
 *
 * Used only for low/medium priority tickets, triggered manually from the
 * ticket detail page via the "Try AI fix" button.
 */
import Anthropic from "@anthropic-ai/sdk";
import { Octokit } from "@octokit/rest";
import { db } from "@/lib/db";

// ---------- Config ----------

type Config = {
  anthropicKey: string;
  githubPat: string;
  repoOwner: string;
  repoName: string;
  baseBranch?: string;
};

function loadConfig(): Config {
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const githubPat = process.env.GITHUB_PAT?.trim();
  const githubRepo = process.env.GITHUB_REPO?.trim();
  const baseBranch = process.env.GITHUB_BASE_BRANCH?.trim() || undefined;

  const missing: string[] = [];
  if (!anthropicKey) missing.push("ANTHROPIC_API_KEY");
  if (!githubPat) missing.push("GITHUB_PAT");
  if (!githubRepo) missing.push("GITHUB_REPO");
  if (missing.length) {
    throw new Error(
      `AI auto-resolve is not configured. Missing env: ${missing.join(", ")}. ` +
        `Set them in .env and restart the dev server.`
    );
  }

  const [repoOwner, repoName] = githubRepo!.split("/");
  if (!repoOwner || !repoName) {
    throw new Error(
      `GITHUB_REPO must be in the form "owner/repo" (got "${githubRepo}").`
    );
  }

  return {
    anthropicKey: anthropicKey!,
    githubPat: githubPat!,
    repoOwner,
    repoName,
    baseBranch,
  };
}

// ---------- Types ----------

export type ProposedFix = {
  title: string; // PR title
  branchName: string; // git branch (will be prefixed with ai/)
  summary: string; // markdown PR body
  files: Array<{ path: string; content: string }>;
};

type TicketForAI = {
  id: string;
  number: string;
  subject: string;
  description: string;
  priority: string;
  messages: Array<{ content: string; authorName: string; fromCustomer: boolean }>;
};

// ---------- Claude: propose a fix ----------

const FIX_SCHEMA = {
  type: "object",
  required: ["title", "branchName", "summary", "files"],
  additionalProperties: false,
  properties: {
    title: {
      type: "string",
      description:
        "Concise PR title (under 70 chars). Imperative mood: 'Fix login redirect loop'.",
    },
    branchName: {
      type: "string",
      description:
        "Short kebab-case branch slug. Will be prefixed with 'ai/ticket-<num>-'. " +
        "Example: 'fix-login-redirect'. Letters, digits, and dashes only.",
      pattern: "^[a-z0-9][a-z0-9-]{0,40}$",
    },
    summary: {
      type: "string",
      description:
        "Markdown PR body. Explain the root cause, the change, and how to verify. " +
        "Reference the ticket. 2-6 short sections.",
    },
    files: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      description:
        "Files to write. Each file is created or fully overwritten with the given content. " +
        "Use repo-relative POSIX paths (no leading slash). Keep changes minimal.",
      items: {
        type: "object",
        required: ["path", "content"],
        additionalProperties: false,
        properties: {
          path: {
            type: "string",
            description: "Repo-relative POSIX path, e.g. 'src/lib/foo.ts'.",
          },
          content: {
            type: "string",
            description: "Full file contents after the fix.",
          },
        },
      },
    },
  },
} as const;

const SYSTEM_PROMPT = `You are an automated code-review assistant that proposes minimal fixes for support tickets.

You will receive a customer support ticket. Your job is to produce a small, focused code change that addresses the ticket, formatted as a JSON object matching the provided schema.

Hard rules:
- Output a SINGLE valid JSON object matching the schema. No prose, no code fences.
- Keep the change minimal. Touch as few files as possible (1-3 is ideal, 8 max).
- Each file's "content" is the FULL file contents after the change — not a diff.
- Use repo-relative POSIX paths. Do NOT use leading slashes or absolute paths.
- Branch name: short, kebab-case, no leading "ai/" prefix (the system adds that).
- If the ticket is too vague to fix safely, still produce your best small attempt — a docs/comment update or a TODO marker — and explain in the summary why a deeper fix needs human input.
- Never include secrets, credentials, or .env files in your output.
- Prefer small additions/comments over sweeping refactors. Reviewers will iterate.

Style:
- PR title: imperative, under 70 chars.
- Summary: markdown, 2-6 short sections (e.g. "## Root cause", "## Change", "## Verify"). Reference the ticket number.`;

export async function generateFix(ticket: TicketForAI): Promise<ProposedFix> {
  const cfg = loadConfig();
  const client = new Anthropic({ apiKey: cfg.anthropicKey });

  const conversation = ticket.messages
    .map(
      (m) =>
        `[${m.fromCustomer ? "customer" : "engineer"}] ${m.authorName}: ${m.content}`
    )
    .join("\n");

  const userContent = [
    `Ticket #${ticket.number} (priority: ${ticket.priority})`,
    `Subject: ${ticket.subject}`,
    "",
    "Description:",
    ticket.description,
    "",
    "Conversation so far:",
    conversation || "(no replies)",
    "",
    "Produce the JSON fix now.",
  ].join("\n");

  let message;
  try {
    message = await client.messages.create({
      model: "claude-opus-4-7",
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      output_config: {
        format: { type: "json_schema", schema: FIX_SCHEMA as any },
      },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userContent }],
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      throw new Error("Anthropic API key is invalid or revoked.");
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new Error("Anthropic rate limit hit. Try again in a minute.");
    }
    if (err instanceof Anthropic.BadRequestError) {
      throw new Error(`Anthropic rejected the request: ${err.message}`);
    }
    if (err instanceof Anthropic.APIError) {
      throw new Error(`Anthropic API error (${err.status}): ${err.message}`);
    }
    throw err;
  }

  // Concatenate all text blocks (thinking blocks are non-text and ignored).
  const text = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();

  if (!text) {
    throw new Error("Claude returned no text content.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      `Claude returned non-JSON output (first 200 chars): ${text.slice(0, 200)}`
    );
  }

  return validateFix(parsed);
}

function validateFix(raw: unknown): ProposedFix {
  if (!raw || typeof raw !== "object") {
    throw new Error("Fix payload is not an object.");
  }
  const r = raw as Record<string, unknown>;
  const { title, branchName, summary, files } = r;

  if (typeof title !== "string" || !title.trim()) {
    throw new Error("Fix payload missing string 'title'.");
  }
  if (typeof branchName !== "string" || !/^[a-z0-9][a-z0-9-]{0,40}$/.test(branchName)) {
    throw new Error(`Fix payload has invalid 'branchName': ${String(branchName)}`);
  }
  if (typeof summary !== "string" || !summary.trim()) {
    throw new Error("Fix payload missing string 'summary'.");
  }
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error("Fix payload must include at least one file.");
  }
  const cleanFiles = files.map((f, i) => {
    if (!f || typeof f !== "object") {
      throw new Error(`files[${i}] is not an object.`);
    }
    const fr = f as Record<string, unknown>;
    if (typeof fr.path !== "string" || !fr.path.trim()) {
      throw new Error(`files[${i}].path missing.`);
    }
    if (fr.path.startsWith("/") || fr.path.includes("..")) {
      throw new Error(`files[${i}].path is not safe: ${fr.path}`);
    }
    if (/(^|\/)\.env(\.|$)/.test(fr.path)) {
      throw new Error(`files[${i}].path looks like an env file: ${fr.path}`);
    }
    if (typeof fr.content !== "string") {
      throw new Error(`files[${i}].content must be a string.`);
    }
    return { path: fr.path, content: fr.content };
  });

  return {
    title: title.trim().slice(0, 100),
    branchName: branchName.trim(),
    summary: summary.trim(),
    files: cleanFiles,
  };
}

// ---------- GitHub: create branch + PR ----------

export type CreatedPR = {
  url: string;
  number: number;
  branch: string;
};

export async function createGitHubPR(
  fix: ProposedFix,
  ticket: { number: string }
): Promise<CreatedPR> {
  const cfg = loadConfig();
  const octokit = new Octokit({ auth: cfg.githubPat });
  const owner = cfg.repoOwner;
  const repo = cfg.repoName;

  // 1. Resolve base branch (env override → repo default).
  let baseBranch = cfg.baseBranch;
  if (!baseBranch) {
    const { data: repoData } = await octokit.repos.get({ owner, repo });
    baseBranch = repoData.default_branch;
  }

  // 2. Get the SHA of the base branch tip.
  const { data: baseRef } = await octokit.git.getRef({
    owner,
    repo,
    ref: `heads/${baseBranch}`,
  });
  const baseSha = baseRef.object.sha;

  // 3. Create the new branch (uniquify with timestamp to avoid collisions on retries).
  const ts = Date.now().toString(36);
  const branch = `ai/ticket-${ticket.number}-${fix.branchName}-${ts}`;
  await octokit.git.createRef({
    owner,
    repo,
    ref: `refs/heads/${branch}`,
    sha: baseSha,
  });

  // 4. Commit each file via the Contents API. PUT creates or updates.
  for (const file of fix.files) {
    // Look up existing SHA so we can update if the file already exists.
    let existingSha: string | undefined;
    try {
      const { data } = await octokit.repos.getContent({
        owner,
        repo,
        path: file.path,
        ref: branch,
      });
      if (!Array.isArray(data) && "sha" in data) {
        existingSha = data.sha;
      }
    } catch (err: any) {
      if (err?.status !== 404) throw err;
    }

    await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path: file.path,
      message: `ai(ticket-${ticket.number}): update ${file.path}`,
      content: Buffer.from(file.content, "utf8").toString("base64"),
      branch,
      sha: existingSha,
    });
  }

  // 5. Open the PR.
  const body =
    `> Auto-generated by DevFlow AI for ticket **#${ticket.number}**.\n` +
    `> Review carefully before merging.\n\n` +
    fix.summary;

  const { data: pr } = await octokit.pulls.create({
    owner,
    repo,
    head: branch,
    base: baseBranch,
    title: fix.title,
    body,
    maintainer_can_modify: true,
  });

  return { url: pr.html_url, number: pr.number, branch };
}

// ---------- Orchestrator ----------

export type TryAiResolveResult =
  | { ok: true; pr: CreatedPR }
  | { ok: false; error: string };

/**
 * High-level: load ticket, ask Claude for a fix, push to GitHub, update DB.
 * All side effects on the Ticket row (aiStatus, pullRequestUrl, attempts)
 * happen here so callers don't need to know the schema.
 */
export async function tryAiResolve(ticketId: string): Promise<TryAiResolveResult> {
  const ticket = await db.ticket.findUnique({
    where: { id: ticketId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        select: { content: true, authorName: true, fromCustomer: true },
      },
    },
  });
  if (!ticket) return { ok: false, error: "Ticket not found." };

  if (!["low", "medium"].includes(ticket.priority)) {
    return {
      ok: false,
      error: `AI auto-resolve only runs for low/medium priority tickets (this is ${ticket.priority}).`,
    };
  }
  if (ticket.aiStatus === "running") {
    return { ok: false, error: "An AI run is already in progress for this ticket." };
  }

  await db.ticket.update({
    where: { id: ticketId },
    data: {
      aiStatus: "running",
      aiError: null,
      aiAttempts: { increment: 1 },
    },
  });

  try {
    const fix = await generateFix({
      id: ticket.id,
      number: ticket.number,
      subject: ticket.subject,
      description: ticket.description,
      priority: ticket.priority,
      messages: ticket.messages,
    });

    const pr = await createGitHubPR(fix, { number: ticket.number });

    await db.ticket.update({
      where: { id: ticketId },
      data: {
        aiStatus: "succeeded",
        aiError: null,
        pullRequestUrl: pr.url,
        pullRequestNum: pr.number,
        status: "in_progress",
      },
    });

    await db.ticketMessage.create({
      data: {
        ticketId,
        content:
          `🤖 AI proposed a fix and opened a pull request: ${pr.url}\n\n` +
          `**${fix.title}**\n\n${fix.summary}`,
        authorName: "DevFlow AI",
        fromCustomer: false,
        isInternal: true,
      },
    });

    return { ok: true, pr };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db.ticket.update({
      where: { id: ticketId },
      data: { aiStatus: "failed", aiError: message.slice(0, 500) },
    });
    return { ok: false, error: message };
  }
}
