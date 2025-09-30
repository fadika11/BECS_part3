import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#D32F2F' }, // blood red
    secondary: { main: '#5E92F3' },
    background: { default: '#fafafa', paper: '#ffffff' }
  },
  shape: { borderRadius: 14 },
  components: {
    MuiCard: {
      styleOverrides: { root: { boxShadow: '0 8px 24px rgba(0,0,0,0.06)' } }
    },
    MuiButton: {
      defaultProps: { variant: 'contained' },
      styleOverrides: { root: { textTransform: 'none', borderRadius: 12 } }
    },
    MuiTextField: {
      defaultProps: { size: 'small', fullWidth: true }
    }
  },
  typography: {
    h4: { fontWeight: 700 },
    h6: { fontWeight: 600 }
  }
});

export default theme;
