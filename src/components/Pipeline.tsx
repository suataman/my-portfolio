/**
 * A project's processing steps. `flow` runs left to right and wraps;
 * `cascade` steps down diagonally and fills a whole pane.
 * Under a 3D model (`models:`) both become a plain numbered caption.
 */
export function Pipeline({ steps, layout = "flow" }: { steps: string[]; layout?: "flow" | "flow-compact" | "cascade" }) {
  if (layout === "cascade") {
    return (
      <ol className="space-y-2.5 models:flex models:flex-wrap models:gap-x-5 models:gap-y-1 models:space-y-0">
        {steps.map((step, i) => (
          <li
            key={step}
            className="relative flex w-fit items-center gap-3 ml-(--step) rounded-xl border border-line bg-bg px-4 py-2.5 text-fg models:ml-0 models:gap-1.5 models:border-0 models:bg-transparent models:p-0 models:text-sm"
            style={{ "--step": `${i * 9}%` } as React.CSSProperties}
          >
            {i > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-full bottom-1/2 h-[calc(50%+0.625rem)] w-4 rounded-bl-lg border-b border-l border-hud/50 models:hidden"
              />
            )}
            <span className="font-mono text-xs text-hud">{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
    );
  }

  const compact = layout === "flow-compact";
  return (
    <ol className="flex flex-wrap items-center gap-y-3 models:gap-x-5 models:gap-y-1">
      {steps.map((step, i) => (
        <li key={step} className="flex items-center">
          <span
            className={`flex items-center gap-2 rounded-lg border border-line bg-bg ${
              compact ? "px-2.5 py-1.5 text-sm" : "px-3.5 py-2.5"
            } text-fg models:gap-1.5 models:border-0 models:bg-transparent models:p-0`}
          >
            <span className="font-mono text-xs text-hud">{i + 1}</span>
            {step}
          </span>
          {i < steps.length - 1 && (
            <span aria-hidden="true" className="mx-1.5 h-px w-5 bg-hud/50 models:hidden" />
          )}
        </li>
      ))}
    </ol>
  );
}
