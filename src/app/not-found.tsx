import { Logo } from "@/components/brand/logo";
import { HomeActions } from "@/components/navigation/home-actions";

/** A map pin that wandered off its map: a dotted trail, a pin looking around, a question mark. CSS only. */
function LostPin() {
  return (
    <svg viewBox="0 0 240 150" className="lost-pin h-36 w-auto text-muted-foreground" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1">
        <path d="M10 40 H230 M10 95 H230 M60 5 V145 M150 5 V145" />
      </g>
      <path
        d="M18 128 C 48 120, 40 96, 70 98 S 98 128, 120 112 S 128 80, 150 84"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="2 6"
        strokeLinecap="round"
      />
      <ellipse className="lost-pin-shadow" cx="168" cy="122" rx="12" ry="3" fill="currentColor" fillOpacity="0.25" />
      <g className="lost-pin-body">
        <path
          d="M168 118 C 168 118, 150 96, 150 82 A 18 18 0 0 1 186 82 C 186 96, 168 118, 168 118 Z"
          className="fill-brand"
        />
        <circle cx="168" cy="82" r="6.5" fill="white" />
      </g>
      <text className="lost-pin-mark fill-foreground" x="194" y="56" fontSize="22" fontWeight="700">
        ?
      </text>
    </svg>
  );
}

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <Logo size={32} />
      <LostPin />
      <div className="flex flex-col gap-2">
        <p className="num text-sm text-muted-foreground">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">Nothing to scout here</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          This pin wandered off the map. The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.
        </p>
      </div>
      <HomeActions />
    </main>
  );
}
