"use client";

import { Button } from "@mui/material";
import PrintRoundedIcon from "@mui/icons-material/PrintRounded";

export function PrintButton() {
  return (
    <Button variant="contained" startIcon={<PrintRoundedIcon />} onClick={() => window.print()}>
      Print / Save PDF
    </Button>
  );
}
