import { Rp, Svg, type IconProps } from "@/components/svg";

// Ikon fitur, satu gaya dengan ikon jenis transaksi: garis 1,8 dengan ujung bulat pada kanvas 24x24.

export const GoalIcon = (p: IconProps) => (
  <Svg strokeWidth="1.8" {...p}>
    <path d="M12.500 3.200A9 9 0 1 0 20.800 11.500" />
    <path d="M12 7.600a4.500 4.500 0 1 0 4.400 4.900" />
    <path d="M12 12l5.200-5.200M17.200 6.800V4l2.300-2.300.6 2.200 2.200.6L20 6.800Z" />
  </Svg>
);

export const ScoreIcon = (p: IconProps) => (
  <Svg strokeWidth="1.8" {...p}>
    <path d="M5.300 19A9.200 9.200 0 1 1 18.700 19" />
    <path d="M12.900 12.100l3.600-3.700" />
    <circle cx="12" cy="13" r="1.400" />
    <path d="M9 19h6" />
  </Svg>
);

export const ReportIcon = (p: IconProps) => (
  <Svg strokeWidth="1.8" {...p}>
    <path d="M13.500 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.500Z" />
    <path d="M13.500 3v3.500a2 2 0 0 0 2 2H19" />
    <path d="M9 17.300v-2.500M12 17.300v-5M15 17.300v-3.500" />
  </Svg>
);

export const ImportIcon = (p: IconProps) => (
  <Svg strokeWidth="1.8" {...p}>
    <path d="M12.500 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7.500" />
    <path d="M21 3l-7 7M14 5.500V10h4.500" />
    <path d="M8.500 14h7M8.500 17.300h4.500" />
  </Svg>
);

export const CheckupIcon = (p: IconProps) => (
  <Svg strokeWidth="1.8" {...p}>
    <path d="M8.500 4.500H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6.500a2 2 0 0 0-2-2h-1.500" />
    <rect x="8.500" y="2.800" width="7" height="3.500" rx="1.200" />
    <path d="M7.800 13.700h1.900l1.500-3.200 2 5.700 1.400-2.500h1.600" />
  </Svg>
);

export const ConsultIcon = (p: IconProps) => (
  <Svg strokeWidth="1.8" {...p}>
    <path d="M20.500 11.200c0 4.300-3.800 7.700-8.500 7.700-1.200 0-2.400-.2-3.400-.6L4 20l1.200-3.700a7.300 7.300 0 0 1-1.700-5.100C3.500 6.900 7.300 3.500 12 3.500s8.500 3.400 8.500 7.700Z" />
    <Rp x={12} y={14} size={7.500} />
  </Svg>
);
