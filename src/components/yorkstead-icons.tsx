import { useId, type SVGProps } from "react";
import { APP_ICON_META, type AppIconId, type AppIconVariant } from "@/theme/icon-definitions";

export interface YorksteadIconProps extends SVGProps<SVGSVGElement> {
  size?: number;
  title?: string;
  variant?: AppIconVariant;
}

function resolveColors(variant: AppIconVariant, className?: string) {
  if (variant === "light") {
    return {
      frameClass: className ? `text-[#111520] ${className}` : "text-[#111520]",
      tapeClass: "fill-[#111520] stroke-[#111520]",
    };
  }
  if (variant === "dark") {
    return {
      frameClass: className ? `text-white ${className}` : "text-white",
      tapeClass: "fill-[#DCE2EB] stroke-[#DCE2EB]",
    };
  }
  return {
    frameClass: className
      ? `text-[#111520] dark:text-white ${className}`
      : "text-[#111520] dark:text-white",
    tapeClass: "fill-[#111520] stroke-[#111520] dark:fill-[#DCE2EB] dark:stroke-[#DCE2EB]",
  };
}

function SvgFrame({
  size = 40,
  title,
  variant = "auto",
  className,
  children,
  ...props
}: YorksteadIconProps) {
  const { frameClass } = resolveColors(variant, className);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      className={frameClass}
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
  const maskId = useId();
  return (
    <SvgFrame {...props}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
          <rect width="256" height="256" fill="#fff" />
          <circle cx="128" cy="126" r="4.5" fill="#000" />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`} strokeLinecap="round" fill="none" strokeWidth="28">
        <path d="M128 126 V222 M42 40 L128 126" stroke="currentColor" />
        <path d="M128 126 L214 40" stroke="#1A85FF" />
        <circle cx="128" cy="126" r="22" fill="#1A85FF" stroke="none" />
      </g>
    </SvgFrame>
  );
}

export function EstateCloseoutIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <g strokeLinecap="round" fill="none">
        <path d="M22 126 H80" stroke="#1A85FF" strokeWidth="8" />
        <path d="M80 126 H200" stroke="#1A85FF" strokeWidth="16" strokeLinecap="butt" />
        <g stroke="currentColor">
          <path d="M42 126 V216 M30 218 H240 M88 206 H194" strokeWidth="8" />
          <path d="M136 68.5 V216" strokeWidth="8" />
          <path d="M82 82.0 V222 M200 52.5 V222" strokeWidth="18" strokeLinecap="butt" />
          <path d="M56 92 L232 46" strokeWidth="18" strokeLinecap="round" />
        </g>
      </g>
    </SvgFrame>
  );
}

export function TicketWrapIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <g fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
        <path d="M200 74 H170 V86.3 A76 76 0 1 1 104 48 H200" />
        <rect x="200" y="34" width="18" height="54" rx="3" />
        <path d="M66 186 L56 214 M142 186 L152 214" />
        <rect x="34" y="214" width="140" height="16" rx="3" />
        <circle cx="104" cy="124" r="46" />
      </g>
      <path d="M117.0 124.0 Q137.9 126.4 123.2 160.2" stroke="#1A85FF" strokeWidth="6.5" fill="none" strokeLinecap="round" />
      <path d="M110.5 135.3 Q118.9 154.6 82.3 158.8" stroke="#1A85FF" strokeWidth="6.5" fill="none" strokeLinecap="round" />
      <path d="M97.5 135.3 Q85.0 152.2 63.0 122.6" stroke="#1A85FF" strokeWidth="6.5" fill="none" strokeLinecap="round" />
      <path d="M91.0 124.0 Q70.1 121.6 84.8 87.8" stroke="#1A85FF" strokeWidth="6.5" fill="none" strokeLinecap="round" />
      <path d="M97.5 112.7 Q89.1 93.4 125.7 89.2" stroke="#1A85FF" strokeWidth="6.5" fill="none" strokeLinecap="round" />
      <path d="M110.5 112.7 Q123.0 95.8 145.0 125.4" stroke="#1A85FF" strokeWidth="6.5" fill="none" strokeLinecap="round" />
      <circle cx="104" cy="124" r="10" fill="currentColor" />
    </SvgFrame>
  );
}

export function YardPassIcon(props: YorksteadIconProps) {
  return (
    <SvgFrame {...props}>
      <g fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
        <rect x="24" y="170" width="150" height="46" rx="23" />
        <rect x="15" y="161" width="168" height="64" rx="32" strokeWidth="5" strokeDasharray="7 7" strokeLinecap="butt" />
        <path d="M40 170 V130 H148 L158 170" />
        <path d="M62 130 V42 H138 V54 H128 L146 130" />
        <path d="M80 108 V60 H114 L126 108 Z" strokeWidth="9" />
        <path d="M90 130 L102 116 H118 L126 130" strokeWidth="9" />
        <circle cx="60" cy="150" r="7" strokeWidth="7" />
        <path d="M158 152 H184" />
      </g>
      <g fill="currentColor">
        <circle cx="54" cy="193" r="13" />
        <circle cx="99" cy="193" r="13" />
        <circle cx="144" cy="193" r="13" />
      </g>
      <path
        d="M184 146 Q184 138 192 138 H198 L238 208 Q241 216 233 216 H202 C182 216 172 200 178 178 Z"
        fill="#1A85FF"
        stroke="#1A85FF"
        strokeWidth="6"
        strokeLinejoin="round"
      />
    </SvgFrame>
  );
}

export function ReworkFlowIcon({ variant = "auto", ...props }: YorksteadIconProps) {
  const maskId = useId();
  const { tapeClass } = resolveColors(variant);
  return (
    <SvgFrame variant={variant} {...props}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
          <rect width="256" height="256" fill="#fff" />
          <path d="M148 156 L172 180 L216 128" stroke="#000" strokeWidth="44" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <path
          d="M133.7 48.5 L160.3 61.5 L82.3 99.5 V129.5 L55.7 108.5 L55.7 86.5 Z"
          className={tapeClass}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <g fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
          <path d="M108 36 L186 74 L186 178 L108 216 L30 178 L30 74 Z" />
          <path d="M30 74 L108 112 L186 74 M108 112 V216" />
        </g>
      </g>
      <path d="M148 156 L172 180 L216 128" stroke="#1A85FF" strokeWidth="24" fill="none" strokeLinecap="round" strokeLinejoin="round" />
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
