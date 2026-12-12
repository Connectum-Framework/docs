export function releaseTarget(current: URL, from: string, to: string) {
    if (!current.pathname.startsWith(from)) throw new Error('Current page is outside its documentation release');
    const url = new URL(current);
    const relative = current.pathname.slice(from.length).replace(/(^|\/)index(?:\.html)?$/, '$1').replace(/\.html$/, '');
    url.pathname = to + (relative === 'en/' ? '' : relative);
    return url;
}

export function sectionTarget(page: URL, base: string) {
    const url = new URL(page);
    const relative = page.pathname.slice(base.length);
    const section = ['en/api/', 'en/guide/', 'en/migration/', 'en/contributing/'].find((prefix) => relative.startsWith(prefix));
    const destination = section === 'en/guide/' ? 'en/guide/about' : (section ?? '');
    url.pathname = base + destination;
    if (url.pathname === page.pathname) url.pathname = base;
    url.hash = '';
    return url;
}

export function fragmentId(hash: string) {
    try {
        return decodeURIComponent(hash.slice(1));
    } catch {
        return hash.slice(1);
    }
}
