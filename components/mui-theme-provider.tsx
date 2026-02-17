"use client";

import { ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { ThemeOptions } from "@mui/material/styles";

type ThemeMode = "light" | "dark";

type ThemeModeContextValue = {
  mode: ThemeMode;
  toggleMode: () => void;
};

const ThemeModeContext = createContext<ThemeModeContextValue | undefined>(undefined);

const getDesignTokens = (mode: ThemeMode): ThemeOptions => ({
  palette: {
    mode,
    primary: {
      main: mode === "light" ? "#0b5ed7" : "#93c5fd"
    },
    secondary: {
      main: mode === "light" ? "#0f766e" : "#5eead4"
    },
    divider: mode === "light" ? "rgba(15, 23, 42, 0.12)" : "rgba(148, 163, 184, 0.22)",
    text: {
      primary: mode === "light" ? "#0f172a" : "#e2e8f0",
      secondary: mode === "light" ? "#475569" : "#94a3b8"
    },
    background: {
      default: mode === "light" ? "#f2f7ff" : "#020617",
      paper: mode === "light" ? "#ffffff" : "#111827"
    }
  },
  shape: {
    borderRadius: 14
  },
  typography: {
    fontFamily: "Manrope, Avenir Next, Segoe UI, sans-serif",
    body1: {
      lineHeight: 1.55
    },
    body2: {
      lineHeight: 1.5
    },
    button: {
      fontWeight: 700,
      letterSpacing: "0.02em",
      textTransform: "none"
    },
    h4: {
      fontWeight: 800
    },
    h5: {
      fontWeight: 800
    },
    h6: {
      fontWeight: 800
    }
  },
  components: {
    MuiButton: {
      defaultProps: {
        size: "medium" as const,
        disableElevation: true
      },
      styleOverrides: {
        root: {
          minHeight: 44,
          minWidth: 132,
          borderRadius: 12,
          paddingInline: 18,
          gap: 7,
          transition: "transform 140ms ease, box-shadow 160ms ease, background-color 160ms ease",
          "&:hover": {
            transform: "translateY(-1px)"
          }
        },
        sizeSmall: {
          minHeight: 34,
          minWidth: 88,
          borderRadius: 9,
          paddingInline: 12
        },
        sizeLarge: {
          minHeight: 48,
          minWidth: 150,
          borderRadius: 11,
          paddingInline: 24
        },
        contained: {
          boxShadow: mode === "light" ? "0 10px 24px rgba(11,94,215,0.18)" : "0 10px 28px rgba(2,6,23,0.44)"
        },
        outlined: {
          borderWidth: 1.5
        }
      }
    },
    MuiTextField: {
      defaultProps: {
        size: "medium",
        variant: "outlined",
        fullWidth: true
      }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12
        }
      }
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontWeight: 700
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: mode === "light" ? "1px solid rgba(15, 23, 42, 0.08)" : "1px solid rgba(148, 163, 184, 0.2)",
          boxShadow: mode === "light" ? "0 24px 50px rgba(15, 23, 42, 0.08)" : "0 26px 54px rgba(2, 6, 23, 0.5)",
          transition: "transform 180ms ease, box-shadow 220ms ease"
        }
      }
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          "&:last-child": {
            paddingBottom: 24
          }
        }
      }
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          border: mode === "light" ? "1px solid rgba(15, 23, 42, 0.08)" : "1px solid rgba(148, 163, 184, 0.2)"
        }
      }
    },
    MuiContainer: {
      defaultProps: {
        maxWidth: "lg"
      }
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backdropFilter: "blur(12px)"
        }
      }
    }
  }
});

export function MuiThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    const saved = window.localStorage.getItem("theme-mode") as ThemeMode | null;
    if (saved === "light" || saved === "dark") {
      setMode(saved);
    }
  }, []);

  const toggleMode = () => {
    setMode((prev) => {
      const next = prev === "light" ? "dark" : "light";
      window.localStorage.setItem("theme-mode", next);
      return next;
    });
  };

  const theme = useMemo(() => createTheme(getDesignTokens(mode)), [mode]);

  return (
    <ThemeModeContext.Provider value={{ mode, toggleMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode() {
  const context = useContext(ThemeModeContext);
  if (!context) {
    throw new Error("useThemeMode must be used inside MuiThemeProvider");
  }
  return context;
}
