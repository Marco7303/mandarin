'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, Headphones, RotateCcw, Volume2, X } from 'lucide-react';
import { levels, makeRound, numberText, roundSize, type Level, type Question } from './questions';
import { mandarinVoice } from './voice';
import styles from './numbers-game.module.css';

const modes = { listen: 'Listen & choose', read: 'Read & choose' } as const;
const answerFormats = { chinese: 'Characters', pinyin: 'Pinyin', digits: 'Digits' } as const;
type Mode = keyof typeof modes;
type AnswerFormat = keyof typeof answerFormats;
type ReadingFormat = Exclude<AnswerFormat, 'digits'> | 'both';
const displayNumber = new Intl.NumberFormat('en');

function getVoice() {
  return typeof SpeechSynthesisUtterance === 'undefined'
    ? undefined
    : mandarinVoice(window.speechSynthesis?.getVoices() ?? []);
}

function subscribeToVoices(onChange: () => void) {
  const speech = window.speechSynthesis;
  speech?.addEventListener('voiceschanged', onChange);
  return () => speech?.removeEventListener('voiceschanged', onChange);
}

function Choices<Key extends string>({ label, value, choices, onChange }: {
  label: string;
  value: Key;
  choices: ReadonlyArray<{ key: Key; label: string; detail?: string; disabled?: boolean }>;
  onChange: (value: Key) => void;
}) {
  return <fieldset className={styles.field}>
    <legend>{label}</legend>
    <div className={styles.choices}>
      {choices.map(choice => <label className={styles.choice} key={choice.key}>
        <input type="radio" name={label} value={choice.key} checked={value === choice.key}
          disabled={choice.disabled} onChange={() => onChange(choice.key)}/>
        <span>{choice.label}{choice.detail && <small>{choice.detail}</small>}</span>
      </label>)}
    </div>
  </fieldset>;
}

function GameView({ onBack, backLabel = 'End round', children }: {
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
}) {
  return <>
    {onBack
      ? <button className="back-link" onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/>{backLabel}</button>
      : <Link href="/games" className="back-link"><ArrowLeft size={16} aria-hidden="true"/>Mini-games</Link>}
    <h1>Numbers</h1>
    {children}
  </>;
}

function MandarinNumber({ value, showChinese = true, showPinyin = true }: {
  value: number;
  showChinese?: boolean;
  showPinyin?: boolean;
}) {
  const { chinese, pinyin } = numberText(value);
  return <>
    {showChinese && <span className={styles.han} lang="zh-Hant-TW" translate="no">{chinese}</span>}
    {showPinyin && <span lang="zh-Latn-pinyin" translate="no">{pinyin}</span>}
  </>;
}

