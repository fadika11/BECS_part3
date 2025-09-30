// client/src/components/StockTable.tsx
import {
  Table, TableHead, TableRow, TableCell, TableBody, Chip, Paper, TableContainer, Typography
} from '@mui/material';

type Row = { BloodType: string; UnitsAvailable: number };

export default function StockTable({ rows }: { rows?: unknown }) {
  const data: Row[] = Array.isArray(rows)
    ? (rows as Row[])
    : []; // fallback so .map never crashes

  return (
    <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 2 }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Blood Type</TableCell>
            <TableCell align="right">Units Available</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.length > 0 ? (
            data.map((r) => (
              <TableRow key={r.BloodType}>
                <TableCell>
                  <Chip label={r.BloodType} color="primary" variant="outlined" />
                </TableCell>
                <TableCell align="right">{r.UnitsAvailable}</TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={2}>
                <Typography color="text.secondary">No stock data.</Typography>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
