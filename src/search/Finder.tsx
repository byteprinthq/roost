import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Server as ServerIcon } from 'lucide-react';
import { Dialog, http, resolvePanelDestination, usePanelLocation, usePanelNavigate, type PanelDestination } from '@pterodactyl/sdk';
import { useNavigation, type AppSearchModel } from '@pterodactyl/sdk/theme';
import { ahead, soon } from '../ahead';
import { useContent } from '../content';
import { t } from '../lang';
import { english, entriesOf } from '../menu/entries';
import { groups, placeOf } from '../menu/places';
import { said as plans, shown } from '../menu/shown';
import { person, useUsed } from '../menu/used';
import { fitting } from '../shell/fitting';
import Icon from '../shell/Icon';
import { also, parts } from './parts';
import { score } from './match';

interface Found {
    readonly id: string;
    readonly name: string;
    /** Where it is: a group of the menu, or the address of a server. */
    readonly where: string;
    readonly icon: string | null;
    readonly to: PanelDestination;
    readonly names: readonly string[];
    /** Pages of this server first, then servers, then the rest. */
    readonly weight: number;
    /** The page it belongs to, for parts of pages. */
    readonly part?: true;
}
interface Listed {
    readonly attributes: { readonly identifier: string; readonly uuid: string; readonly name: string; readonly description: string | null; readonly node: string };
}

function usePages(kind: 'server' | 'admin' | 'account', on: boolean, id?: string): Found[] {
    const { items } = useNavigation(kind);
    const { icons, hidden } = useContent();
    const seen = shown.use();
    const { said: wishes, hidden: gone } = plans.use();
    return useMemo(() => {
        if (!on) return [];
        // What an extension hides on this server is not found either. What the owner took out of the menu still is.
        const entries = entriesOf(items).filter((one) => kind !== 'server' || !one.extensionId || (seen.server === id && seen.ids.has(one.id) && !gone.includes(one.extensionId)));
        const fits = fitting(entries);
        const area = { server: '', admin: t('Administration'), account: t('Account') }[kind];
        return entries.flatMap((one): Found[] => {
            const label = t(one.label), said = english(one.from), key = `${kind}:${one.id}`;
            const place = kind === 'account' ? null : placeOf(kind, { ...one, english: said }, kind === 'server' ? wishes[one.extensionId ?? ''] : undefined);
            const tab = place && 'tab' in place.at ? place.at.tab : null;
            const where = place && 'group' in place.at ? t(groups[place.at.group].title) : tab ? t('Game') : '';
            const name = place?.name && place.name !== label ? t(place.name) : label;
            const page: Found = {
                id: key, name: place?.name ? name : label, where: area || where, icon: place?.icon ?? icons[key] ?? fits[one.id], to: one.from.destination, weight: (kind === 'server' ? 30 : 0) - (hidden.includes(key) ? 5 : 0),
                names: [label, name, said, ...(tab === 'mods' ? [t('Plugins'), t('Mods'), 'plugins', 'mods'] : []), also[one.id] ?? '', where, one.id],
            };
            const inside = kind === 'server' && one.extensionId ? (parts[one.extensionId] ?? []) : [];
            return [page, ...inside.map((part): Found => ({ id: `${key}#${part.hash ?? part.search?.tab}`, name: t(part.name), where: label, icon: page.icon, to: { ...one.from.destination, hash: part.hash, search: part.search } as PanelDestination, names: [t(part.name), part.name, part.more ?? '', label, said], weight: page.weight - 4, part: true }))];
        });
    }, [items, on, kind, id, icons, hidden, seen, wishes, gone]);
}

