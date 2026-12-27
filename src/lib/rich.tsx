/** Formatter for `t.rich`: `<b>` marks the key terms of a paragraph. */
export const rich = {
  b: (chunks: React.ReactNode) => <strong className="font-semibold text-fg">{chunks}</strong>,
};
