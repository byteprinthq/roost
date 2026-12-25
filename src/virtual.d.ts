declare module 'virtual:words' {
    const words: Record<string, () => Promise<Record<string, unknown>>>;
    export default words;
}
