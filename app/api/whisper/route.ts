import { NextResponse } from 'next/server';
import OpenAIClient from '@/app/config/openai';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audio') as File;

    if (!audioFile) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const transcription = await OpenAIClient.audio.transcriptions.create({
      file: new File([buffer], audioFile.name, { type: audioFile.type }),
      model: 'whisper-1',
      language: 'en',
      response_format: 'verbose_json',
    });

    // Process the segments to find both pauses and silence

    return NextResponse.json(
      {
        message: 'Transcription successful',
        transcription,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        message: 'Server Error',
        error,
      },
      { status: 500 }
    );
  }
}
