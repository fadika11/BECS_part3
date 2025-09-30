import { useState } from 'react';
import axios from 'axios';
import { TextField, MenuItem, Button, Snackbar, Alert, Typography, Stack, Box } from '@mui/material';
import SectionCard from '../components/SectionCard';

const BLOOD_TYPES = ['O-','O+','A-','A+','B-','B+','AB-','AB+'];

// Local "YYYY-MM-DD" for <input type="date">
const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

export default function IntakePage() {
  const [form, setForm] = useState({
    donorId: '',
    fullName: '',
    bloodType: 'O-',
    donationDate: todayISO(),   // 👈 prefill with today
    units: 1
  });
  const [snack, setSnack] = useState<{open:boolean; msg:string; type:'success'|'error'}>({open:false,msg:'',type:'success'});

  const onChange = (k: string, v: any) => setForm(prev => ({ ...prev, [k]: v }));

  const submit = async () => {
    try {
      const res = await axios.post(`/api/donations`, form);
      setSnack({ open: true, msg: `Donation recorded (ID ${res.data.donationId})`, type: 'success' });
      setForm({
        donorId: '',
        fullName: '',
        bloodType: 'O-',
        donationDate: todayISO(), // 👈 reset to today again
        units: 1
      });
    } catch (e:any) {
      setSnack({ open: true, msg: e?.response?.data?.message ?? 'Error saving donation', type: 'error' });
    }
  };

  return (
    <>
      <Typography variant="h4" sx={{ mb: 2 }}>Intake Donation</Typography>
      <SectionCard title="Donor & Unit Details">
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Donor ID" value={form.donorId} onChange={e=>onChange('donorId', e.target.value)} />
            <TextField label="Full Name" value={form.fullName} onChange={e=>onChange('fullName', e.target.value)} />
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField select label="Blood Type" value={form.bloodType} onChange={e=>onChange('bloodType', e.target.value)}>
              {BLOOD_TYPES.map(bt => <MenuItem key={bt} value={bt}>{bt}</MenuItem>)}
            </TextField>

            <TextField
              type="date"
              label="Donation Date"
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: todayISO() }}              // 👈 no future dates
              value={form.donationDate}
              onChange={e=>onChange('donationDate', e.target.value || todayISO())}  // 👈 if cleared, reinsert today
            />

            <TextField
              type="number"
              label="Units"
              inputProps={{ min: 1 }}
              value={form.units}
              onChange={e=>onChange('units', Number(e.target.value))}
            />
          </Stack>

          <Box>
            <Button onClick={submit} size="large">Save Donation</Button>
          </Box>
        </Stack>
      </SectionCard>

      <Snackbar open={snack.open} autoHideDuration={3000} onClose={()=>setSnack({...snack,open:false})}>
        <Alert severity={snack.type} onClose={()=>setSnack({...snack,open:false})}>{snack.msg}</Alert>
      </Snackbar>
    </>
  );
}
