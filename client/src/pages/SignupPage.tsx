import { useState } from 'react';
import { TextField, Button, Stack, Typography, Alert, MenuItem, Divider } from '@mui/material';
import { Link } from 'react-router-dom';
import api from '../api';

export default function SignupPage() {
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [role,setRole] = useState<'researcher'|'staff'>('researcher');
  const [msg,setMsg] = useState(''); const [err,setErr]=useState('');

  const submit = async () => {
    try {
      await api.post('/api/auth/signup', { email, password, role });
      setMsg('Signed up. Please login.');
      setErr('');
    } catch (e:any) {
      setErr(e?.response?.data?.message || 'Signup failed');
    }
  };

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Sign up</Typography>
      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <TextField label="Email" value={email} onChange={e=>setEmail(e.target.value)} />
      <TextField label="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
      <TextField select label="Role (request)" value={role} onChange={e=>setRole(e.target.value as any)}>
        <MenuItem value="researcher">Researcher</MenuItem>
        <MenuItem value="staff">Staff</MenuItem>
      </TextField>

      <Button onClick={submit} variant="contained" size="large">Sign up</Button>

      <Divider sx={{ my: 1 }} />

      <Typography variant="body2" sx={{ opacity: 0.8 }}>
        Allready have an account?
        <Button
        component={Link}
        to="/login"
        variant="text"
        size="small"
        sx={{ alignSelf: 'flex-start', px: 0 }}
      >
        Login
      </Button>
      </Typography>
      
    </Stack>
  );
}
