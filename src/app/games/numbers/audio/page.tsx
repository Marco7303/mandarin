import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import AudioComparison from '@/features/games/numbers/audio-comparison';
import styles from '../../games.module.css';

export const metadata: Metadata = { title: 'Numbers audio comparison · Mori' };

export default function NumbersAudioPage() {
  return <main className={styles.page}>
    <Link href="/games/numbers" className="back-link"><ArrowLeft size={16} aria-hidden="true"/>Numbers</Link>
    <h1>Compare number audio</h1>
    <AudioComparison/>
  </main>;
}
