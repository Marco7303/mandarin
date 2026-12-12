import MandarinApp from '@/components/mandarin-app';
import { samplePreviewFor } from '@/lib/preview-sample';
export default function Page() { return <MandarinApp previewDemo={samplePreviewFor(process.env.VERCEL_ENV, process.env.VERCEL_GIT_COMMIT_REF)} />; }
