import type { SVGProps } from "react";
export type AppIconId = "yorkstead-systems" | "estate-closeout" | "ticketwrap" | "yardpass" | "rework-flow";

export interface YorksteadIconProps extends SVGProps<SVGSVGElement> {
  size?: number;
  title?: string;
}

function SvgFrame({
  size = 40,
  title,
  children,
  ...props
}: YorksteadIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="120 120 784 784"
      width={size}
      height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function YorksteadSystemsIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <line x1="476" y1="492" x2="248" y2="264" stroke="currentColor" strokeWidth="92" strokeLinecap="round" />
      <line x1="512" y1="578" x2="512" y2="796" stroke="currentColor" strokeWidth="92" strokeLinecap="round" />
      <line x1="548" y1="492" x2="776" y2="264" stroke="#0A84FF" strokeWidth="92" strokeLinecap="round" />
      <path fillRule="evenodd" d="M 512 456 A 72 72 0 1 0 512 600 A 72 72 0 1 0 512 456 Z M 512 510 A 18 18 0 1 1 512 546 A 18 18 0 1 1 512 510 Z" fill="#0A84FF" />
    </SvgFrame>
  );
}

export function EstateCloseoutIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <polyline points="172,380 512,172 852,380" fill="none" stroke="currentColor" strokeWidth="54" strokeLinecap="square" strokeLinejoin="miter" />
      <path d="M 588 836 H 272 V 396 H 604 L 716 508 V 604" fill="none" stroke="currentColor" strokeWidth="48" strokeLinecap="square" strokeLinejoin="miter" />
      <polygon points="604,396 604,508 716,508" fill="#0A84FF" />
      <line x1="350" y1="536" x2="554" y2="536" stroke="currentColor" strokeWidth="42" strokeLinecap="square" />
      <line x1="350" y1="628" x2="586" y2="628" stroke="currentColor" strokeWidth="42" strokeLinecap="square" />
      <line x1="350" y1="720" x2="512" y2="720" stroke="currentColor" strokeWidth="42" strokeLinecap="square" />
      <circle cx="724" cy="738" r="104" fill="#16A34A" />
      <polyline points="676,740 712,776 776,700" fill="none" stroke="#FFFFFF" strokeWidth="42" strokeLinecap="square" strokeLinejoin="miter" />
    </SvgFrame>
  );
}

export function TicketWrapIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <path d="M 594 816 H 204 V 576 A 50 50 0 0 0 204 476 V 196 H 756 V 476 A 50 50 0 0 0 756 576 V 606" fill="none" stroke="currentColor" strokeWidth="50" strokeLinecap="square" strokeLinejoin="miter" />
      <line x1="308" y1="318" x2="650" y2="318" stroke="currentColor" strokeWidth="44" strokeLinecap="square" />
      <line x1="308" y1="412" x2="556" y2="412" stroke="currentColor" strokeWidth="44" strokeLinecap="square" />
      <line x1="286" y1="526" x2="674" y2="526" stroke="currentColor" strokeWidth="24" strokeDasharray="34 38" strokeLinecap="butt" />
      <rect x="308" y="636" width="260" height="54" fill="#0A84FF" />
      <circle cx="724" cy="738" r="104" fill="#16A34A" />
      <polyline points="676,740 712,776 776,700" fill="none" stroke="#FFFFFF" strokeWidth="42" strokeLinecap="square" strokeLinejoin="miter" />
    </SvgFrame>
  );
}

export function YardPassIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <rect x="196" y="422" width="60" height="410" fill="currentColor" />
      <rect x="320" y="476" width="508" height="344" fill="none" stroke="currentColor" strokeWidth="48" strokeLinejoin="miter" />
      <rect x="392" y="562" width="364" height="60" fill="#0A84FF" />
      <line x1="392" y1="700" x2="584" y2="700" stroke="currentColor" strokeWidth="44" strokeLinecap="square" />
      <polygon points="306,326 394,304 364,374 276,396" fill="currentColor" />
      <polygon points="448,292 536,270 506,340 418,362" fill="currentColor" />
      <polygon points="590,256 678,234 648,304 560,326" fill="currentColor" />
      <polygon points="732,222 820,200 790,270 702,292" fill="currentColor" />
      <path fillRule="evenodd" d="M 226 308 A 56 56 0 1 0 226 420 A 56 56 0 1 0 226 308 Z M 226 346 A 18 18 0 1 1 226 382 A 18 18 0 1 1 226 346 Z" fill="#FDE68A" />
      <circle cx="226" cy="364" r="56" fill="none" stroke="currentColor" strokeWidth="18" />
    </SvgFrame>
  );
}

export function ReworkFlowIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <rect x="208" y="736" width="608" height="40" fill="currentColor" />
      <rect x="224" y="776" width="80" height="50" fill="currentColor" />
      <rect x="472" y="776" width="80" height="50" fill="currentColor" />
      <rect x="720" y="776" width="80" height="50" fill="currentColor" />
      <rect x="284" y="532" width="456" height="190" fill="none" stroke="currentColor" strokeWidth="46" strokeLinejoin="miter" />
      <rect x="360" y="340" width="304" height="180" fill="none" stroke="currentColor" strokeWidth="46" strokeLinejoin="miter" />
      <rect x="524" y="390" width="88" height="60" fill="#FDE68A" stroke="currentColor" strokeWidth="16" />
      <polyline points="206,480 206,210 756,210" fill="none" stroke="#0A84FF" strokeWidth="46" strokeLinecap="square" strokeLinejoin="miter" />
      <polygon points="822,210 730,156 730,264" fill="#0A84FF" />
      <polyline points="812,330 812,566" fill="none" stroke="#0A84FF" strokeWidth="46" strokeLinecap="square" strokeLinejoin="miter" />
      <polygon points="812,634 758,542 866,542" fill="#0A84FF" />
    </SvgFrame>
  );
}

export function YorksteadAppIcon({
  id,
  title,
  ...props
}: YorksteadIconProps & { id: AppIconId }) {
  const resolvedTitle = title;
  switch (id) {
    case "yorkstead-systems":
      return <YorksteadSystemsIcon title={resolvedTitle} {...props} />;
    case "estate-closeout":
      return <EstateCloseoutIcon title={resolvedTitle} {...props} />;
    case "ticketwrap":
      return <TicketWrapIcon title={resolvedTitle} {...props} />;
    case "yardpass":
      return <YardPassIcon title={resolvedTitle} {...props} />;
    case "rework-flow":
      return <ReworkFlowIcon title={resolvedTitle} {...props} />;
  }
}
