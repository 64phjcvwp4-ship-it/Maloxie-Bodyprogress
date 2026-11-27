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
    tint: 'rgba(56, 189, 248, 0.36)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(224, 242, 254, 0.92)',
    soapShadeColor: 'rgba(12, 74, 110, 0.58)',
    iridescence: 1.85,
    oilOpacity: 0.92,
    reflectivity: 1.45,
    glass: 0.96,
    bevel: 12,
    windowLight: true,
    windowIntensity: 0.95,
    bottomShade: true,
    radius: 12,
  },
  secondary: {
    tint: 'rgba(15, 35, 85, 0.48)',
    soapColor: '#60a5fa',
    soapHighlightColor: 'rgba(186, 230, 253, 0.72)',
    soapShadeColor: 'rgba(15, 23, 42, 0.62)',
    iridescence: 1.55,
    oilOpacity: 0.85,
    reflectivity: 1.3,
    glass: 0.92,
    bevel: 11,
    radius: 12,
  },
  ghost: {
    tint: 'rgba(255, 255, 255, 0.04)',
    soapColor: '#93c5fd',
    soapHighlightColor: 'rgba(186, 230, 253, 0.6)',
    soapShadeColor: 'rgba(15, 23, 42, 0.4)',
    iridescence: 1.25,
    oilOpacity: 0.65,
    reflectivity: 1.05,
    glass: 0.86,
    bevel: 9,
    radius: 10,
  },
  nav: {
    tint: 'rgba(15, 35, 85, 0.24)',
    soapColor: '#60a5fa',
    soapHighlightColor: 'rgba(186, 230, 253, 0.55)',
    soapShadeColor: 'rgba(9, 21, 52, 0.45)',
    iridescence: 1.2,
    oilOpacity: 0.55,
    reflectivity: 1.0,
    glass: 0.85,
    bevel: 10,
    radius: 12,
  },
  'nav-active': {
    tint: 'rgba(56, 189, 248, 0.36)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(224, 242, 254, 0.9)',
    soapShadeColor: 'rgba(14, 116, 144, 0.55)',
    iridescence: 1.85,
    oilOpacity: 0.92,
    reflectivity: 1.45,
    glass: 0.95,
    bevel: 12,
    windowLight: true,
    windowIntensity: 0.9,
    bottomShade: true,
    radius: 12,
  },
  brand: {
    tint: 'rgba(13, 33, 82, 0.38)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(186, 230, 253, 0.75)',
    soapShadeColor: 'rgba(15, 23, 42, 0.55)',
    iridescence: 1.65,
    oilOpacity: 0.85,
    reflectivity: 1.3,
    glass: 0.92,
    bevel: 10,
    radius: 14,
  },
  segment: {
    tint: 'rgba(255, 255, 255, 0.03)',
    soapColor: '#93c5fd',
    soapHighlightColor: 'rgba(186, 230, 253, 0.45)',
    soapShadeColor: 'rgba(15, 23, 42, 0.35)',
    iridescence: 1.05,
    oilOpacity: 0.45,
    reflectivity: 0.85,
    glass: 0.8,
    bevel: 8,
    radius: 8,
  },
  'segment-active': {
    tint: 'rgba(56, 189, 248, 0.38)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(224, 242, 254, 0.9)',
    soapShadeColor: 'rgba(14, 116, 144, 0.55)',
    iridescence: 1.85,
    oilOpacity: 0.92,
    reflectivity: 1.4,
    glass: 0.95,
    bevel: 9,
    windowLight: true,
    windowIntensity: 0.85,
    radius: 8,
  },
  'segment-indigo': {
    tint: 'rgba(129, 140, 248, 0.42)',
    soapColor: '#818cf8',
    soapHighlightColor: 'rgba(224, 231, 255, 0.9)',
    soapShadeColor: 'rgba(49, 46, 129, 0.6)',
    iridescence: 1.9,
    oilOpacity: 0.92,
    reflectivity: 1.4,
    glass: 0.95,
    bevel: 9,
    windowLight: true,
    windowIntensity: 0.85,
    radius: 8,
  },
  danger: {
    tint: 'rgba(244, 63, 94, 0.24)',
    soapColor: '#fb7185',
    soapHighlightColor: 'rgba(254, 205, 211, 0.78)',
    soapShadeColor: 'rgba(136, 19, 55, 0.55)',
    iridescence: 1.6,
    oilOpacity: 0.82,
    reflectivity: 1.25,
    glass: 0.92,
    bevel: 11,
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
    tint: 'rgba(15, 35, 85, 0.36)',
    soapColor: '#60a5fa',
    soapHighlightColor: 'rgba(186, 230, 253, 0.72)',
    soapShadeColor: 'rgba(15, 23, 42, 0.5)',
    iridescence: 1.5,
    oilOpacity: 0.75,
    reflectivity: 1.25,
    glass: 0.9,
    bevel: 9,
  },
  active: {
    tint: 'rgba(56, 189, 248, 0.38)',
    soapColor: '#38bdf8',
    soapHighlightColor: 'rgba(224, 242, 254, 0.9)',
    soapShadeColor: 'rgba(14, 116, 144, 0.55)',
    iridescence: 1.85,
    oilOpacity: 0.9,
    reflectivity: 1.4,
    glass: 0.95,
    bevel: 10,
  },
  danger: {
    tint: 'rgba(244, 63, 94, 0.16)',
    soapColor: '#fb7185',
    soapHighlightColor: 'rgba(254, 205, 211, 0.65)',
    soapShadeColor: 'rgba(136, 19, 55, 0.45)',
    iridescence: 1.4,
    oilOpacity: 0.72,
    reflectivity: 1.15,
    glass: 0.88,
    bevel: 8,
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
