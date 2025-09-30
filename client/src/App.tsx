// client/src/App.tsx
import { BrowserRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import {
  AppBar, Toolbar, Typography, Tabs, Tab, Box, Container, CssBaseline
} from '@mui/material';
import BloodtypeIcon from '@mui/icons-material/Bloodtype';
import theme from './theme';

import IntakePage from './pages/IntakePage';
import IssuePage from './pages/IssuePage';
import EmergencyPage from './pages/EmergencyPage';
import ExportsPage from './pages/ExportsPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import { useState, type JSX } from 'react';
import {
  Avatar, IconButton, Tooltip, Menu, MenuItem, Divider,
  ListItemIcon, ListItemText
} from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';

/* ---------------- Fixed shell sizing (match your PS script) ---------------- */
const APP_WIDTH = 500;
const APP_HEIGHT = 600;

/* ---------------- Auth helpers ---------------- */
function useAuth() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const role = typeof window !== 'undefined' ? localStorage.getItem('role') : null; // 'admin' | 'staff' | 'researcher'
  return { token, role };
}

function RequireAuth({ children }: { children: JSX.Element }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function RequireRole({ roles, children }: { roles: string[]; children: JSX.Element }) {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (!role || !roles.includes(role)) return <Navigate to="/" replace />;
  return children;
}

function UserMenu() {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const role  = typeof window !== 'undefined' ? localStorage.getItem('role')  ?? '' : '';
  const email = typeof window !== 'undefined' ? localStorage.getItem('email') ?? '' : '';

  if (!token) return null;

  const initial = (email || role || 'U').charAt(0).toUpperCase();

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  return (
    <>
      <Tooltip title={email ? `${email} (${role})` : `Signed in (${role})`}>
        <IconButton
          size="small"
          onClick={(e) => setAnchorEl(e.currentTarget)}
          sx={{ ml: 1 }}
        >
          <Avatar sx={{ width: 32, height: 32 }}>{initial}</Avatar>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem disabled>
          <ListItemText primary={email || 'Logged in'} secondary={role || undefined} />
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Logout
        </MenuItem>
      </Menu>
    </>
  );
}

/* ---------------- App shell ---------------- */
function FixedShell({ children }: { children: React.ReactNode }) {
  const APPBAR = 56;

  return (
    <Box sx={{ height: '100vh', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="static" elevation={0}>
        <Toolbar sx={{ minHeight: APPBAR, gap: 1 }}>
          <BloodtypeIcon sx={{ mr: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>BECS</Typography>
          <Box sx={{ ml: 4, flex: 1 }}>
            <NavTabs />
          </Box>
          <UserMenu /> {/* nice avatar menu with Logout */}
        </Toolbar>
      </AppBar>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          py: 2,
          px: 2,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            width: APP_WIDTH,
            height: APP_HEIGHT - APPBAR,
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

/* ---------------- Top navigation tabs ---------------- */
function NavTabs() {
  const loc = useLocation();
  const { role } = useAuth();

  const current =
    loc.pathname.startsWith('/issue') ? '/issue' :
    loc.pathname.startsWith('/emergency') ? '/emergency' :
    loc.pathname.startsWith('/exports') ? '/exports' :
    loc.pathname.startsWith('/login') ? '/login' :
    loc.pathname.startsWith('/signup') ? '/signup' :
    '/';

  // Access rules:
  const canStaff = role === 'staff' || role === 'admin';
  const canAdmin = role === 'admin';

  return (
    <Tabs value={current} textColor="inherit" indicatorColor="secondary" sx={{ ml: 4 }}>
      <Tab label="Intake"        value="/"          component={Link} to="/"          disabled={!canStaff} />
      <Tab label="Routine Issue" value="/issue"     component={Link} to="/issue"     disabled={!canStaff} />
      <Tab label="Emergency"     value="/emergency" component={Link} to="/emergency" disabled={!canStaff} />
      <Tab label="Exports"       value="/exports"   component={Link} to="/exports"   disabled={!canAdmin} />
    </Tabs>
  );
}


/* ---------------- App root ---------------- */
export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <FixedShell>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            {/* Protected: staff/admin */}
            <Route
              path="/"
              element={
                <RequireRole roles={['staff','admin']}>
                  <IntakePage />
                </RequireRole>
              }
            />
            <Route
              path="/issue"
              element={
                <RequireRole roles={['staff','admin']}>
                  <IssuePage />
                </RequireRole>
              }
            />
            <Route
              path="/emergency"
              element={
                <RequireRole roles={['staff','admin']}>
                  <EmergencyPage />
                </RequireRole>
              }
            />

            {/* Admin only */}
            <Route
              path="/exports"
              element={
                <RequireRole roles={['admin']}>
                  <ExportsPage />
                </RequireRole>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<RequireAuth><Navigate to="/" replace /></RequireAuth>} />
          </Routes>
        </FixedShell>
      </BrowserRouter>
    </ThemeProvider>
  );
}