export default function NumbersGame() {
  const canListen = useSyncExternalStore(subscribeToVoices, () => Boolean(getVoice()), () => false);
  const [preferredMode, setMode] = useState<Mode>('listen');
  const [readingFormat, setReadingFormat] = useState<ReadingFormat>('both');
  const [answerSelection, setAnswerSelection] = useState<AnswerFormat[]>(['chinese', 'pinyin']);
  const [level, setLevel] = useState<Level>('easy');
  const [round, setRound] = useState<{ mode: Mode; questions: Question[]; answers: number[] } | null>(null);
  const [audioError, setAudioError] = useState(false);
  const audio = useRef<SpeechSynthesisUtterance | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const mode = canListen ? preferredMode : 'read';
  const index = round?.answers.length ?? 0;
  const [answered, setAnswered] = useState(false);
  const questionIndex = answered ? index - 1 : index;
  const question = round?.questions[questionIndex];
  const selected = round?.answers[questionIndex];
  const inRound = round !== null;

  useEffect(() => () => {
    if (audio.current) {
      audio.current = null;
      window.speechSynthesis.cancel();
    }
  }, []);
  useEffect(() => {
    if (inRound) heading.current?.focus();
  }, [inRound, questionIndex, round?.mode]);

  function stopAudio() {
    if (!audio.current) return;
    audio.current = null;
    window.speechSynthesis.cancel();
  }

  function play(value: number) {
    stopAudio();
    const voice = getVoice();
    if (!voice) {
      setAudioError(true);
      return;
    }
    setAudioError(false);
    const utterance = new SpeechSynthesisUtterance(numberText(value).chinese);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.9;
    audio.current = utterance;
    utterance.onend = () => { if (audio.current === utterance) audio.current = null; };
    utterance.onerror = () => {
      if (audio.current !== utterance) return;
      audio.current = null;
      setAudioError(true);
    };
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      audio.current = null;
      setAudioError(true);
    }
  }

  function startRound(nextMode: Mode) {
    const questions = makeRound(level);
    stopAudio();
    setAnswered(false);
    setAudioError(false);
    setRound({ mode: nextMode, questions, answers: [] });
    if (nextMode === 'listen') play(questions[0].answer);
  }

  function returnToOptions() {
    stopAudio();
    setAnswered(false);
    setRound(null);
    requestAnimationFrame(() => start.current?.focus());
  }

  if (!round) return <GameView><section className={styles.panel} aria-label="Round options">
    <Choices<Mode> label="Mode" value={mode} onChange={setMode} choices={[
      { key: 'listen', label: modes.listen, disabled: !canListen },
      { key: 'read', label: modes.read },
    ]}/>
    {mode === 'read' && !canListen && <p className={styles.note}>Listening needs a local Mandarin voice on this device.</p>}
    {mode === 'listen' ? <fieldset className={styles.field}>
      <legend>Show answers in</legend>
      <div className={styles.choices}>
        {(Object.keys(answerFormats) as AnswerFormat[]).map(key => {
          const checked = answerSelection.includes(key);
          return <label className={styles.choice} key={key}>
            <input type="checkbox" checked={checked} disabled={checked && answerSelection.length === 1}
              onChange={() => setAnswerSelection(selection => checked
                ? selection.filter(format => format !== key)
                : [...selection, key])}/>
            <span><Check size={14} aria-hidden="true"/>{answerFormats[key]}</span>
          </label>;
        })}
      </div>
    </fieldset> : <Choices<ReadingFormat> label="Show prompts in" value={readingFormat}
      onChange={setReadingFormat} choices={[
        { key: 'chinese', label: answerFormats.chinese }, { key: 'pinyin', label: answerFormats.pinyin },
        { key: 'both', label: 'Both' },
      ]}/>}
    <Choices<Level> label="Difficulty" value={level} onChange={setLevel} choices={(Object.keys(levels) as Level[]).map(key => ({
      key, label: levels[key].label,
      detail: `${displayNumber.format(levels[key].min)}–${displayNumber.format(levels[key].max)}`,
    }))}/>
    <div className={styles.footer}>
      <span>{roundSize} questions</span>
      <button className="button primary" ref={start} onClick={() => startRound(mode)}>Start round <ArrowRight size={17} aria-hidden="true"/></button>
    </div>
  </section></GameView>;

  if (!question) {
    const correct = round.answers.filter((answer, position) => answer === round.questions[position].answer).length;
    return <GameView onBack={returnToOptions} backLabel="Round options"><section className={styles.panel}>
      <div className={styles.result}>
        <h2 ref={heading} tabIndex={-1}>Round complete</h2>
        <p><strong>{correct}/{roundSize}</strong> correct</p>
      </div>
      <div className={styles.footer}>
        <button className="button primary" onClick={() => startRound(round.mode)}>Play again <RotateCcw size={17} aria-hidden="true"/></button>
      </div>
    </section></GameView>;
  }

  const listening = round.mode === 'listen';
  const correct = selected === question.answer;
  const nextQuestion = round.questions[index];

  return <GameView onBack={returnToOptions}><section className={styles.panel}>
    <div className={styles.roundHeader}>Question {questionIndex + 1} of {roundSize}</div>
    <progress className={styles.progress} value={index} max={roundSize} aria-label="Questions answered"/>
    <div className={styles.prompt}>
      <h2 ref={heading} tabIndex={-1}>{listening ? 'Which number do you hear?' : 'Which number is this?'}</h2>
      {listening
        ? <button className={styles.listen} onClick={() => play(question.answer)}>
            <Volume2 size={24} aria-hidden="true"/> Listen
          </button>
        : <div className={styles.reading}><MandarinNumber value={question.answer} showChinese={readingFormat !== 'pinyin'} showPinyin={readingFormat !== 'chinese'}/></div>}
      {listening && audioError && <div className={styles.audioError}>
        <p role="status">The device voice couldn’t play this number.</p>
        <button className="text-button" onClick={() => { setMode('read'); startRound('read'); }}>Start a reading round <ArrowRight size={16} aria-hidden="true"/></button>
      </div>}
    </div>
    <div className={styles.answers} role="group" aria-label="Answers">
      {question.options.map(option => {
        const isRight = answered && option === question.answer;
        const isWrong = answered && option === selected && !correct;
        return <button key={option} className={styles.answer} aria-disabled={answered}
          data-result={isRight ? 'correct' : isWrong ? 'incorrect' : undefined}
          onClick={() => {
            if (answered) return;
            setRound({ ...round, answers: [...round.answers, option] });
            setAnswered(true);
          }}>
          {(!listening || answerSelection.includes('digits')) && <span className={styles.digits}>{displayNumber.format(option)}</span>}
          {listening && <MandarinNumber value={option} showChinese={answerSelection.includes('chinese')}
            showPinyin={answerSelection.includes('pinyin')}/>}
          {isRight && <Check className={styles.mark} size={17} aria-label="Correct answer"/>}
          {isWrong && <X className={styles.mark} size={17} aria-label="Your answer, incorrect"/>}
        </button>;
      })}
    </div>
    <div className={styles.feedback} role="status">
      {answered && <>
        <strong>{correct ? 'Correct!' : 'The correct answer'}</strong>
        <span><MandarinNumber value={question.answer}/> <span>· {displayNumber.format(question.answer)}</span></span>
      </>}
    </div>
    <div className={styles.footer}>
      {listening && <span><Headphones size={15} aria-hidden="true"/> Device voice</span>}
      <button className="button primary" disabled={!answered} onClick={() => {
        stopAudio();
        setAudioError(false);
        setAnswered(false);
        if (listening && nextQuestion) play(nextQuestion.answer);
      }}>{nextQuestion ? 'Next question' : 'See score'} <ArrowRight size={17} aria-hidden="true"/></button>
    </div>
  </section></GameView>;
}
