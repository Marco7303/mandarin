import type { Metadata } from 'next';
import NumbersGame from '@/features/games/numbers/numbers-game';
import styles from '../games.module.css';

export const metadata: Metadata = { title: 'Numbers · Mori' };

export default function NumbersPage() {
  return <main className={styles.page}>
    <NumbersGame/>
  </main>;
}
