export type AiProviderName = "anthropic" | "openai" | "gemini";

export interface AiConfigStatus {
  configured: boolean;
  provider: AiProviderName;
  model: string;
  message: string;
}

export function getAiConfigStatus(): AiConfigStatus {
  const rawProvider = (process.env.AI_PROVIDER || "anthropic").trim().toLowerCase();
  const provider: AiProviderName =
    rawProvider === "openai" || rawProvider === "gemini" ? rawProvider : "anthropic";

  if (provider === "anthropic") {
    const key = process.env.ANTHROPIC_API_KEY?.trim();
    const model = process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-sonnet-latest";
    return {
      configured: Boolean(key),
      provider,
      model,
      message: key
        ? `Connected to Anthropic (${model})`
        : "ANTHROPIC_API_KEY is not configured. Add it to .env.local to enable live AI analysis.",
    };
  }

  if (provider === "openai") {
    const key = process.env.OPENAI_API_KEY?.trim();
    const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    return {
      configured: Boolean(key),
      provider,
      model,
      message: key
        ? `Connected to OpenAI (${model})`
        : "OPENAI_API_KEY is not configured. Add it to .env.local to enable live AI analysis.",
    };
  }

  const key = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
  return {
    configured: Boolean(key),
    provider,
    model,
    message: key
      ? `Connected to Gemini (${model})`
      : "GEMINI_API_KEY is not configured. Add it to .env.local to enable live AI analysis.",
  };
}

export type LlmCallResult =
  | { ok: true; text: string; provider: AiProviderName; model: string }
  | { ok: false; unconfigured?: boolean; error: string; provider: AiProviderName; model: string };

export async function callConfiguredLlm(params: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}): Promise<LlmCallResult> {
  const status = getAiConfigStatus();
  if (!status.configured) {
    return {
      ok: false,
      unconfigured: true,
      error: status.message,
      provider: status.provider,
      model: status.model,
    };
  }

  const maxTokens = params.maxTokens ?? 1200;

  try {
    if (status.provider === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": process.env.ANTHROPIC_API_KEY!.trim(),
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: status.model,
          max_tokens: maxTokens,
          system: params.systemPrompt,
          messages: [{ role: "user", content: params.userPrompt }],
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        return {
          ok: false,
          error: `Anthropic API error (${res.status}): ${errText.slice(0, 240)}`,
          provider: status.provider,
          model: status.model,
        };
      }

      const data = (await res.json()) as {
        content?: Array<{ type: string; text?: string }>;
      };
      const text = data.content?.find((b) => b.type === "text")?.text || "";
      return { ok: true, text, provider: status.provider, model: status.model };
    }

    if (status.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY!.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: status.model,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: params.systemPrompt },
            { role: "user", content: params.userPrompt },
          ],
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        return {
          ok: false,
          error: `OpenAI API error (${res.status}): ${errText.slice(0, 240)}`,
          provider: status.provider,
          model: status.model,
        };
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content || "";
      return { ok: true, text, provider: status.provider, model: status.model };
    }

    const apiKey = process.env.GEMINI_API_KEY!.trim();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      status.model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
        generationConfig: {
          maxOutputTokens: maxTokens,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        error: `Gemini API error (${res.status}): ${errText.slice(0, 240)}`,
        provider: status.provider,
        model: status.model,
      };
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return { ok: true, text, provider: status.provider, model: status.model };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "AI provider request failed",
      provider: status.provider,
      model: status.model,
    };
  }
}

export function extractJsonObject<T>(rawText: string): T | null {
  try {
    return JSON.parse(rawText) as T;
  } catch {
    const start = rawText.indexOf("{");
    const end = rawText.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(rawText.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}
