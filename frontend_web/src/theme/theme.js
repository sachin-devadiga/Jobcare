'use client';
import { createTheme } from '@mui/material/styles';

/**
 * Apna-style design system - matches apna.co exactly.
 * Primary: Apna Green #1F8268
 * Text: Deep Ink #190A28
 * Muted: Slate #8C8594
 * Borders: #D1CED4 / #E8E7EA
 * Background: #FFFFFF / #F8FAFC
 */

const apna = {
  green: {
    900: '#134E40',
    800: '#145645',
    700: '#146857',
    600: '#1A755E',
    500: '#1F8268',
    400: '#269A8F',
    300: '#31B6A8',
    200: '#48D1C4',
    100: '#99E6DE',
    50:  '#E6F7F4',
  },
  ink: {
    900: '#190A28',
    800: '#241235',
    700: '#2F1A42',
    600: '#3A224F',
    500: '#4D3951',
    400: '#5F4770',
    300: '#71558F',
    200: '#8C8594',
    100: '#B3AEB8',
    50:  '#E8E7EA',
  },
  surface: {
    50: '#FFFFFF',
    100: '#FAFAFC',
    200: '#F5F5F7',
    300: '#F0F0F2',
  },
  border: '#E8E7EA',
  borderInput: '#D1CED4',
  success: '#2BB793',
  warning: '#FFD166',
  info: '#83BDE4',
};

const commonTypography = {
  fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  h1: { fontWeight: 700, fontSize: '2rem', lineHeight: 1.2, color: apna.ink[900] },
  h2: { fontWeight: 700, fontSize: '1.75rem', lineHeight: 1.25, color: apna.ink[900] },
  h3: { fontWeight: 600, fontSize: '1.5rem', lineHeight: 1.3, color: apna.ink[900] },
  h4: { fontWeight: 600, fontSize: '1.25rem', lineHeight: 1.35, color: apna.ink[900] },
  h5: { fontWeight: 600, fontSize: '1.1rem', lineHeight: 1.4, color: apna.ink[900] },
  h6: { fontWeight: 600, fontSize: '1rem', lineHeight: 1.45, color: apna.ink[900] },
  subtitle1: { fontWeight: 500, fontSize: '1rem', lineHeight: 1.5, color: apna.ink[800] },
  subtitle2: { fontWeight: 500, fontSize: '0.875rem', lineHeight: 1.5, color: apna.ink[800] },
  body1: { fontSize: '1rem', lineHeight: 1.6, color: apna.ink[900] },
  body2: { fontSize: '0.875rem', lineHeight: 1.6, color: apna.ink[200] },
  button: { fontWeight: 600, fontSize: '0.875rem', textTransform: 'none' },
  caption: { fontSize: '0.75rem', lineHeight: 1.5, color: apna.ink[200] },
  overline: { fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: apna.ink[200] },
};

