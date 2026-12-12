import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import NumbersGame from '@/features/games/numbers/numbers-game';
import styles from '../games.module.css';

export const metadata: Metadata = { title: 'Numbers · Mori' };

export default function NumbersPage() {
  return <main className={styles.page}>
    <Link href="/games" className="back-link"><ArrowLeft size={16} aria-hidden="true"/>Mini-games</Link>
    <h1>Numbers</h1>
    <NumbersGame/>
  </main>;
}
