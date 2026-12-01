import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const subtasksSchema = z.object({
  subtasks: z
    .array(z.object({ name: z.string().trim().min(1) }))
    .min(1)
    .max(8),
});

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const breakIntoSubtasks = async (taskName: string) => {
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: `Break this task into a short checklist. Reply with JSON only: {"subtasks":[{"name":"..."}]}. Task: ${taskName}`,
    config: {
      responseMimeType: 'application/json',
      abortSignal: AbortSignal.timeout(20_000),
      responseJsonSchema: {
        type: 'object',
        properties: {
          subtasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: { name: { type: 'string' } },
              required: ['name'],
            },
          },
        },
        required: ['subtasks'],
      },
    },
  });
  let body: unknown;
  try {
    body = JSON.parse(response.text ?? '');
  } catch {
    return null;
  }
  const parsed = subtasksSchema.safeParse(body);
  if (!parsed.success) {
    return null;
  }
  return parsed.data.subtasks;
};

export { breakIntoSubtasks };
