/**
 * The one request the sims make of the Claude API, with `fetch` and nothing
 * else. `npc-eternal-days.ts` asks it for a day's talk and `year-away-sim.ts`
 * for a day's scene; both set `claude.model` and `claude.effort` from their
 * flags before the first call.
 */

/**
 * What the next call asks for. The model defaults to `CLAUDE_MODEL` or Claude
 * Haiku 4.5 (claude-3-5-haiku was retired 2026-02); the canon scripts in
 * package.json name their own through `CANON_MODEL`.
 *
 * Effort is how hard a thinking model thinks before it speaks (`--effort`,
 * `CANON_EFFORT`). A line here is a sentence or two of talk, so low is where
 * to start; raise it only if the lines read thin. Not `CLAUDE_EFFORT`: Claude
 * Code sets that name in its own shells, and a sim would quietly inherit it.
 */
export const claude = {
  model: process.env.CLAUDE_MODEL || 'claude-haiku-4-5',
  effort: process.env.CANON_EFFORT || 'low',
};

/**
 * Claude Haiku 4.5 and Sonnet 4.5 reject `output_config.effort` and only
 * think when asked. Every later model takes it and thinks by default.
 */
export const thinksByDefault = (model: string) => !/haiku-4-5|sonnet-4-5/.test(model);

/**
 * The models whose safety classifiers can decline a request with
 * `stop_reason: "refusal"`, and that take a server-side fallback for it.
 */
const takesFallbacks = (model: string) => /^claude-(opus-5|sonnet-5-5|fable-5-[12])/.test(model);

/**
 * On a model that thinks, `max_tokens` caps thinking and reply together, so a
 * cap sized for the line alone can be spent before a word is written, and the
 * call comes back with no text. A caller's budget stays the size of the reply;
 * this is the room the thinking gets on top of it.
 */
const THINKING_ROOM = 4000;

/**
 * What the run asked for and what it cost. A sim prints it at the end and
 * saves it beside its lines, so a line can be traced to the model behind it.
 */
export const apiUsage = { calls: 0, inputTokens: 0, outputTokens: 0, refused: 0, fellBack: 0, noText: 0, failed: 0 };

/** The run's last lines: what was asked of which model, and what was lost on the way. */
export function usageLines(): string[] {
  const lines = [
    `Model: ${claude.model}${thinksByDefault(claude.model) ? ` (effort ${claude.effort})` : ''}`,
    `Calls: ${apiUsage.calls} answered, ${apiUsage.failed} failed after retries`,
    `Tokens: ${apiUsage.inputTokens} in, ${apiUsage.outputTokens} out (thinking is counted in the out)`,
    `Lines lost: ${apiUsage.refused} declined, ${apiUsage.noText} empty or clipped past use`,
  ];
  if (apiUsage.fellBack > 0) lines.push(`Fallbacks: ${apiUsage.fellBack} replies were written by the fallback model after a decline`);
  return lines;
}

// Log each distinct API failure once - a silent null across a whole run looks
// identical to "no dialogue happened" and cost us two runs.
const loggedApiErrors = new Set<string>();
function logOnce(key: string, message: string): void {
  if (loggedApiErrors.has(key)) return;
  loggedApiErrors.add(key);
  console.error(`\n${message}`);
}

/** 1s, 2s, 4s, 8s, 16s, or what the API asks for in `retry-after`, up to two minutes. */
function backoff(attempt: number, response?: Response): Promise<void> {
  const asked = Number(response?.headers.get('retry-after'));
  const ms = Number.isFinite(asked) && asked > 0 ? Math.min(asked, 120) * 1000 : 1000 * 2 ** attempt;
  return new Promise(r => setTimeout(r, ms));
}

/**
 * The reply cut back to its budget at a sentence end. `max_tokens` used to do
 * this by itself; with room for thinking on top it no longer bounds the reply.
 * About four characters a token. No sentence end inside the budget = discard.
 */
