import { forwardRef } from 'react';
import {
  SoapBubbleButton,
  SoapBubbleIconButton,
  type SoapBubbleButtonProps,
  type SoapBubbleIconButtonProps,
  type SoapBubbleMaterialProps,
} from '../soap-bubble';

export type AppButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'nav'
  | 'nav-active'
  | 'brand'
  | 'segment'
  | 'segment-active'
  | 'segment-indigo'
  | 'danger';

export type AppButtonSize = 'xs' | 'sm' | 'md' | 'nav' | 'brand';

export interface AppButtonProps extends Omit<SoapBubbleButtonProps, 'size'> {
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  fullWidth?: boolean;
  alignStart?: boolean;
}

const VARIANT_MATERIALS: Record<AppButtonVariant, SoapBubbleMaterialProps> = {
  primary: {
    tint: 'rgba(56, 189, 248, 0.24)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(224, 242, 254, 0.54)',
    soapShadeColor: 'rgba(12, 74, 110, 0.44)',
    iridescence: 0.85,
    oilOpacity: 0.46,
    reflectivity: 0.78,
    dispersion: 0.42,
    mirage: 0.32,
    glass: 0.88,
    bevel: 8,
    windowLight: true,
    windowIntensity: 0.42,
    bottomShade: true,
    radius: 12,
  },
  secondary: {
    tint: 'rgba(15, 35, 85, 0.34)',
    soapColor: '#60a5fa',
    soapHighlightColor: 'rgba(186, 230, 253, 0.38)',
    soapShadeColor: 'rgba(15, 23, 42, 0.48)',
    iridescence: 0.62,
    oilOpacity: 0.34,
    reflectivity: 0.62,
    dispersion: 0.32,
    mirage: 0.24,
    glass: 0.84,
    bevel: 7,
    radius: 12,
  },
  ghost: {
    tint: 'rgba(255, 255, 255, 0.03)',
    soapColor: '#93c5fd',
    soapHighlightColor: 'rgba(186, 230, 253, 0.28)',
    soapShadeColor: 'rgba(15, 23, 42, 0.3)',
    iridescence: 0.42,
    oilOpacity: 0.2,
    reflectivity: 0.48,
    dispersion: 0.22,
    mirage: 0.18,
    glass: 0.78,
    bevel: 6,
    radius: 10,
  },
  nav: {
    tint: 'rgba(15, 35, 85, 0.16)',
    soapColor: '#60a5fa',
    soapHighlightColor: 'rgba(186, 230, 253, 0.3)',
    soapShadeColor: 'rgba(9, 21, 52, 0.34)',
    iridescence: 0.45,
    oilOpacity: 0.22,
    reflectivity: 0.5,
    dispersion: 0.24,
    mirage: 0.18,
    glass: 0.78,
    bevel: 6,
    radius: 12,
  },
  'nav-active': {
    tint: 'rgba(56, 189, 248, 0.24)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(224, 242, 254, 0.52)',
    soapShadeColor: 'rgba(14, 116, 144, 0.42)',
    iridescence: 0.82,
    oilOpacity: 0.44,
    reflectivity: 0.76,
    dispersion: 0.4,
    mirage: 0.3,
    glass: 0.88,
    bevel: 8,
    windowLight: true,
    windowIntensity: 0.4,
    bottomShade: true,
    radius: 12,
  },
  brand: {
    tint: 'rgba(13, 33, 82, 0.28)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(186, 230, 253, 0.42)',
    soapShadeColor: 'rgba(15, 23, 42, 0.42)',
    iridescence: 0.68,
    oilOpacity: 0.36,
    reflectivity: 0.65,
    dispersion: 0.34,
    mirage: 0.25,
    glass: 0.84,
    bevel: 7,
    radius: 14,
  },
  segment: {
    tint: 'rgba(255, 255, 255, 0.02)',
    soapColor: '#93c5fd',
    soapHighlightColor: 'rgba(186, 230, 253, 0.22)',
    soapShadeColor: 'rgba(15, 23, 42, 0.26)',
    iridescence: 0.35,
    oilOpacity: 0.16,
    reflectivity: 0.42,
    dispersion: 0.18,
    mirage: 0.15,
    glass: 0.72,
    bevel: 5,
    radius: 8,
  },
  'segment-active': {
    tint: 'rgba(56, 189, 248, 0.25)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(224, 242, 254, 0.5)',
    soapShadeColor: 'rgba(14, 116, 144, 0.42)',
    iridescence: 0.8,
    oilOpacity: 0.42,
    reflectivity: 0.74,
    dispersion: 0.38,
    mirage: 0.28,
    glass: 0.86,
    bevel: 7,
    windowLight: true,
    windowIntensity: 0.36,
    radius: 8,
  },
  'segment-indigo': {
    tint: 'rgba(129, 140, 248, 0.28)',
    soapColor: '#818cf8',
    soapHighlightColor: 'rgba(224, 231, 255, 0.5)',
    soapShadeColor: 'rgba(49, 46, 129, 0.45)',
    iridescence: 0.82,
    oilOpacity: 0.42,
    reflectivity: 0.74,
    dispersion: 0.38,
    mirage: 0.28,
    glass: 0.86,
    bevel: 7,
    windowLight: true,
    windowIntensity: 0.36,
    radius: 8,
  },
  danger: {
    tint: 'rgba(244, 63, 94, 0.16)',
    soapColor: '#fb7185',
    soapHighlightColor: 'rgba(254, 205, 211, 0.44)',
    soapShadeColor: 'rgba(136, 19, 55, 0.42)',
    iridescence: 0.65,
    oilOpacity: 0.36,
    reflectivity: 0.64,
    dispersion: 0.3,
    mirage: 0.24,
    glass: 0.84,
    bevel: 7,
    radius: 12,
  },
};

