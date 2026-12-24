import { useState } from 'react';
import { ChevronRight, ClipboardCopy, ClipboardPaste, Eye, EyeOff, RotateCcw, Trash2, Undo2, X } from 'lucide-react';
import { Button, Input, Switch, cn } from '@pterodactyl/sdk';
import type { Look } from '../look';
import { LIMIT, details, inks, same, schemes, states, wheres, type Detail, type Rule, type Set } from '../rules';
import { WORDS } from '../said';
import { awayOf, aimAt, rulesOf, setOn, without, type Aim } from './aim';
import type { Menus } from './bridge';
import { Choices, Color, Places, Slide } from './Controls';
import { FontPick } from './Fonts';
import IconPicker from './IconPicker';
import PicturePick from './Pictures';
import { dropLost, itemOf, type Lost } from './lost';
import type { Work } from './work';
import { t } from '../lang';

const small = 'roost-press flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-[color,scale] hover:text-foreground disabled:cursor-default disabled:opacity-40';
const settingOf: Record<string, string> = { foreground: 'Text', 'muted-foreground': 'Quiet', background: 'Background', card: 'Surface', popover: 'Raised', border: 'Line', primary: 'Primary', accent: 'Mark', success: 'Running', warning: 'Waiting', destructive: 'Danger' };

function Field({ name, detail, value, now, look, scheme, onChange }: { name: string; detail: Detail; value: Set[string] | undefined; now: Set[string] | undefined; look: Look; scheme: 'dark' | 'light'; onChange: (value: Set[string] | undefined) => void }) {
    const { kind, label, min = 0, max = 0, step = 1, unit = '', options = {} } = detail;
    const back = value !== undefined && (
        <button type='button' aria-label={t('{{name}} as before', { name: t(label) })} title={t('As before')} onClick={() => onChange(undefined)} className={cn(small, 'size-6')}>
            <RotateCcw className='size-3.5' aria-hidden />
        </button>
    );
    if (kind === 'number') {
        const shown = Number(value ?? now ?? min);
        return (
            <Slide label={label} min={min} max={max} step={step} value={Math.min(max, Math.max(min, shown))} shown={name === 'width' && value === undefined ? t('By itself') : `${shown}${unit === 'deg' ? '°' : unit}`} onChange={onChange}>
                {back}
            </Slide>
        );
    }
    if (kind === 'toggle') return <Switch checked={value === true} onChange={(on) => onChange(on ? true : undefined)} label={t(label)} controlPosition='end' />;
    if (kind === 'picture') return <PicturePick label={label} own value={value === undefined ? null : String(value)} onChange={(next) => onChange(next ?? undefined)} />;
    if (kind === 'icon') return <IconPicker none wide label={t('This part')} value={value === undefined ? null : String(value)} onChange={(next) => onChange(next ?? undefined)} />;
    if (name === 'font')
        return (
            <div className='flex items-end gap-1'>
                <div className='min-w-0 flex-1'>
                    <FontPick label={label} value={String(value ?? '')} options={options} onChange={onChange} />
                </div>
                {back}
            </div>
        );
    if (options.tl) return <Places label={label} value={String(value ?? 'mc')} options={options} onChange={(next) => onChange(next === value ? undefined : next)} />;
    if (kind === 'choice')
        return (
            <div className='flex items-start gap-1'>
                <div className='min-w-0 flex-1'>
                    <Choices label={label} value={String(value ?? now ?? '')} options={options} onChange={onChange} />
                </div>
                {back}
            </div>
        );
    const real = (one: string) => (settingOf[one] ? String(look[`${scheme}${settingOf[one]}`] ?? '#888888') : one);
    const plain = real(String(value ?? now ?? '#888888'));
    return (
        <div className='space-y-2'>
            <div className='flex items-center gap-1'>
                <div className='min-w-0 flex-1'>
                    <Color label={label} value={plain === 'transparent' ? '#00000000' : plain} onChange={onChange} />
                </div>
                {back}
            </div>
            <div role='group' aria-label={t('{{name}}, from the palette', { name: t(label) })} className='flex gap-1'>
                {Object.entries(inks).map(([ink, title]) => (
                    <button
                        key={ink}
                        type='button'
                        title={t(title)}
                        aria-label={t(title)}
                        aria-pressed={value === ink}
                        onClick={() => onChange(value === ink ? undefined : ink)}
                        style={{ background: ink === 'transparent' ? undefined : real(ink) }}
                        className={cn('roost-press h-6 min-w-0 flex-1 cursor-pointer rounded-md border-2 transition-[border-color,scale]', value === ink ? 'border-ring' : 'border-border hover:border-muted-foreground', ink === 'transparent' && 'border-dashed')}
                    />
                ))}
            </div>
        </div>
    );
}