const commonComponents = {
  MuiCssBaseline: {
    styleOverrides: {
      body: { scrollbarWidth: 'thin', backgroundColor: '#FFFFFF' },
      '*::-webkit-scrollbar': { width: '6px', height: '6px' },
      '*::-webkit-scrollbar-track': { background: 'transparent' },
      '*::-webkit-scrollbar-thumb': { background: 'rgba(31,130,104,0.2)', borderRadius: '4px' },
    },
  },
  MuiButton: {
    styleOverrides: {
      root: {
        borderRadius: 8,
        padding: '10px 24px',
        minHeight: 42,
        transition: 'all 0.2s ease-in-out',
        fontWeight: 600,
      },
      contained: {
        backgroundColor: apna.green[500],
        color: '#FFFFFF',
        boxShadow: 'none',
        '&:hover': { backgroundColor: '#1a6b56', boxShadow: 'none' },
      },
      outlined: {
        borderColor: apna.green[500],
        color: apna.green[500],
        '&:hover': { borderColor: '#1a6b56', backgroundColor: 'rgba(31,130,104,0.04)' },
      },
      text: { color: apna.green[500], '&:hover': { backgroundColor: 'rgba(31,130,104,0.04)' } },
      sizeSmall: { padding: '6px 16px', fontSize: '0.8125rem', minHeight: 34 },
      sizeLarge: { padding: '14px 32px', fontSize: '1rem', minHeight: 52 },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        borderRadius: 12,
        border: `1px solid ${apna.border}`,
        boxShadow: '0 1px 3px rgba(25,10,40,0.04)',
        backgroundColor: '#FFFFFF',
        transition: 'all 0.2s ease-in-out',
        '&:hover': { boxShadow: '0 4px 16px rgba(25,10,40,0.08)' },
      },
    },
  },
  MuiPaper: {
    styleOverrides: {
      root: { borderRadius: 12, backgroundColor: '#FFFFFF' },
      elevation1: { boxShadow: '0 1px 3px rgba(25,10,40,0.06)' },
      elevation2: { boxShadow: '0 4px 8px rgba(25,10,40,0.06)' },
      elevation3: { boxShadow: '0 8px 24px rgba(25,10,40,0.08)' },
    },
  },
  MuiTextField: {
    styleOverrides: {
      root: {
        '& .MuiOutlinedInput-root': {
          borderRadius: 8,
          fontSize: '0.875rem',
          '& fieldset': { borderColor: apna.borderInput },
          '&:hover fieldset': { borderColor: apna.green[500] },
          '&.Mui-focused fieldset': { borderColor: apna.green[500], borderWidth: 1 },
        },
        '& .MuiInputLabel-root': { fontSize: '0.875rem', color: apna.ink[200] },
        '& .MuiInputLabel-root.Mui-focused': { color: apna.green[500] },
        '& .MuiFormHelperText-root': { marginLeft: 0 },
      },
    },
  },
  MuiSelect: {
    styleOverrides: {
      root: { borderRadius: 8 },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: { borderRadius: 6, fontWeight: 500, fontSize: '0.8125rem' },
      filled: { '&:hover': { filter: 'brightness(0.97)' } },
    },
  },
  MuiTableHead: {
    styleOverrides: {
      root: {
        '& .MuiTableCell-head': {
          fontWeight: 600,
          backgroundColor: apna.surface[200],
          color: apna.ink[200],
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          borderBottom: `1px solid ${apna.border}`,
        },
      },
    },
  },
  MuiTableCell: {
    styleOverrides: {
      root: { padding: '12px 14px', borderBottomColor: apna.border, color: apna.ink[900] },
    },
  },
  MuiTableRow: {
    styleOverrides: {
      root: { transition: 'background 0.2s', '&:hover': { backgroundColor: apna.surface[200] } },
    },
  },
  MuiTab: {
    styleOverrides: {
      root: { borderRadius: 8, minHeight: 40, fontWeight: 500, textTransform: 'none' },
    },
  },
  MuiTabs: {
    styleOverrides: {
      indicator: { borderRadius: 4, height: 3, backgroundColor: apna.green[500] },
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: { borderRadius: 16, padding: 8 },
    },
  },
  MuiAlert: {
    styleOverrides: {
      root: { borderRadius: 8 },
      standardSuccess: { backgroundColor: '#E6F7F4', color: apna.green[700] },
      standardError: { backgroundColor: '#FBECED', color: '#8F1D22' },
      standardWarning: { backgroundColor: '#FFF8E6', color: '#8A6D1A' },
      standardInfo: { backgroundColor: '#F0F7FC', color: '#2D6A9A' },
    },
  },
  MuiAvatar: {
    styleOverrides: {
      root: { fontWeight: 600, fontSize: '0.875rem', backgroundColor: apna.green[500], color: '#FFFFFF' },
    },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: { borderRadius: 8, padding: '8px 12px', fontSize: '0.75rem', backgroundColor: apna.ink[900], color: '#FFFFFF' },
    },
  },
  MuiMenu: {
    styleOverrides: {
      paper: { borderRadius: 12, border: `1px solid ${apna.border}`, boxShadow: '0 4px 16px rgba(25,10,40,0.1)' },
    },
  },
  MuiListItemButton: {
    styleOverrides: {
      root: { borderRadius: 8, margin: '2px 4px', transition: 'all 0.2s' },
    },
  },
  MuiSwitch: {
    styleOverrides: {
      root: { width: 44, height: 24, padding: 0, '& .MuiSwitch-switchBase': { padding: 0, margin: 2, transitionDuration: '300ms', '&.Mui-checked': { color: apna.green[500] } } },
      thumb: { width: 20, height: 20, boxShadow: '0 2px 4px rgba(25,10,40,0.15)' },
      track: { borderRadius: 12, opacity: 0.3, backgroundColor: apna.ink[200] },
    },
  },
  MuiLinearProgress: {
    styleOverrides: {
      root: { borderRadius: 4, backgroundColor: apna.ink[50] },
      bar: { borderRadius: 4, backgroundColor: apna.green[500] },
    },
  },
  MuiSkeleton: {
    styleOverrides: {
      root: { backgroundColor: 'rgba(140,133,148,0.12)' },
    },
  },
};

