import { YorksteadSystemsIcon } from '@/components/yorkstead-icons';

export function ContactYorksteadButton() {
  return (
    <a
      href="https://yorkstead.com/#contact"
      target="_blank"
      rel="noopener noreferrer"
      data-testid="public-demo-contact-link"
      className="no-print group fixed bottom-5 right-5 z-40 inline-flex min-h-11 items-center gap-2.5 rounded-full border-2 border-[#0A84FF] bg-card/95 backdrop-blur-md pl-3 pr-2 py-1.5 text-xs font-semibold text-foreground shadow-lg shadow-[#0A84FF]/20 transition-all hover:-translate-y-0.5 hover:bg-[#0A84FF] hover:text-white hover:shadow-xl hover:shadow-[#0A84FF]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] focus-visible:ring-offset-2"
    >
      <YorksteadSystemsIcon size={20} className="shrink-0 group-hover:text-white" />
      <span>Contact Yorkstead</span>
      <span
        className="inline-flex size-6 items-center justify-center rounded-full bg-[#0A84FF] text-xs font-bold text-white transition-colors group-hover:bg-white group-hover:text-[#0A84FF]"
        aria-hidden="true"
      >
        →
      </span>
    </a>
  );
}