const groups = [...new globalThis.Set(Object.values(details).map((one) => one.group))].filter((group) => group !== 'Show');
/** What people change most, before everything else. */
const first = { part: ['color', 'background', 'fontSize', 'corners'], icon: ['iconColor', 'iconSize', 'iconLine'] };
let clipboard: Set | null = null;

/** The page a change is for, in words. */
const pageName = (page: string) => (page === 'home' ? t('Server list') : page === 'server' ? t('Console') : page === 'auth/login' ? t('Sign-in page') : page === 'panel' ? t('Admin overview') : page.replace(/^(?:(server|panel)\/)?(.*)$/, (_, area?: string, name?: string) => `${area === 'panel' ? `${t('Admin')}, ` : ''}${t((name ?? '').replace(/-+/g, ' ').replace(/^\w/, (one) => one.toUpperCase()))}`));

interface Props extends Pick<Work, 'lists' | 'edit'> {
    aim: Aim | null;
    setAim: (aim: Aim | null) => void;
    page: string;
    look: Look;
    scheme: 'dark' | 'light';
    menus: Menus;
    go: (rule: Rule) => void;
    remove: () => void;
    /** Changes without a part, and the way to look for all of them. */
    lost: readonly Lost[];
    check: () => void;
    walk: { left: number; all: number; stop: () => void } | null;
    placing: Lost | null;
    place: (one: Lost | null) => void;
    /** Opens what stands on an own block. */
    openBlock: (id: string) => void;
}

/** Every detail of the part somebody pressed, or the list of what was changed so far. */
export default function PartEditor(props: Props) {
    return props.aim ? <Editor key={props.aim.parts[props.aim.at].targets[0].target} {...props} aim={props.aim} /> : <Changes {...props} />;
}

