import OpenAIClient from '@/app/config/openai';
import { NextResponse } from 'next/server';
import z from 'zod';

const criteria = {
  q1_part1: ['Reading Aloud', 'Pauses during reading are within 3 seconds.', 'The title is also read without fail.', 'Reading clearly, in a loud voice, and slowly.', 'Pausing at commas `,`.', 'Pronunciation and intonation are correct.'],
  q1_part2: [
    ' Answering in a full sentence. ("Who (subject)" "did what (verb)")',
    'Pauses are within 5 seconds.',
    'The correct points are identified. (2 points allocated)',
    'The beginning of the answer, such as "Because" or "By...ing," is correct.',
  ],
  q2: [
    'Answering in a full sentence. ("Who (subject)" "did what (verb)")',
    'Using appropriate expressions (e.g., be...ing).',
    'Appropriate subjects and verbs are chosen.',
    'Answering in the past tense (-ed) or past progressive tense (was/were...ing).',
    'Starting with the presented sentence.',
    'Pauses in the middle of speaking are within 5 seconds.',
    'All the sentences in the illustration are used.',
    'One sentence is created for the first illustration.',
    'Two sentences are created for the second illustration.',
    'Two sentences are created for the third illustration.',
  ],
  q3: [
    'Answering in a full sentence. ("Who (subject)" "did what (verb)")',
    'Answering with 2 or more sentences.',
    'Answering logically to questions and assertions, using reasons and specific examples.',
    'Using appropriate tenses and sentence structures.',
    'Appropriate subjects and verbs are chosen.',
  ],
  q4: [
    'Answering in a full sentence. ("Who (subject)" "did what (verb)")',
    'Answering with 2 or more sentences.',
    'Answering logically to questions and assertions, using reasons and specific examples.',
    'Using appropriate tenses and sentence structures.',
    'Appropriate subjects and verbs are chosen.',
  ],
};

const evaluationSchema = z.object({
  evaluation_message: z.string(),
  score: z.number(),
  feedback: z.array(z.string()),
  improvement: z.array(z.string()),
  sample_answer: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    const question = 'Do you think drinks in plastic bottles will be more popular in the future? Why or why not?';
    const answer = 'yes,Its convenient for people to carry drinks in plastic bottles. Plastic bottles dont break as easily as glass bottles.';
    const question_type = 'q3';

    // if (!question_type || !answer || !question) {
    //   return NextResponse.json({ error: 'Missing required fields: input, question_type, transcript' }, { status: 400 });
    // }

    // Get the appropriate criteria for the question type
    const questionCriteria = criteria[question_type as keyof typeof criteria];

    if (!questionCriteria) {
      return NextResponse.json({ error: 'Invalid question type' }, { status: 400 });
    }

    // Create evaluation prompt
    const evaluationPrompt = `
You are an expert English language evaluator. Please evaluate the following spoken response based on these specific criteria:

Criteria to evaluate:
${questionCriteria.map((criterion, index) => `${index + 1}. ${criterion}`).join('\n')}

Original question/prompt: ${question}
Student's spoken response (transcribed): ${answer}

Please provide an evaluation in the following JSON format:
{
  "evaluation_message": "Overall evaluation summary",
  "score": number (0-5) can be decimal,
  "feedback": ["positive feedback point 1", "positive feedback point 2"],
  "improvement": ["improvement suggestion 1", "improvement suggestion 2"],
  "sample_answer": "An example of a good response (optional)"
}

Focus on:
- Grammar and sentence structure
- Completeness of the response
- Pronunciation clarity (based on transcription accuracy)
- Whether the response follows the required format
- Logical flow and coherence
`;

    const response = await OpenAIClient.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'You are an expert English language evaluator specializing in spoken English assessment.',
        },
        {
          role: 'user',
          content: evaluationPrompt,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const evaluationResult = JSON.parse(response.choices[0].message.content || '{}');

    // Validate the response against our schema
    const validatedResult = evaluationSchema.parse(evaluationResult);

    return NextResponse.json(
      {
        message: 'Evaluation successful',
        evaluation: validatedResult,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Evaluation error:', error);
    return NextResponse.json(
      {
        message: 'Server Error',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
