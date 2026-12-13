'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { audioSources, sampleGroups } from './audio-samples';
import { numberText } from './questions';
import { getLocalMandarinVoice, subscribeToVoices } from './voice';
import styles from './audio-comparison.module.css';

type Source = keyof typeof audioSources | 'device';
const formatNumber = new Intl.NumberFormat('en');

export default function AudioComparison() {
  const hasDeviceVoice = useSyncExternalStore(subscribeToVoices, () => Boolean(getLocalMandarinVoice()), () => false);
  const player = useRef<HTMLAudioElement>(null);
  const speaking = useRef<SpeechSynthesisUtterance | null>(null);
  const attempt = useRef(0);
  const [active, setActive] = useState('');
  const [error, setError] = useState('');

  useEffect(() => () => {
    if (speaking.current) {
      speaking.current = null;
      window.speechSynthesis.cancel();
    }
  }, []);

  async function play(number: number, source: Source) {
    const id = ++attempt.current;
    const audio = player.current;
    audio?.pause();
    if (speaking.current) {
      speaking.current = null;
      window.speechSynthesis.cancel();
    }
    setError('');
    const key = `${source}-${number}`;
    if (key === active) {
      setActive('');
      return;
    }

    setActive(key);
    function finish(failed = false) {
      if (attempt.current !== id) return;
      setActive('');
      if (failed) setError('Audio couldn’t play. Try again.');
    }

    try {
      if (source === 'device') {
        const voice = getLocalMandarinVoice();
        if (!voice) {
          finish(true);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(numberText(number).chinese);
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = 0.9;
        utterance.onend = () => {
          if (speaking.current === utterance) speaking.current = null;
          finish();
        };
        utterance.onerror = () => {
          if (speaking.current === utterance) speaking.current = null;
          finish(true);
        };
        speaking.current = utterance;
        window.speechSynthesis.speak(utterance);
      } else if (audio) {
        audio.onended = () => finish();
        audio.onerror = () => finish(true);
        audio.src = `/games-audio/v1/${key}.mp3`;
        await audio.play();
      }
    } catch {
      finish(true);
    }
  }

  return <>
    <p className={styles.intro}>Play the same number from different sources and compare the pacing and clarity.</p>
    <audio ref={player} preload="none"/>
    {!hasDeviceVoice && <p className={styles.note}>Device voice needs an installed Mandarin voice.</p>}
    {error && <p role="status" className={styles.error}>{error}</p>}
    {sampleGroups.map(group => <section className={styles.group} key={group.label}>
      <h2>{group.label}</h2>
      {group.samples.map(({ number, clips }) => {
        const formatted = formatNumber.format(number);
        return <div key={number} className={styles.row}>
          <div className={styles.number}><span>{formatted}</span><span lang="zh-Hant-TW" translate="no">{numberText(number).chinese}</span></div>
          <div className={styles.buttons}>
            {([...clips, 'device'] as const).map(source => {
              const label = source === 'device' ? 'Device voice' : audioSources[source];
              const playing = active === `${source}-${number}`;
              return <button type="button" className="button secondary small" key={source}
                aria-label={`${playing ? 'Stop' : label} for ${formatted}`}
                disabled={source === 'device' && !hasDeviceVoice}
                onClick={() => void play(number, source)}>
                {playing ? <Square size={14} aria-hidden="true"/> : <Volume2 size={14} aria-hidden="true"/>}{label}
              </button>;
            })}
          </div>
        </div>;
      })}
    </section>)}
    <details className={styles.credits}>
      <summary>Audio sources</summary>
      <ul>
        <li>Taiwan recordings from the Ministry of Digital Affairs CNS11643 character library, female voice, under the Taiwan Open Government Data License v1.0. <a href="https://data.gov.tw/dataset/5961">CNS11643 dataset</a></li>
        <li>Archive recordings from the U.S. Foreign Service Institute’s public-domain <cite>Standard Chinese</cite> Numbers module. Selected utterances cut from tapes 3, 5, and 6 and converted to mono MP3. <a href="https://fsi-languages.yojik.eu/languages/oldfsi/languages/chinese.html">FSI Numbers tapes</a></li>
        <li>Pre-generated voice is Serena from SpokeN-100 by René Groh, Nina Goes and Andreas M. Kist, converted to mono MP3. <a href="https://zenodo.org/records/10810044">SpokeN-100 dataset</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></li>
      </ul>
    </details>
  </>;
}