function Changes({ lists, edit, go, menus, lost, check, walk, placing, place }: Props) {
    const { rules, words } = lists;
    const labels = Object.fromEntries([...menus.main.map((one) => [`main:${one.id}`, one.label]), ...(menus.area?.items.map((one) => [`${menus.area!.area}:${one.id}`, one.label]) ?? [])]) as Record<string, string>;
    const away = awayOf(lists, (key) => labels[key] ?? key.slice(key.indexOf(':') + 1).replace(/^\w/, (one) => one.toUpperCase()));
    const changed = rules.map((rule, at) => ({ rule, at })).filter(({ rule }) => Object.keys(rule.set).some((name) => name !== 'hidden'));

    return (
        <>
            <p className='text-sm'>{t('Press anything in the preview: a button, a title, a tile, the menu, also of an extension. Then change it here, pull it to another place, or remove it.')}</p>
            <p className='text-xs text-muted-foreground'>{t('Press it again to go inside it. With Shift you choose several. With Alt a press does what it does for everybody.')}</p>
            {placing && (
                <div role='status' className='roost-enter flex items-center gap-2 rounded-lg border-2 border-ring p-2 text-sm'>
                    <span className='min-w-0 flex-1'>{t('Now press the part for “{{name}}”.', { name: itemOf(placing).name || t('This change') })}</span>
                    <Button size='small' color='grey' onClick={() => place(null)}>
                        {t('Not now')}
                    </Button>
                </div>
            )}
            {lost.length > 0 && !placing && (
                <section>
                    <h3 className='pt-2 text-sm font-bold'>{t('Without a part')}</h3>
                    <p className='text-xs text-muted-foreground'>{t('These changes found nothing on their page. The part moved, is gone, or only shows at times, such as a window.')}</p>
                    <ul>
                        {lost.map((one) => {
                            const { name, target, page } = itemOf(one);
                            return (
                                <li key={`${target}${page}${'rule' in one ? `${one.rule.where}${one.rule.state}${one.rule.scheme}` : 'said'}`} className='roost-enter flex items-center gap-1 text-sm'>
                                    <span className='min-w-0 flex-1 py-1.5'>
                                        <span className='block truncate'>{name || target}</span>
                                        <span className='block truncate text-xs text-muted-foreground'>{page ? t('Page: {{page}}', { page: pageName(page) }) : t('Everywhere')}</span>
                                    </span>
                                    <Button size='small' color='grey' aria-label={t('Choose a part for {{name}}', { name: name || target })} onClick={() => place(one)}>
                                        {t('Choose part')}
                                    </Button>
                                    <button type='button' aria-label={t('Take back the change of {{name}}', { name: name || target })} title={t('Take back')} onClick={() => edit(dropLost(lists, one))} className={small}>
                                        <Undo2 className='size-4' aria-hidden />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
            {away.length > 0 && (
                <section>
                    <h3 className='pt-2 text-sm font-bold'>{t('Removed')}</h3>
                    <ul>
                        {away.map((one) => (
                            <li key={one.key} className='roost-enter flex items-center gap-2 text-sm'>
                                <span className='min-w-0 flex-1 py-1.5'>
                                    <span className='block truncate'>{one.name}</span>
                                    <span className='block truncate text-xs text-muted-foreground'>{one.page ? t('Page: {{page}}', { page: pageName(one.page) }) : t('Everywhere')}</span>
                                </span>
                                <Button size='small' color='grey' aria-label={t('Bring back {{name}}', { name: one.name })} onClick={() => edit(one.back)}>
                                    {t('Bring back')}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {changed.length + words.length > 0 && (
                <section>
                    <h3 className='pt-2 text-sm font-bold'>{t('Changed so far')}</h3>
                    <ul className='space-y-1'>
                        {words.map((one, at) => (
                            <li key={`${one.target}${one.page}`} className='flex items-center gap-1 text-sm'>
                                <span className='min-w-0 flex-1 py-1'>
                                    <span className='block truncate'>{one.name || one.target}</span>
                                    <span className='block truncate text-xs text-muted-foreground'>{t('Says: {{words}}', { words: one.text || t('nothing') })}</span>
                                </span>
                                <button type='button' aria-label={t('Take back the words of {{name}}', { name: one.name })} title={t('Take back')} onClick={() => edit({ words: words.filter((_, index) => index !== at) })} className={small}>
                                    <Undo2 className='size-4' aria-hidden />
                                </button>
                            </li>
                        ))}
                        {changed.map(({ rule, at }) => {
                            const Eyes = rule.off ? EyeOff : Eye;
                            const when = [rule.where !== 'all' && t(wheres[rule.where]), rule.state !== 'normal' && t(states[rule.state]), rule.scheme !== 'both' && t(schemes[rule.scheme]), rule.page && t('Page: {{page}}', { page: pageName(rule.page) })].filter(Boolean).join(', ');
                            return (
                                <li key={`${rule.target}${when}`} className='flex items-center gap-1 text-sm'>
                                    <button type='button' onClick={() => go(rule)} className='roost-press min-w-0 flex-1 cursor-pointer py-1 text-start transition-[scale]'>
                                        <span className={cn('block truncate', rule.off && 'text-muted-foreground line-through')}>{rule.name || rule.target}</span>
                                        <span className='block truncate text-xs text-muted-foreground'>{when || t('Everywhere')}</span>
                                    </button>
                                    <button type='button' aria-label={t('Use the change of {{name}}', { name: rule.name })} aria-pressed={!rule.off} title={rule.off ? t('Use it') : t('Leave it out')} onClick={() => edit({ rules: rules.map((one, index) => (index === at ? { ...one, off: !one.off } : one)) })} className={small}>
                                        <Eyes className='size-4' aria-hidden />
                                    </button>
                                    <button type='button' aria-label={t('Take back the change of {{name}}', { name: rule.name })} title={t('Take back')} onClick={() => edit({ rules: setOn(rules, [rule], (set): Set => (set.hidden ? { hidden: true } : {})) })} className={small}>
                                        <Undo2 className='size-4' aria-hidden />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
            {rules.length + words.length > 0 &&
                (walk ? (
                    <div role='status' className='flex items-center gap-2 pt-2 text-sm'>
                        <span className='min-w-0 flex-1 tabular-nums'>
                            {t('Looking at page {{part}} of {{all}}', { part: walk.all - walk.left + 1, all: walk.all })}
                        </span>
                        <Button size='small' color='grey' onClick={walk.stop}>
                            {t('Stop')}
                        </Button>
                    </div>
                ) : (
                    <Button size='small' color='grey' className='mt-2' onClick={check}>
                        {t('Check that every change has its part')}
                    </Button>
                ))}
        </>
    );
}

function Editor({ aim, setAim, page, look, scheme, lists, edit, remove, openBlock }: Props & { aim: Aim }) {
    const { rules, words, icons } = lists;
    const [open, setOpen] = useState<string | null>(null);
    const [more, setMore] = useState(false);
    const [scope, setScope] = useState(false);
    const [, setCopied] = useState(0);

    const part = aim.parts[aim.at];
    const all = rulesOf(aim);
    const fresh = all[0];
    const rule = rules.find((one) => same(one, fresh)) ?? fresh;
    const normal = aim.state === 'normal' ? {} : (rules.find((one) => same(one, { ...fresh, state: 'normal' }))?.set ?? {});
    const full = rules.length + all.length > LIMIT && rule === fresh;
    const put = (next: (set: Set) => Set) => edit({ rules: setOn(rules, all, next) }, `lists:rules:${fresh.target}`);
    const change = (name: string, value: Set[string] | undefined) => put((set) => (value === undefined ? without(set, name) : { ...set, [name]: value }));
    const none = !Object.keys(rule.set).length;
    const many = aim.more.length > 0;
    const drawn = part.icon !== null && !many;
    const onlyIcon = part.name.startsWith('Icon');

    const spoken = words.find((one) => one.target === fresh.target && one.page === fresh.page);
    const speak = (text: string | null) => {
        const others = words.filter((one) => one !== spoken);
        edit({ words: text === null ? others : [...others, { target: fresh.target, name: fresh.name, page: fresh.page, text }] }, `lists:words:${fresh.target}`);
    };
    const entryIcon = part.entry ? icons[part.entry] : undefined;
    const setIcon = (icon: string | null) => {
        if (!part.entry) return change('icon', icon ?? undefined);
        const { [part.entry]: _, ...rest } = icons;
        edit({ icons: icon ? { ...rest, [part.entry]: icon } : rest });
    };

    const field = (name: string) => <Field key={name} name={name} detail={details[name]} value={rule.set[name]} now={normal[name] ?? part.now[name]} look={look} scheme={scheme} onChange={(value) => change(name, value)} />;
    const tool = (label: string, Icon: typeof Eye, off: boolean, act: () => void) => (
        <button type='button' aria-label={label} title={label} disabled={off} onClick={act} className={small}>
            <Icon className='size-4' aria-hidden />
        </button>
    );
    const pill = (on: boolean) => cn('roost-press max-w-40 cursor-pointer truncate rounded-md px-1.5 py-0.5 text-xs transition-[color,scale]', on ? 'font-medium text-foreground underline decoration-ring decoration-2 underline-offset-4' : 'text-muted-foreground hover:text-foreground');
    // Five are enough to find the way; the chosen one is always among them.
    const from = Math.max(0, Math.min(aim.at, aim.parts.length - 5));
    const path = aim.parts.map((one, at) => ({ one, at })).slice(from, from + 5).reverse();
    const count = part.targets[aim.target];
    const when = [
        many ? t('{{count}} parts', { count: aim.more.length + 1 }, '{{count}} part') : aim.target === 0 ? t('This one') : `${count.label} (${count.count})`,
        aim.state !== 'normal' && t(states[aim.state]),
        aim.where !== 'all' && t(wheres[aim.where]),
        aim.scheme !== 'both' && t(schemes[aim.scheme]),
        aim.page === null ? t('Every page') : pageName(aim.page),
    ].filter(Boolean).join(', ');
    const gone = part.gone;

    return (
        <div className='space-y-4'>
            <div>
                <div className='flex items-center gap-0.5'>
                    <h2 className='min-w-0 flex-1 truncate font-bold'>{many ? t('{{count}} parts', { count: aim.more.length + 1 }, '{{count}} part') : part.name}</h2>
                    {tool(t('Copy the look'), ClipboardCopy, none, () => {
                        clipboard = without(rule.set, 'hidden');
                        setCopied(Date.now());
                    })}
                    {tool(t('Paste the look'), ClipboardPaste, !clipboard || full, () => clipboard && put((set) => ({ ...set, ...clipboard })))}
                    {tool(t('All of it as before'), RotateCcw, none, () => put(() => ({})))}
                    {tool(t('Done with this part'), X, false, () => setAim(null))}
                </div>
                {!many && path.length > 1 && (
                    <nav aria-label={t('What is around it')} className='-ms-1.5 mt-1 flex flex-wrap items-center'>
                        {path.map(({ one, at }, index) => (
                            <span key={at} className='flex min-w-0 items-center'>
                                {index > 0 && <ChevronRight className='size-3 shrink-0 text-muted-foreground rtl:-scale-x-100' aria-hidden />}
                                <button type='button' aria-current={at === aim.at} onClick={() => setAim(aimAt(aim.parts, at, page, aim))} className={pill(at === aim.at)}>
                                    {one.name}
                                </button>
                            </span>
                        ))}
                    </nav>
                )}
            </div>
            <div className='flex flex-wrap gap-2'>
                {!part.stays && (
                    <Button size='small' color='grey' title={t('Remove (Delete)')} onClick={remove}>
                        <Trash2 className='size-4' aria-hidden />{' '}{t('Remove')}
                    </Button>
                )}
                {gone && 'board' in gone && !gone.block.startsWith('the') && !many && (
                    <Button size='small' color='grey' onClick={() => openBlock(gone.block)}>
                        {t('What is on it')}
                    </Button>
                )}
                {drawn && <IconPicker none wide label={part.name} value={part.entry ? (entryIcon ?? part.icon) : String(rule.set.icon ?? part.icon ?? '') || null} onChange={setIcon} />}
            </div>
            {part.says !== null && !many && (
                <label className='block text-sm'>
                    <span className='mb-1.5 flex min-h-6 items-center'>
                        <span className='flex-1'>{t('Words')}</span>
                        {spoken && tool(t('Words as before'), RotateCcw, false, () => speak(null))}
                    </span>
                    <Input value={spoken?.text ?? part.says} maxLength={WORDS.long} disabled={!spoken && words.length >= WORDS.most} onChange={(event) => speak(event.currentTarget.value)} />
                </label>
            )}
            {full && <p className='text-sm text-destructive'>{t('{{number}} changes are the most. Take one back first.', { number: LIMIT })}</p>}
            <fieldset disabled={full} className='space-y-4'>
                {(onlyIcon ? first.icon : first.part).map(field)}
                {drawn && !onlyIcon && field('iconColor')}
                {drawn && !onlyIcon && field('iconSize')}
            </fieldset>
            <section className='border-t border-border pt-3'>
                <button type='button' aria-expanded={scope} onClick={() => setScope(!scope)} className='roost-press flex w-full cursor-pointer items-center gap-2 text-start text-sm transition-[scale]'>
                    <span className='min-w-0 flex-1'>
                        <span className='block text-xs text-muted-foreground'>{t('Counts for')}</span>
                        {when}
                    </span>
                    <ChevronRight className={cn('size-4 shrink-0 text-muted-foreground transition-transform', scope ? 'rotate-90' : 'rtl:-scale-x-100')} aria-hidden />
                </button>
                {scope && (
                    <div className='roost-enter mt-3 space-y-3'>
                        {!many && (
                            <Choices
                                label={t('Which')}
                                value={String(aim.target)}
                                options={Object.fromEntries(part.targets.map((one, at) => [String(at), at === 0 ? one.label : `${one.label} (${one.count})`]))}
                                onChange={(at) => setAim({ ...aim, target: Number(at), page: Number(at) === 0 && !part.everywhere ? page : null })}
                            />
                        )}
                        <div className='grid grid-cols-2 gap-x-2 gap-y-2.5'>
                            {([[t('When'), states, 'state', 'col-span-2'], [t('Screen'), wheres, 'where', ''], [t('Look'), schemes, 'scheme', '']] as const).map(([label, options, key, wide]) => (
                                <label key={key} className={wide}>
                                    <span className='mb-1 block text-xs text-muted-foreground'>{label}</span>
                                    <select value={aim[key]} onChange={(event) => setAim({ ...aim, [key]: event.currentTarget.value })} className='roost-select w-full'>
                                        {Object.entries(options).map(([one, title]) => (
                                            <option key={one} value={one}>
                                                {t(title)}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            ))}
                        </div>
                        {!many && <Switch checked={aim.page !== null} onChange={(on) => setAim({ ...aim, page: on ? page : null })} label={t('Only on this page')} controlPosition='end' />}
                    </div>
                )}
            </section>
            <section className='border-t border-border pt-3'>
                <button type='button' aria-expanded={more} onClick={() => setMore(!more)} className='roost-press flex w-full cursor-pointer items-center gap-2 text-start text-sm font-bold transition-[scale]'>
                    <span className='flex-1'>{t('More')}</span>
                    <ChevronRight className={cn('size-4 text-muted-foreground transition-transform', more ? 'rotate-90' : 'rtl:-scale-x-100')} aria-hidden />
                </button>
                {more && (
                    <div className='roost-enter mt-2 divide-y divide-border border-t border-border'>
                        {groups.map((group) => {
                            // The icon itself has its button above.
                            const names = Object.keys(details).filter((name) => details[name].group === group && name !== 'icon' && (group !== 'Icon' || part.now.iconSize !== undefined));
                            const changed = names.filter((name) => name in rule.set).length;
                            if (!names.length) return null;
                            return (
                                <section key={group}>
                                    <h3>
                                        <button type='button' aria-expanded={open === group} onClick={() => setOpen(open === group ? null : group)} className='roost-press flex min-h-10 w-full cursor-pointer items-center gap-2 text-start text-sm transition-[scale]'>
                                            <span className='flex-1'>{t(group)}</span>
                                            {changed > 0 && <span className='text-xs font-medium text-accent tabular-nums'>{t('{{count}} changed', { count: changed }, '{{count}} changed')}</span>}
                                            <ChevronRight className={cn('size-4 text-muted-foreground transition-transform', open === group ? 'rotate-90' : 'rtl:-scale-x-100')} aria-hidden />
                                        </button>
                                    </h3>
                                    {open === group && (
                                        <fieldset disabled={full} className='roost-enter space-y-4 pb-4'>
                                            {names.map(field)}
                                        </fieldset>
                                    )}
                                </section>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}