function fitToBudget(text: string, tokens: number, clipped: boolean): string | null {
  const limit = tokens * 4;
  if (!clipped && text.length <= limit) return text;
  const head = text.slice(0, limit);
  const lastStop = Math.max(head.lastIndexOf('.'), head.lastIndexOf('!'), head.lastIndexOf('?'));
  return lastStop > 0 ? head.slice(0, lastStop + 1) : null;
}

export interface Reply {
  /** The text block, fitted to the budget and otherwise as the model wrote it. */
  text: string;
  /** The model that wrote it: the one asked for, or the fallback after a decline. */
  model: string;
}

/**
 * One prompt, one reply. Null when there is nothing to use: the request was
 * wrong, the retries ran out, the model declined, or it wrote no text. Each
 * of those is counted in `apiUsage` and logged once.
 */
export async function askClaude(
  prompt: string,
  tokens: number,
  apiKey: string,
  retries = 5
): Promise<Reply | null> {
  const thinks = thinksByDefault(claude.model);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
  };
  // NOTE: no `temperature` - the Claude 5 family rejects sampling params with
  // a 400. Variety comes from the prompts. No `thinking` either: omitting it
  // is the one setting every model accepts.
  const body: Record<string, unknown> = {
    model: claude.model,
    max_tokens: thinks ? tokens + THINKING_ROOM : tokens,
    messages: [{ role: 'user', content: prompt }],
  };
  if (thinks) body.output_config = { effort: claude.effort };
  if (takesFallbacks(claude.model)) {
    // A declined request is run again on the model Anthropic recommends for
    // that kind of refusal, inside the same call.
    headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
    body.fallbacks = 'default';
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        logOnce(`${response.status}:${errBody.slice(0, 120)}`,
          `Claude API error ${response.status} (model=${claude.model}): ${errBody.slice(0, 300)}`);
        // 4xx = our request is wrong; retrying the same body cannot succeed.
        // 429 is the rate limit and 5xx (529 is "overloaded") the server's: wait and go again.
        if (response.status >= 400 && response.status < 500 && response.status !== 429) {
          apiUsage.failed++;
          return null;
        }
        if (attempt < retries) {
          await backoff(attempt, response);
          continue;
        }
        apiUsage.failed++;
        return null;
      }

      const data = await response.json();
      apiUsage.calls++;
      apiUsage.inputTokens += data.usage?.input_tokens ?? 0;
      apiUsage.outputTokens += data.usage?.output_tokens ?? 0;
      if (data.content?.some((b: { type: string }) => b.type === 'fallback')) apiUsage.fellBack++;

      // A classifier declined, and so did the fallback if there was one: an
      // ordinary 200 with nothing to read. The moment goes without a line.
      if (data.stop_reason === 'refusal') {
        apiUsage.refused++;
        logOnce(`refusal:${data.stop_details?.category ?? 'unknown'}`,
          `Claude declined a prompt (model=${claude.model}, category=${data.stop_details?.category ?? 'not given'}). The line is skipped; the count is in the summary.`);
        return null;
      }

      // A model that thinks returns a thinking block FIRST, so content[0].text
      // is undefined. Find the text block instead of assuming position 0.
      const raw: string | null =
        data.content?.find((b: { type: string }) => b.type === 'text')?.text || null;
      if (!raw) {
        apiUsage.noText++;
        if (data.stop_reason === 'max_tokens') {
          logOnce('no-text:max_tokens',
            `Claude spent its whole budget thinking and wrote nothing (model=${claude.model}, effort=${claude.effort}). Lower --effort, or raise THINKING_ROOM.`);
        }
        return null;
      }

      // Clipped mid-sentence or over the budget: trim back to the last complete
      // sentence so fragments never reach a diary or the chatbase.
      const text = fitToBudget(raw, tokens, data.stop_reason === 'max_tokens');
      if (!text) {
        apiUsage.noText++;
        return null;
      }
      return { text, model: typeof data.model === 'string' ? data.model : claude.model };
    } catch {
      if (attempt < retries) {
        await backoff(attempt);
        continue;
      }
      apiUsage.failed++;
      return null;
    }
  }
  return null;
}
