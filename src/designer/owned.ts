import { http, toast } from '@pterodactyl/sdk';
import { readFiles } from '../drawn';
import { why } from './why';

const URL = '/api/admin/extensions/roost/files';

/** The panel checks every file, then it is there for all designs. Its number, or null after telling what went wrong. */
export async function bring(kind: 'icon' | 'font', file: File): Promise<string | null> {
    const body = new FormData();
    body.append('file', file);
    return change(() => http.post(`${URL}/${kind}`, body));
}
export const dropFile = (kind: 'icon' | 'font', number: string) => change(() => http.delete(`${URL}/${kind}/${number}`));
export const paintIcon = (number: string, paint: boolean) => change(() => http.patch(`${URL}/icon/${number}`, { paint }));

async function change(ask: () => Promise<{ data: { files: unknown; number?: string } }>): Promise<string | null> {
    try {
        const { data } = await ask();
        readFiles(data.files);
        return data.number ?? null;
    } catch (cause) {
        toast.error(why(cause));
        return null;
    }
}
