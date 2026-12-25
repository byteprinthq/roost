/**
 * The words of every language, each a file of its own that a page only gets in that language. The build puts them here (vite.config.mjs).
 * Without the build, as in the check of `byp validate`, there are none, and the English text of the code stands.
 */
const files: Record<string, () => Promise<Record<string, string>>> = {};

export default files;
