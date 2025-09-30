import { useState } from 'react';
import { TextField, Button, Stack, Typography, Alert, Divider } from '@mui/material';
import { Link } from 'react-router-dom';
import api from '../api';

export default function LoginPage() {
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [err,setErr] = useState('');

  const submit = async () => {
    try {
      const { data } = await api.post('/api/auth/login', { email, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.user.role);
      window.location.href = '/';
    } catch (e:any) {
      setErr(e?.response?.data?.message || 'Login failed');
    }
  };

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Login</Typography>
      {err && <Alert severity="error">{err}</Alert>}

      <TextField label="Email" value={email} onChange={e=>setEmail(e.target.value)} />
      <TextField label="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />

      <Button onClick={submit} variant="contained" size="large">Login</Button>

      <Divider sx={{ my: 1 }} />

      <Typography variant="body2" sx={{ opacity: 0.8 }}>
        Dont you have an account?
        <Button
        component={Link}
        to="/signup"
        variant="text"
        size="small"
        sx={{ alignSelf: 'flex-start', px: 0 }}
      >
        Sign up
      </Button>
      </Typography>
      
    </Stack>
  );
}
