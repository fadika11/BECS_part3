import { useEffect, useState } from 'react';
import axios from 'axios';
import { TextField, MenuItem, Button, Typography, Alert, Snackbar, Card, CardContent, Divider, Chip, Stack, Box } from '@mui/material';
import SectionCard from '../components/SectionCard';
import StockTable from '../components/StockTable';

const BLOOD_TYPES = ['O-','O+','A-','A+','B-','B+','AB-','AB+'];

export default function IssuePage() {
  const [requestedType, setRequestedType] = useState('A+');
  const [units, setUnits] = useState(1);
  const [result, setResult] = useState<any>(null);
  const [stock, setStock] = useState<any[]>([]);
  const [snack, setSnack] = useState<{open:boolean; msg:string; type:'success'|'error'}>({open:false,msg:'',type:'success'});

  const load = async () => {
    try {
      const res = await axios.get('/api/inventory/stock', {
        validateStatus: () => true, // don't throw on 4xx/5xx
      });
      const data = res.data;
      setStock(Array.isArray(data) ? data : []);
    } catch {
      setStock([]);
    }
  };
  useEffect(()=> { load(); }, []);

  const submit = async () => {
    try {
      const res = await axios.post(`/api/issue`, { requestedType, units });
      setResult(res.data);
      setSnack({ open: true, msg: `Fulfilled ${res.data.fulfilled}/${res.data.requestedUnits}`, type: 'success' });
      load();
    } catch (e:any) {
      setResult(null);
      setSnack({ open: true, msg: e?.response?.data?.message ?? 'Issue failed', type: 'error' });
    }
  };

  return (
    <>
      <Typography variant="h4" sx={{ mb: 2 }}>Routine Issue</Typography>

      <SectionCard title="Request Units">
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          <TextField select label="Requested Blood Type" value={requestedType} onChange={e=>setRequestedType(e.target.value)}>
            {BLOOD_TYPES.map(bt => <MenuItem key={bt} value={bt}>{bt}</MenuItem>)}
          </TextField>
          <TextField type="number" label="Units" inputProps={{ min:1 }}
            value={units} onChange={e=>setUnits(Number(e.target.value))} />
          <Button onClick={submit} size="large">Issue</Button>
        </Stack>
      </SectionCard>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
        <SectionCard title="Current Stock">
          <StockTable rows={stock}/>
        </SectionCard>

        <SectionCard title="Result">
          {!result ? (
            <Typography color="text.secondary">No issue submitted yet.</Typography>
          ) : (
            <Card elevation={0} sx={{ background: 'transparent' }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Requested: <strong>{result.requestedType ?? requestedType}</strong> — Fulfilled {result.fulfilled} of {result.requestedUnits}
                </Typography>

                {/* Breakdown by ACTUAL unit type used */}
                <Divider sx={{ my: 1 }} />
                <Typography variant="body2" sx={{ mb: 1 }}>Breakdown (actual types issued):</Typography>
                {(() => {
                  const byType: Record<string, number> = (result.issued ?? []).reduce((acc: Record<string, number>, u: any) => {
                    const t = u.actualType ?? u.type; // backend may send 'type' or 'actualType'
                    acc[t] = (acc[t] ?? 0) + 1;
                    return acc;
                  }, {});
                  const entries = Object.entries(byType);
                  return entries.length ? (
                    <Box sx={{ display:'flex', gap:1, flexWrap:'wrap', mb: 1 }}>
                      {entries.map(([t, n]) => (
                        <Chip key={t} label={`${t}: ${n}`} />
                      ))}
                    </Box>
                  ) : (
                    <Typography color="text.secondary" variant="body2">No units issued.</Typography>
                  );
                })()}

                {/* Each unit, show Actual → Requested */}
                <Divider sx={{ my: 2 }} />
                <Typography variant="body2" sx={{ mb: 1 }}>Units issued (Actual → Requested):</Typography>
                <Box sx={{ display:'flex', gap:1, flexWrap:'wrap' }}>
                  {(result.issued ?? []).map((u: any) => {
                    const actual = u.actualType ?? u.type;
                    const req = result.requestedType ?? requestedType;
                    return <Chip key={u.unitId} label={`${actual} → ${req}`} variant="outlined" />;
                  })}
                </Box>

                {/* Suggestions order stays the same */}
                <Divider sx={{ my: 2 }} />
                <Typography variant="body2">Suggestion order (compatibles tried):</Typography>
                <Box sx={{ display:'flex', gap:1, flexWrap:'wrap' }}>
                  {result.suggestions?.map((s: string) => <Chip key={s} variant="outlined" label={s} />)}
                </Box>
              </CardContent>
            </Card>
          )}
        </SectionCard>

      </Stack>

      <Snackbar open={snack.open} autoHideDuration={3000} onClose={()=>setSnack({...snack,open:false})}>
        <Alert severity={snack.type} onClose={()=>setSnack({...snack,open:false})}>{snack.msg}</Alert>
      </Snackbar>
    </>
  );
}