const VARIANT_TEXT_CLASSES: Record<AppButtonVariant, string> = {
  primary: 'text-white font-semibold',
  secondary: 'text-blue-50 font-medium hover:text-white',
  ghost: 'text-sky-200 hover:text-white font-medium',
  nav: 'text-blue-100/85 hover:text-white font-medium',
  'nav-active': 'text-white font-semibold',
  brand: 'text-white font-semibold',
  segment: 'text-blue-100/80 hover:text-white font-medium',
  'segment-active': 'text-white font-semibold',
  'segment-indigo': 'text-white font-semibold',
  danger: 'text-rose-200 hover:text-white font-medium',
};

const SIZE_CLASSES: Record<AppButtonSize, string> = {
  xs: 'maloxie-btn-xs',
  sm: 'maloxie-btn-sm',
  md: 'maloxie-btn-md',
  nav: 'maloxie-btn-nav maloxie-btn-start',
  brand: 'maloxie-btn-brand maloxie-btn-start',
};

export const AppButton = forwardRef<HTMLButtonElement, AppButtonProps>(function AppButton(
  {
    variant = 'secondary',
    size = 'md',
    fullWidth = false,
    alignStart = false,
    className = '',
    ...props
  },
  ref,
) {
  const mat = VARIANT_MATERIALS[variant];
  const sizeClass = SIZE_CLASSES[size];
  const textClass = VARIANT_TEXT_CLASSES[variant];

  return (
    <SoapBubbleButton
      ref={ref}
      {...mat}
      {...props}
      className={`${sizeClass} ${fullWidth ? 'maloxie-btn-full' : ''} ${
        alignStart ? 'maloxie-btn-start' : ''
      } ${textClass} whitespace-nowrap transition-colors ${className}`.trim()}
    />
  );
});

export type AppIconVariant = 'default' | 'active' | 'danger';

export interface AppIconButtonProps extends SoapBubbleIconButtonProps {
  variant?: AppIconVariant;
  iconSize?: 'sm' | 'md';
}

const ICON_MATERIALS: Record<AppIconVariant, SoapBubbleMaterialProps> = {
  default: {
    tint: 'rgba(15, 35, 85, 0.26)',
    soapColor: '#60a5fa',
    soapHighlightColor: 'rgba(186, 230, 253, 0.4)',
    soapShadeColor: 'rgba(15, 23, 42, 0.4)',
    iridescence: 0.6,
    oilOpacity: 0.32,
    reflectivity: 0.6,
    dispersion: 0.3,
    mirage: 0.22,
    glass: 0.82,
    bevel: 6,
  },
  active: {
    tint: 'rgba(56, 189, 248, 0.25)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(224, 242, 254, 0.52)',
    soapShadeColor: 'rgba(14, 116, 144, 0.42)',
    iridescence: 0.82,
    oilOpacity: 0.44,
    reflectivity: 0.74,
    dispersion: 0.38,
    mirage: 0.28,
    glass: 0.86,
    bevel: 7,
  },
  danger: {
    tint: 'rgba(244, 63, 94, 0.12)',
    soapColor: '#fb7185',
    soapHighlightColor: 'rgba(254, 205, 211, 0.36)',
    soapShadeColor: 'rgba(136, 19, 55, 0.36)',
    iridescence: 0.52,
    oilOpacity: 0.28,
    reflectivity: 0.56,
    dispersion: 0.25,
    mirage: 0.2,
    glass: 0.8,
    bevel: 6,
  },
};

const ICON_TEXT_CLASSES: Record<AppIconVariant, string> = {
  default: 'text-blue-100/85 hover:text-white',
  active: 'text-sky-200 hover:text-white',
  danger: 'text-blue-200/75 hover:text-rose-300',
};

export const AppIconButton = forwardRef<HTMLButtonElement, AppIconButtonProps>(
  function AppIconButton({ variant = 'default', iconSize = 'sm', className = '', ...props }, ref) {
    const mat = ICON_MATERIALS[variant];
    const sizeClass = iconSize === 'sm' ? 'maloxie-icon-sm' : 'maloxie-icon-md';
    const textClass = ICON_TEXT_CLASSES[variant];

    return (
      <SoapBubbleIconButton
        ref={ref}
        {...mat}
        {...props}
        className={`${sizeClass} ${textClass} shrink-0 transition-colors ${className}`.trim()}
      />
    );
  },
);
