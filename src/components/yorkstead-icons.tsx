import type { SVGProps } from "react";
import { APP_ICON_META, type AppIconId } from "@/theme/icon-definitions";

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
      viewBox="0 0 1024 1024"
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
      <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
      <line x1="512" y1="528" x2="248" y2="264" stroke="#F7F6F0" strokeWidth="88" strokeLinecap="round" />
      <line x1="512" y1="528" x2="512" y2="792" stroke="#F7F6F0" strokeWidth="88" strokeLinecap="round" />
      <line x1="512" y1="528" x2="776" y2="264" stroke="#0A84FF" strokeWidth="88" strokeLinecap="round" />
      <circle cx="512" cy="528" r="70" fill="#0A84FF" />
      <circle cx="512" cy="528" r="14" fill="#F7F6F0" />
    </SvgFrame>
  );
}

export function EstateCloseoutIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
      <polyline points="172,380 512,172 852,380" fill="none" stroke="#F7F6F0" strokeWidth="54" strokeLinecap="square" strokeLinejoin="miter" />
      <polygon points="272,396 604,396 716,508 716,836 272,836" fill="none" stroke="#F7F6F0" strokeWidth="48" strokeLinejoin="miter" />
      <polygon points="604,396 604,508 716,508" fill="#0A84FF" />
      <line x1="350" y1="536" x2="554" y2="536" stroke="#F7F6F0" strokeWidth="42" strokeLinecap="square" />
      <line x1="350" y1="628" x2="616" y2="628" stroke="#F7F6F0" strokeWidth="42" strokeLinecap="square" />
      <line x1="350" y1="720" x2="512" y2="720" stroke="#F7F6F0" strokeWidth="42" strokeLinecap="square" />
      <circle cx="724" cy="738" r="130" fill="#11161D" />
      <circle cx="724" cy="738" r="104" fill="#16A34A" />
      <polyline points="676,740 712,776 776,700" fill="none" stroke="#F7F6F0" strokeWidth="42" strokeLinecap="square" strokeLinejoin="miter" />
    </SvgFrame>
  );
}

export function TicketWrapIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
      <path d="M 204 196 H 756 V 476 A 50 50 0 0 0 756 576 V 816 H 204 V 576 A 50 50 0 0 0 204 476 Z" fill="none" stroke="#F7F6F0" strokeWidth="50" strokeLinejoin="miter" />
      <line x1="308" y1="318" x2="650" y2="318" stroke="#F7F6F0" strokeWidth="44" strokeLinecap="square" />
      <line x1="308" y1="412" x2="556" y2="412" stroke="#F7F6F0" strokeWidth="44" strokeLinecap="square" />
      <line x1="286" y1="526" x2="674" y2="526" stroke="#F7F6F0" strokeWidth="24" strokeDasharray="34 38" strokeLinecap="butt" />
      <rect x="308" y="636" width="264" height="54" fill="#0A84FF" />
      <circle cx="724" cy="738" r="130" fill="#11161D" />
      <circle cx="724" cy="738" r="104" fill="#16A34A" />
      <polyline points="676,740 712,776 776,700" fill="none" stroke="#F7F6F0" strokeWidth="42" strokeLinecap="square" strokeLinejoin="miter" />
    </SvgFrame>
  );
}

export function YardPassIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
      <rect x="196" y="388" width="60" height="444" fill="#F7F6F0" />
      <rect x="320" y="476" width="508" height="344" fill="none" stroke="#F7F6F0" strokeWidth="48" strokeLinejoin="miter" />
      <rect x="392" y="562" width="364" height="60" fill="#0A84FF" />
      <line x1="392" y1="700" x2="584" y2="700" stroke="#F7F6F0" strokeWidth="44" strokeLinecap="square" />
      <polygon points="306,326 394,304 364,374 276,396" fill="#F7F6F0" />
      <polygon points="448,292 536,270 506,340 418,362" fill="#F7F6F0" />
      <polygon points="590,256 678,234 648,304 560,326" fill="#F7F6F0" />
      <polygon points="732,222 820,200 790,270 702,292" fill="#F7F6F0" />
      <circle cx="226" cy="364" r="80" fill="#11161D" />
      <circle cx="226" cy="364" r="58" fill="#FDE68A" />
      <circle cx="226" cy="364" r="20" fill="#11161D" />
    </SvgFrame>
  );
}

export function ReworkFlowIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
      <rect x="208" y="736" width="608" height="40" fill="#F7F6F0" />
      <rect x="224" y="776" width="80" height="50" fill="#F7F6F0" />
      <rect x="472" y="776" width="80" height="50" fill="#F7F6F0" />
      <rect x="720" y="776" width="80" height="50" fill="#F7F6F0" />
      <rect x="284" y="532" width="456" height="190" fill="none" stroke="#F7F6F0" strokeWidth="46" strokeLinejoin="miter" />
      <rect x="360" y="340" width="304" height="180" fill="none" stroke="#F7F6F0" strokeWidth="46" strokeLinejoin="miter" />
      <rect x="524" y="390" width="88" height="60" fill="#FDE68A" />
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
  const resolvedTitle = title ?? APP_ICON_META[id].name;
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
