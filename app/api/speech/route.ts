import { NextResponse } from 'next/server';
import OpenAIClient from '@/app/config/openai';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { text } = body;

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    // Validate text length (OpenAI has a 4096 character limit)
    if (text.length > 4096) {
      return NextResponse.json({ error: 'Text must be 4096 characters or less' }, { status: 400 });
    }

    // Generate speech using OpenAI TTS
    const mp3 = await OpenAIClient.audio.speech.create({
      model: 'gpt-4o-mini-tts',
      voice: 'echo',
      input: text,
      response_format: 'mp3',
      speed: 1.0,
    });

    // Convert the response to a buffer
    const buffer = Buffer.from(await mp3.arrayBuffer());

    // Set appropriate headers for audio response
    const headers = new Headers();
    headers.set('Content-Type', `audio/mp3`);
    headers.set('Content-Length', buffer.length.toString());
    headers.set('Content-Disposition', `attachment; filename="speech.mp3"`);

    return new NextResponse(buffer, {
      status: 200,
      headers: headers,
    });
  } catch (error) {
    console.error('TTS Error:', error);
    return NextResponse.json(
      {
        message: 'Text-to-Speech Error',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
