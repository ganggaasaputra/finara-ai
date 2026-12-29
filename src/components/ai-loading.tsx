import { FinaraBot } from "@/components/finara-bot";

/** Tampilan selama Finara membaca data dan menulis jawabannya. */
export function AiLoading({ children }: { children: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
      <FinaraBot size={56} />
      <p className="text-sm text-muted">{children}</p>
      <div aria-hidden="true" className="mt-2 flex w-full max-w-sm flex-col items-center gap-3">
        {[70, 90, 55].map((width) => (
          <span key={width} className="shimmer h-3 rounded-full" style={{ width: `${width}%` }} />
        ))}
      </div>
    </div>
  );
}
