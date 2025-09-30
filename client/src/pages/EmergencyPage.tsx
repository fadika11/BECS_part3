import { useEffect, useState, type ChangeEvent } from 'react';
import axios from 'axios';
import { TextField, Button, Typography, Snackbar, Alert, Chip, Divider, Stack, Box, Tooltip } from '@mui/material';
import SectionCard from '../components/SectionCard';

export default function EmergencyPage() {
  const [units, setUnits] = useState(1);
  const [resu, setResu] = useState<any>(null);
  const [snack, setSnack] = useState<{open:boolean; msg:string; type:'success'|'error'}>({open:false,msg:'',type:'success'});
  const [oMinus, setOMinus] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const loadStock = async () => {
    try {
      const { data } = await axios.get('/api/inventory/stock', { validateStatus: () => true });
      const arr = Array.isArray(data) ? data : [];
      const row = arr.find((r: any) => r.BloodType === 'O-');
      setOMinus(row ? Number(row.UnitsAvailable) : 0);
    } catch {
      setOMinus(null);
    }
  };

  useEffect(() => { loadStock(); }, []);

  const onUnits = (e: ChangeEvent<HTMLInputElement>) => {
    const n = Math.max(1, Number(e.target.value || 1));
    setUnits(n);
  };

  const submit = async () => {
    try {
      setLoading(true);
      const res = await axios.post(`/api/emergency`, { units });
      setResu(res.data);
      setSnack({ open: true, msg: `Released ${res.data.unitsIssued} unit(s)`, type: 'success' });
      await loadStock(); // refresh O- after issuing
    } catch (e:any) {
      setResu(e?.response?.data ?? e?.toString());
      setSnack({ open: true, msg: e?.response?.data?.message ?? 'Emergency release failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const overRequesting = oMinus !== null && units > oMinus && oMinus >= 0;

  return (
    <>
      <Typography variant="h4" sx={{ mb: 2 }}>Emergency Issue (O- only)</Typography>

      <SectionCard title="Release O- Units" subheader={oMinus === null ? 'Stock: —' : `Stock: ${oMinus} unit(s) available`}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          <TextField
            type="number"
            label="Units"
            inputProps={{ min: 1 }}
            value={units}
            onChange={onUnits}
            error={overRequesting}
            helperText={overRequesting ? `You requested ${units}, but only ${oMinus} available.` : ' '}
          />
          <Tooltip title={overRequesting ? 'Request exceeds available O- stock' : ''}>
            <span>
              <Button onClick={submit} size="large" color="primary" disabled={loading || units < 1}>
                {loading ? 'Releasing…' : 'Release'}
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </SectionCard>

      <SectionCard title="Result">
        {!resu?.unitsIssued ? (
          <Typography color="text.secondary">No emergency issue yet.</Typography>
        ) : (
          <>
            <Typography variant="h6">Released: {resu.unitsIssued} / {resu.unitsRequested}</Typography>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body2" sx={{ mb: 1 }}>Unit IDs:</Typography>
            <Box sx={{ display:'flex', gap:1, flexWrap:'wrap' }}>
              {resu.unitIds?.map((id:string) => <Chip key={id} label={id} variant="outlined" />)}
            </Box>
          </>
        )}
      </SectionCard>

      <Snackbar open={snack.open} autoHideDuration={3000} onClose={()=>setSnack({...snack,open:false})}>
        <Alert severity={snack.type} onClose={()=>setSnack({...snack,open:false})}>{snack.msg}</Alert>
      </Snackbar>
    </>
  );
}
