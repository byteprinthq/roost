import { useLook } from '../../../look';
import { useKept } from '../../../shell/kept';

/** As a list or a grid: what this person chose, else what the owner chose. */
export function useFilesAs(): ['list' | 'grid', (as: 'list' | 'grid') => void] {
    const { files } = useLook();
    const [kept, keep] = useKept('files');
    return [kept === 'list' || kept === 'grid' ? kept : files, keep];
}
