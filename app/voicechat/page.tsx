'use client';

import { useState, useEffect, useRef } from 'react';

const VoiceChatPage = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [transcript, setTranscript] = useState('');
  const [isGeneratingTTS, setIsGeneratingTTS] = useState(false);
  const [ttsText, setTtsText] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        chunksRef.current = [];

        // Stop all tracks in the stream
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Error accessing microphone. Please make sure you have granted microphone permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSendAudio = async () => {
    if (!audioBlob) return;

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');

      const response = await fetch('/api/whisper', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.transcription?.text) {
        setTranscript(data.transcription.text);
        console.log('Transcript:', data.transcription.text);
      } else {
        console.error('Error:', data.error);
      }
      console.log(data);
    } catch (error) {
      console.error('Error sending audio:', error);
      alert('Error sending audio for transcription');
    }
  };

  const generateAndPlayTTS = async (text: string) => {
    if (!text.trim()) {
      alert('Please enter some text to convert to speech');
      return;
    }

    setIsGeneratingTTS(true);
    try {
      const response = await fetch('/api/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text,
          voice: 'alloy',
          model: 'tts-1',
          response_format: 'mp3',
        }),
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audio.play();
      } else {
        const errorData = await response.json();
        console.error('TTS Error:', errorData);
        alert('Error generating speech');
      }
    } catch (error) {
      console.error('Error generating TTS:', error);
      alert('Error generating speech');
    } finally {
      setIsGeneratingTTS(false);
    }
  };

  const playAudio = () => {
    if (audioBlob) {
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.play();
    }
  };

  // Cleanup function to stop recording when component unmounts
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }
    };
  }, [isRecording]);

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Voice Chat</h1>

      <div className="space-y-4">
        {/* Recording Controls */}
        <div className="flex gap-4">
          <button onClick={isRecording ? stopRecording : startRecording} className={`px-4 py-2 rounded ${isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-500 hover:bg-blue-600'} text-white`}>
            {isRecording ? 'Stop Recording' : 'Start Recording'}
          </button>

          {audioBlob && (
            <>
              <button onClick={playAudio} className="px-4 py-2 rounded bg-green-500 hover:bg-green-600 text-white">
                Play Recording
              </button>

              <button onClick={handleSendAudio} className="px-4 py-2 rounded bg-purple-500 hover:bg-purple-600 text-white">
                Send Recording
              </button>
            </>
          )}
        </div>

        {/* Recording Status */}
        <div className="mt-4">
          {isRecording && (
            <div className="flex items-center text-red-500">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse mr-2"></div>
              Recording...
            </div>
          )}
        </div>

        {/* Transcript Display */}
        {transcript && (
          <div className="border p-4 rounded-lg bg-gray-50">
            <h3 className="font-semibold mb-2">Transcript:</h3>
            <p className="text-gray-800">{transcript}</p>
            <button onClick={() => generateAndPlayTTS(transcript)} disabled={isGeneratingTTS} className="mt-2 px-3 py-1 text-sm rounded bg-blue-500 hover:bg-blue-600 text-white disabled:bg-gray-400">
              {isGeneratingTTS ? 'Generating...' : 'Play as Speech'}
            </button>
          </div>
        )}

        {/* Text-to-Speech Section */}
        <div className="border p-4 rounded-lg bg-blue-50">
          <h3 className="font-semibold mb-2">Text-to-Speech</h3>
          <textarea value={ttsText} onChange={(e) => setTtsText(e.target.value)} placeholder="Enter text to convert to speech..." className="w-full p-2 border rounded-md mb-2" rows={3} />
          <div className="flex gap-2">
            <button onClick={() => generateAndPlayTTS(ttsText)} disabled={isGeneratingTTS || !ttsText.trim()} className="px-4 py-2 rounded bg-green-500 hover:bg-green-600 text-white disabled:bg-gray-400">
              {isGeneratingTTS ? 'Generating...' : 'Generate Speech'}
            </button>
            <button onClick={() => setTtsText('')} className="px-4 py-2 rounded bg-gray-500 hover:bg-gray-600 text-white">
              Clear
            </button>
          </div>
        </div>

        {/* Quick TTS Examples */}
        <div className="border p-4 rounded-lg bg-yellow-50">
          <h3 className="font-semibold mb-2">Quick Examples:</h3>
          <div className="flex flex-wrap gap-2">
            {['Hello, how are you today?', 'Thank you for using our voice chat application.', 'The weather is beautiful today.', 'Have a wonderful day!'].map((exampleText, index) => (
              <button key={index} onClick={() => generateAndPlayTTS(exampleText)} disabled={isGeneratingTTS} className="px-3 py-1 text-sm rounded bg-yellow-500 hover:bg-yellow-600 text-white disabled:bg-gray-400">
                {exampleText}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceChatPage;
