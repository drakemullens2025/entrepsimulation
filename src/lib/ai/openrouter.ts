// OpenRouter API client for LLM calls

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMResponse {
  content: string;
  model: string;
  usage: { prompt_tokens: number; completion_tokens: number };
}

export async function callLLM(
  messages: LLMMessage[],
  options: {
    model?: string;
    temperature?: number;
    max_tokens?: number;
    response_format?: { type: 'json_object' };
  } = {}
): Promise<LLMResponse> {
  const {
    model = process.env.LLM_MODEL || 'anthropic/claude-3.5-haiku',
    temperature = 0.8,
    max_tokens = 2000,
    response_format,
  } = options;

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      'X-Title': 'Entrepreneurship Simulation',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens,
      ...(response_format && { response_format }),
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenRouter API error (${response.status}): ${error}`);
  }

  const data = await response.json();
  const choice = data.choices?.[0];

  return {
    content: choice?.message?.content || '',
    model: data.model || model,
    usage: data.usage || { prompt_tokens: 0, completion_tokens: 0 },
  };
}

/** Call LLM and parse JSON response */
export async function callLLMJson<T>(
  messages: LLMMessage[],
  options: Omit<Parameters<typeof callLLM>[1], 'response_format'> = {}
): Promise<T> {
  const response = await callLLM(messages, {
    ...options,
    response_format: { type: 'json_object' },
  });

  try {
    return JSON.parse(response.content) as T;
  } catch {
    throw new Error(`Failed to parse LLM JSON response: ${response.content.slice(0, 200)}`);
  }
}
