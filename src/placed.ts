/**
 * Addresses of parts that an older Roost wrote down, in the words of this one. What is saved stays as it was written, so
 * going back to the older version finds everything again; only who looks for a part asks here first.
 */
export function placed(target: string): string {
    return (
        target
            // Since 2.3 there is one box around every page, so that blocks can stand beside it. The top of a server stays outside.
            .replace(/^(?:.* > )?(?:#main|main(?:#main)?) > (?!\.roost-|header(?: |$))/, '.roost-inside > ')
            // The name and the number of a tile stand in a box of their own, beside the ring, and the number in one more.
            .replace(/(\.roost-cell(?:\[[^\]]*\])?(?::nth-of-type\(\d+\))? > \.roost-box) > p/, '$1 > div > p')
            .replace(/^\.roost-box > (?=p:nth-of-type\(2\) > )/, '.roost-stat > div > ')
            .replace(/(\.roost-(?:box|stat) > div > p:nth-of-type\(2\)) > (?!bdi)/, '$1 > bdi > ')
            // The numbers of a server got a box around their two lines, and on the large one the number now stands first.
            .replace(/^(li\.roost-tile[^ ]* > a > div > div[^ ]* > div:nth-of-type\(\d\) > div:nth-of-type\(\d\)) > p/, '$1 > div > p')
            .replace(/^(\.roost-stage > div:nth-of-type\(2\) > div:nth-of-type\(2\) > div:nth-of-type\(\d\)) > p > span:nth-of-type\(1\)/, '$1 > div > p:nth-of-type(2)')
            .replace(/^(\.roost-stage > div:nth-of-type\(2\) > div:nth-of-type\(2\) > div:nth-of-type\(\d\)) > p > span:nth-of-type\(2\)/, '$1 > div > p:nth-of-type(1)')
            .replace(/^(\.roost-stage > div:nth-of-type\(2\) > div:nth-of-type\(2\) > div:nth-of-type\(\d\)) > p$/, '$1 > div')
    );
}
