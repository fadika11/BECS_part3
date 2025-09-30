import type { ReactNode } from 'react';
import { AppBar, Toolbar, Typography, Box, Container } from '@mui/material';
import BloodtypeIcon from '@mui/icons-material/Bloodtype';

type Props = {
  children: ReactNode;
  /** inner content size in px; keep this consistent with your launcher window size */
  width?: number;
  heightPx?: number; // optional strict height
};

export default function Shell({ children, width = 360, heightPx }: Props) {
  const APPBAR = 56; // default MUI dense height on desktop

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      <AppBar position="static" elevation={0}>
        <Toolbar variant="regular" sx={{ minHeight: APPBAR }}>
          <BloodtypeIcon sx={{ mr: 1 }} />
          <Typography variant="h6" fontWeight={700}>BECS</Typography>
        </Toolbar>
      </AppBar>

      {/* Fixed-size content frame */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          overflow: 'hidden',
          py: 2
        }}
      >
        <Box
          sx={{
            width,
            // either strictly fix the height, or fill remainder of the viewport minus appbar
            height: heightPx ? heightPx : `calc(100vh - ${APPBAR}px)`,
            bgcolor: 'background.paper',
            borderRadius: 2,
            boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
            overflowY: 'auto',
          }}
        >
          <Container maxWidth={false} sx={{ py: 2 }}>
            {children}
          </Container>
        </Box>
      </Box>
    </Box>
  );
}