/** Everything one can go to, by a few letters. */
export default function Finder({ model }: { model: AppSearchModel }) {
    const { pathname, params } = usePanelLocation();
    const navigate = usePanelNavigate();
    const [all] = useUsed();
    const [at, setAt] = useState(0);
    const list = useRef<HTMLUListElement>(null);
    const typed = String(model.field.fieldProps.value ?? '');
    const term = useDeferredValue(typed);
    const here = pathname.startsWith('/server/') ? params.id : undefined;
    const [pages, admin, account] = [usePages('server', Boolean(here), here), usePages('admin', person.rootAdmin), usePages('account', true)];
    // The first fifty are there at once. The panel itself looks for more, from three letters on.
    const servers = useQuery({
        queryKey: ['roost', 'servers'],
        queryFn: ({ signal }) => http.get<{ data: Listed[] }>('/api/client', { params: { per_page: 50 }, signal }).then(({ data }) => data.data),
        staleTime: 60_000,
    });
    const found = useMemo(() => {
        const known = (servers.data ?? []).map(({ attributes: one }) => ({ identifier: one.identifier, name: one.name, where: one.node, more: [one.description ?? '', one.uuid] }));
        const further = model.results.filter((one) => !known.some(({ identifier }) => identifier === one.identifier)).map((one) => ({ identifier: one.identifier, name: one.name, where: one.addresses[0] ?? one.node, more: [...one.addresses, one.uuid] }));
        const machines = [...known, ...further].map((one): Found => ({ id: `at:${one.identifier}`, name: one.name, where: one.where, icon: null, to: { to: '/server/$id', params: { id: one.identifier } }, names: [one.name, one.identifier, one.where, ...one.more], weight: 15 }));
        // Where one is already is no place to go to.
        const things = [...pages, ...machines, ...admin, ...account].filter((one) => one.part || (one.id !== `at:${here}` && resolvePanelDestination(one.to).pathname !== pathname));
        const age = (one: Found) => all.indexOf(one.id);
        if (!term.trim()) {
            const last = things.filter((one) => age(one) >= 0).sort((a, b) => age(a) - age(b)).slice(0, 8);
            const rest = things.filter((one) => !one.part && !last.includes(one));
            return [...last, ...rest.sort((a, b) => b.weight - a.weight)].slice(0, 40).map((one) => ({ one, last: last.includes(one) }));
        }
        return things
            .map((one) => ({ one, last: false, points: score(term, one.names) }))
            // What the panel found by an address or an id has no name that fits.
            .map((hit) => (hit.points || !further.some(({ identifier }) => hit.one.id === `at:${identifier}`) ? hit : { ...hit, points: 45 }))
            .filter(({ points }) => points > 0)
            .map((hit) => ({ ...hit, points: hit.points + hit.one.weight / 2 + (age(hit.one) >= 0 ? 14 - Math.min(age(hit.one), 12) : 0) }))
            .sort((a, b) => b.points - a.points)
            .slice(0, 24);
    }, [term, pages, admin, account, servers.data, model.results, all, here, pathname]);

    useEffect(() => setAt(0), [term]);
    const chosen = found[Math.min(at, found.length - 1)];
    useEffect(() => {
        list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
        if (chosen) ahead(resolvePanelDestination(chosen.one.to).pathname);
    }, [chosen?.one.id]);

    const go = (one: Found) => {
        model.close();
        void navigate({ ...one.to, ...soon });
    };
    const press = (event: KeyboardEvent) => {
        // The key that ends a word in Arabic or Chinese input is not meant for the list.
        if (event.nativeEvent.isComposing || !found.length) return;
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (step) setAt((Math.min(at, found.length - 1) + step + found.length) % found.length);
        else if (event.key === 'Enter' && chosen) go(chosen.one);
        else return;
        event.preventDefault();
    };

    return (
        <Dialog title={t('Search')} open onClose={model.close}>
            <div className='roost-find' onKeyDown={press}>
                <label className='roost-ask'>
                    <Search className='size-4.5 shrink-0' aria-hidden />
                    <input
                        type='text'
                        value={typed}
                        onChange={(event) => model.field.setValue(event.currentTarget.value)}
                        role='combobox'
                        aria-label={t('Search')}
                        aria-expanded
                        aria-controls='roost-found'
                        aria-activedescendant={chosen ? `roost-found-${Math.min(at, found.length - 1)}` : undefined}
                        aria-autocomplete='list'
                        placeholder={t('Pages, servers, settings')}
                        autoComplete='off'
                        spellCheck={false}
                        autoFocus
                    />
                </label>
                <ul ref={list} id='roost-found' role='listbox' aria-label={t('Results')} className='roost-found'>
                    {found.map(({ one, last }, n) => (
                        <li key={one.id} role='presentation'>
                            {!term.trim() && (n === 0 || last !== found[n - 1].last) && <p className='roost-title' role='presentation'>{last ? t('Used last') : t('Everything else')}</p>}
                            <a
                                id={`roost-found-${n}`}
                                role='option'
                                aria-selected={one === chosen?.one}
                                tabIndex={-1}
                                href={address(one.to)}
                                onPointerMove={() => n !== at && setAt(n)}
                                onClick={(event) => {
                                    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
                                    event.preventDefault();
                                    go(one);
                                }}
                            >
                                {one.id.startsWith('at:') ? <ServerIcon className='size-4.5 shrink-0' aria-hidden /> : <Icon name={one.icon} />}
                                <span dir='auto' className='min-w-0 flex-1 truncate'>{one.name}</span>
                                <span className='max-w-[45%] truncate text-xs text-muted-foreground'>{one.where === one.name ? '' : one.where}</span>
                            </a>
                        </li>
                    ))}
                </ul>
                <p role='status' className='roost-none'>{term.trim() && !found.length ? (model.loading ? t('Looking further') : t('Nothing by this name')) : ''}</p>
            </div>
        </Dialog>
    );
}
function address(to: PanelDestination): string {
    const { pathname, search, hash } = resolvePanelDestination(to);
    return `${pathname}${search ? `?${new URLSearchParams(search as Record<string, string>)}` : ''}${hash ? `#${hash}` : ''}`;
}
