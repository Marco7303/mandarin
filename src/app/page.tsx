import MandarinApp from '@/components/mandarin-app';
import { isCharacterPinyinPreview, isWritingPreview } from '@/lib/preview-sample';

export default function Page() {
    const { VERCEL_ENV, VERCEL_GIT_COMMIT_REF } = process.env;
    const previewDemo = isCharacterPinyinPreview(VERCEL_ENV, VERCEL_GIT_COMMIT_REF) ? 'character-pinyin'
        : isWritingPreview(VERCEL_ENV, VERCEL_GIT_COMMIT_REF) ? 'writing' : undefined;
    return <MandarinApp previewDemo={previewDemo}/>;
}
