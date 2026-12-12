import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import styles from './games.module.css';

export const metadata: Metadata = { title: 'Mini-games · Mori' };

export default function GamesPage() {
  return <main className={styles.page}>
    <Link href="/" className="back-link"><ArrowLeft size={16} aria-hidden="true"/>Study space</Link>
    <h1>Mini-games</h1>
    <Link href="/games/numbers" className={styles.card}>
      <span className={styles.glyph} lang="zh-Hant-TW" aria-hidden="true">數</span>
      <div><h2>Numbers</h2><p>Recognize Mandarin numbers by ear or by sight.</p></div>
      <ArrowRight size={20} aria-hidden="true"/>
    </Link>
  </main>;
}
