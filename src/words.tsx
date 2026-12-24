import { Fragment, type ReactNode } from 'react';
import { goodUrl } from './content';

const INLINE = /\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/;

function inline(text: string): ReactNode {
    const found = INLINE.exec(text);
    if (!found) return text;
    const [all, bold, italic, code, label, url] = found;
    const inner =
        bold !== undefined ? (
            <strong>{inline(bold)}</strong>
        ) : italic !== undefined ? (
            <em>{inline(italic)}</em>
        ) : code !== undefined ? (
            <code>{code}</code>
        ) : goodUrl(url) ? (
            <a href={url} {...(url.startsWith('/') ? {} : { target: '_blank', rel: 'noreferrer noopener' })}>
                {label}
            </a>
        ) : (
            label
        );

    return (
        <>
            {text.slice(0, found.index)}
            {inner}
            {inline(text.slice(found.index + all.length))}
        </>
    );
}

/** Markdown as far as an alert needs it: bold, italic, code, links and lists. It never makes HTML out of text. */
export default function Words({ text }: { text: string }) {
    const blocks = text.trim().split(/\n\s*\n/);

    return (
        <div className='roost-words'>
            {blocks.map((block, index) => {
                const lines = block.split('\n');
                if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
                    return (
                        <ul key={index}>
                            {lines.map((line, at) => (
                                <li key={at}>{inline(line.replace(/^\s*[-*]\s+/, ''))}</li>
                            ))}
                        </ul>
                    );
                }
                return (
                    <p key={index}>
                        {lines.map((line, at) => (
                            <Fragment key={at}>
                                {at > 0 && <br />}
                                {inline(line)}
                            </Fragment>
                        ))}
                    </p>
                );
            })}
        </div>
    );
}
