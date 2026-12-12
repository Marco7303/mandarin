'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Square, Volume2 } from 'lucide-react';
import { charactersIn } from '@/lib/characters';
import { matchRecording, pronunciationCredits, readingsFor, selectMandarinVoice, wordPronunciation, type PronunciationSource } from '@/lib/pronunciation';

// A single active playback across cards, dictionary readings and dialogs.
let activePlayback: (() => void) | undefined;

function ListenButton({ source, subject, label }: {
    source: PronunciationSource;
    subject: string;
    label: string;
}) {
    const [playing, setPlaying] = useState(false);
    const [message, setMessage] = useState('');
    const stop = useRef<(() => void) | null>(null);
    const messageId = useId();
    const sourceKey = source.kind === 'device' ? source.text : source.file;

    useEffect(() => () => stop.current?.(), [sourceKey]);
    useEffect(() => {
        // Some browsers discover installed voices asynchronously after the first call.
        if (source.kind === 'device') window.speechSynthesis?.getVoices();
    }, [source.kind]);

    function play() {
        if (stop.current) {
            stop.current();
            return;
        }
        activePlayback?.();
        setMessage('');

        let release: () => void;
        function end(error?: string) {
            if (activePlayback !== cancel) return;
            activePlayback = undefined;
            stop.current = null;
            release();
            setPlaying(false);
            if (error) setMessage(error);
        }
        const cancel = () => end();
        const failed = () => end('Audio couldn’t play. Tap to retry.');
        const finished = () => end();

        if (source.kind === 'recording') {
            const audio = new Audio(source.file);
            const timeout = window.setTimeout(failed, 20_000);
            release = () => {
                window.clearTimeout(timeout);
                audio.onended = null;
                audio.onerror = null;
                audio.pause();
                audio.removeAttribute('src');
                audio.load();
            };
            audio.onended = finished;
            audio.onerror = failed;
            activePlayback = stop.current = cancel;
            setPlaying(true);
            void audio.play().catch(failed);
            return;
        }

        const speech = window.speechSynthesis;
        const voice = typeof SpeechSynthesisUtterance === 'function' && selectMandarinVoice(speech?.getVoices() ?? []);
        if (!speech || !voice) {
            setMessage('Install a Mandarin voice on this device to use playback.');
            return;
        }
        const utterance = new SpeechSynthesisUtterance(source.text);
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = 0.85;
        const timeout = window.setTimeout(failed, 20_000);
        release = () => {
            window.clearTimeout(timeout);
            utterance.onend = null;
            utterance.onerror = null;
            speech.cancel();
        };
        utterance.onend = finished;
        utterance.onerror = failed;
        activePlayback = stop.current = cancel;
        setPlaying(true);
        try { speech.speak(utterance); } catch { failed(); }
    }

    return <div className="listen-control" onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.stopPropagation();
    }} onTouchStart={event => event.stopPropagation()} onTouchEnd={event => event.stopPropagation()}>
        <button type="button" className="listen-button" onClick={play} aria-pressed={playing}
            aria-label={`Listen to ${subject}`} aria-describedby={message ? messageId : undefined}>
            {playing ? <Square size={15} aria-hidden="true"/> : <Volume2 size={17} aria-hidden="true"/>}
            {label}
        </button>
        <span id={messageId} className="listen-message" role="status">{message}</span>
    </div>;
}

export function WordPronunciation({ traditional, pinyin, flashcard = false }: {
    traditional: string;
    pinyin: string;
    flashcard?: boolean;
}) {
    const source = wordPronunciation(traditional, pinyin);
    if (!source) return flashcard && charactersIn(traditional).length
        ? <p className="word-pronunciation pronunciation-caption">No audio for this card</p>
        : null;
    return <div className="word-pronunciation">
        <ListenButton key={`${traditional}\0${pinyin}`} source={source} subject={traditional}
            label={source.kind === 'device' ? 'Listen · device voice' : 'Listen'}/>
        {source.kind === 'device'
            ? <span className="pronunciation-caption">Reads the Chinese text. Tones may differ from the card.</span>
            : <a className="pronunciation-caption" href={pronunciationCredits} target="_blank" rel="noreferrer">
                {source.region === 'Taiwan' ? 'Taiwan Mandarin recording' : 'Mandarin recording'}</a>}
    </div>;
}

export function CharacterPronunciation({ character, readings }: { character: string; readings: string[] }) {
    const [open, setOpen] = useState(false);
    const clips = readingsFor(character);
    const current = readings.map(pinyin => ({ pinyin, clip: matchRecording(character, pinyin) }));
    const others = clips.filter(clip => !current.some(reading => reading.clip?.file === clip.file));
    if (!current.length && !others.length) return null;

    return <div className="character-pronunciation" role="group" aria-label="Character pronunciation">
        {current.length > 0 && <div className="character-readings">
            {current.map(({ pinyin, clip }) => clip
                ? <ListenButton key={pinyin} source={{ kind: 'recording', file: clip.file, region: clip.region }}
                    subject={`${character}, ${pinyin}`} label={pinyin}/>
                : <span key={pinyin} className="pronunciation-caption">No recording for {pinyin}</span>)}
        </div>}
        {others.length > 0 && <details className="character-reading-options" onToggle={event => {
            event.stopPropagation();
            setOpen(event.currentTarget.open);
        }}>
            <summary>{current.length ? 'Other readings' : 'Dictionary readings'} <ChevronDown size={14}/></summary>
            {open && <div className="character-readings">
                {others.map(clip => <ListenButton key={clip.file} source={{ kind: 'recording', file: clip.file, region: clip.region }}
                    subject={`${character}, ${clip.pinyin}`} label={clip.pinyin}/>)}
            </div>}
        </details>}
        {(current.some(reading => reading.clip) || open) && <a className="pronunciation-caption" href={pronunciationCredits} target="_blank" rel="noreferrer">Taiwan Mandarin recordings</a>}
    </div>;
}
