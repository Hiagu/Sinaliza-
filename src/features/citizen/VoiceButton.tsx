import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/m3/Button';

function getRecognition(): (new () => SpeechRecognitionLike) | undefined {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

/** Ditado por voz opcional (RF05). Some quando o navegador nao suporta. */
export function VoiceButton({ onText }: { onText: (text: string) => void }) {
  const Recognition = getRecognition();
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => recRef.current?.stop(), []);

  if (!Recognition) return null;

  function toggle() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new Recognition!();
    rec.lang = 'pt-BR';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      let text = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) text += e.results[i][0].transcript;
      }
      if (text) onText(text.trim());
    };
    rec.onerror = () => setError('Não entendemos o áudio. Tente de novo ou digite.');
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setError(null);
    setListening(true);
    rec.start();
  }

  return (
    <div>
      <Button variant={listening ? 'filled' : 'outlined'} size="m" fullWidth icon={listening ? 'stop' : 'mic'} onClick={toggle} aria-pressed={listening}>
        {listening ? 'Parar de ouvir' : 'Falar em vez de digitar'}
      </Button>
      {error && (
        <p role="alert" className="mt-2 type-body-large text-error">
          {error}
        </p>
      )}
    </div>
  );
}
