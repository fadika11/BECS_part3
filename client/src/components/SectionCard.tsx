import { Card, CardContent, CardHeader } from '@mui/material';
import type { ReactNode } from 'react';

export default function SectionCard({
  title, subheader, children
}: { title: string; subheader?: string; children: ReactNode }) {
  return (
    <Card sx={{ mb: 3 }}>
      <CardHeader title={title} subheader={subheader} />
      <CardContent>{children}</CardContent>
    </Card>
  );
}