const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: apna.green[500],
      light: apna.green[400],
      dark: '#1a6b56',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: apna.ink[500],
      light: apna.ink[400],
      dark: apna.ink[600],
      contrastText: '#FFFFFF',
    },
    error: { main: '#E5484D', light: '#F87171', dark: '#C93A3F' },
    warning: { main: '#E8B94A', light: apna.warning, dark: '#B8892E' },
    info: { main: '#83BDE4', light: '#A9D3EC', dark: '#5A94C4' },
    success: { main: apna.success, light: '#45D1A5', dark: '#1F9A78' },
    background: { default: '#FFFFFF', paper: '#FFFFFF' },
    text: { primary: apna.ink[900], secondary: apna.ink[200], disabled: apna.ink[100] },
    divider: apna.border,
    action: {
      active: apna.green[500],
      hover: 'rgba(31,130,104,0.04)',
      selected: 'rgba(31,130,104,0.08)',
      disabled: 'rgba(25,10,40,0.26)',
    },
  },
  typography: commonTypography,
  shape: { borderRadius: 8 },
  components: { ...commonComponents },
});

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: apna.green[300],
      light: apna.green[200],
      dark: apna.green[400],
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: apna.ink[300],
      light: apna.ink[200],
      dark: apna.ink[400],
      contrastText: '#FFFFFF',
    },
    error: { main: '#F87171', light: '#FECACA', dark: '#DC2626' },
    warning: { main: '#FFD166', light: '#FCE7A8', dark: '#D97706' },
    info: { main: '#83BDE4', light: '#A9D3EC', dark: '#2563EB' },
    success: { main: apna.success, light: '#45D1A5', dark: '#059669' },
    background: { default: '#0F0B18', paper: '#191225' },
    text: { primary: '#F2EEF4', secondary: apna.ink[100], disabled: apna.ink[200] },
    divider: 'rgba(232,231,234,0.12)',
    action: {
      active: apna.green[300],
      hover: 'rgba(255,255,255,0.04)',
      selected: 'rgba(255,255,255,0.08)',
      disabled: 'rgba(255,255,255,0.3)',
    },
  },
  typography: commonTypography,
  shape: { borderRadius: 8 },
  components: {
    ...commonComponents,
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: '#191225',
          borderColor: 'rgba(232,231,234,0.12)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundColor: '#191225' },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-head': { backgroundColor: 'rgba(255,255,255,0.03)' },
        },
      },
    },
  },
});

export const gradients = {
  primary: `linear-gradient(135deg, ${apna.green[500]} 0%, ${apna.green[400]} 100%)`,
  secondary: `linear-gradient(135deg, ${apna.ink[500]} 0%, ${apna.ink[400]} 100%)`,
  brand: `linear-gradient(135deg, ${apna.green[500]} 0%, ${apna.green[400]} 100%)`,
  dark: `linear-gradient(135deg, ${apna.ink[900]} 0%, ${apna.ink[700]} 100%)`,
  success: `linear-gradient(135deg, ${apna.success} 0%, #45D1A5 100%)`,
  warning: `linear-gradient(135deg, ${apna.warning} 0%, #FCE7A8 100%)`,
  info: `linear-gradient(135deg, ${apna.info} 0%, #A9D3EC 100%)`,
};

export { lightTheme, darkTheme };
export const apnaColors = apna;
