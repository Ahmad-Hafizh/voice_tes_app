import { NextResponse } from 'next/server';
import OpenAIClient from '@/app/config/openai';

interface Segment {
  id: number;
  seek: number;
  start: number;
  end: number;
  text: string;
  tokens: number[];
  temperature: number;
  avg_logprob: number;
  compression_ratio: number;
  no_speech_prob: number;
}

interface WhisperResponse {
  text: string;
  segments: Segment[];
  language: string;
}

const SILENCE_THRESHOLD = 0.8; // Threshold for no_speech_prob to consider as silence
const MIN_PAUSE_DURATION = 0.3; // Minimum duration in seconds to consider as a pause

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audio') as File;

    if (!audioFile) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Get detailed transcription with speech probability
    const transcription = await OpenAIClient.audio.transcriptions.create({
      file: new File([buffer], audioFile.name, { type: audioFile.type }),
      model: 'whisper-1',
      language: 'en',
      response_format: 'verbose_json',
      temperature: 0 // More deterministic output
    }) as WhisperResponse;

    // Process the segments to find both pauses and silence
    const segments = transcription.segments || [];
    let processedTranscript = '';
    
    if (segments.length > 0) {
      for (let i = 0; i < segments.length; i++) {
        const currentSegment = segments[i];
        const segmentDuration = currentSegment.end - currentSegment.start;
        
        // Check for silence within the segment
        if (currentSegment.no_speech_prob > SILENCE_THRESHOLD && segmentDuration >= MIN_PAUSE_DURATION) {
          processedTranscript += ` [silence: ${segmentDuration.toFixed(1)} seconds] `;
        }
        
        // Add the segment's text
        processedTranscript += currentSegment.text.trim();
        
        // Check for pause between segments
        if (i < segments.length - 1) {
          const nextSegment = segments[i + 1];
          const pauseDuration = nextSegment.start - currentSegment.end;
          
          if (pauseDuration >= MIN_PAUSE_DURATION) {
            processedTranscript += ` [pause: ${pauseDuration.toFixed(1)} seconds] `;
          }
        }
      }
    } else {
      processedTranscript = transcription.text;
    }

    return NextResponse.json(
      {
        message: 'Transcription successful',
        transcription: {
          text: processedTranscript,
          raw: transcription
        }
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        message: 'Server Error',
        error
      },
      { status: 500 }
    );
  }
}