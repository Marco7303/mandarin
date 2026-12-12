import MandarinApp from '@/components/mandarin-app';
import { isSamplePreview } from '@/lib/preview-sample';
export default function Page() { return <MandarinApp previewDemo={isSamplePreview(process.env.VERCEL_ENV, process.env.VERCEL_GIT_COMMIT_REF)} />; }
