import { ExternalLink } from 'lucide-react';
import { useContent } from '../content';
import Icon from './Icon';

/** Addresses of the owner: support, status page, shop. */
export default function Links({ place }: { place: 'menu' | 'top' }) {
    const links = useContent().links.filter((link) => link.place === place);

    return links.map(({ label, url, icon }) => (
        <a key={label + url} href={url} className='roost-item' {...(url.startsWith('/') ? {} : { target: '_blank', rel: 'noreferrer noopener' })}>
            {icon ? <Icon name={icon} /> : <ExternalLink className='size-4.5 shrink-0' aria-hidden />}
            <span className='roost-name min-w-0 truncate'>{label}</span>
        </a>
    ));
}
