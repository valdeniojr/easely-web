"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  ChartOptions,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

interface RevenueChartProps {
  data: (number | null)[];
  labels?: string[];
}

const DEFAULT_LABELS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function formatCurrency(value: number, compact: boolean) {
  if (compact) {
    return `R$ ${Intl.NumberFormat("pt-BR", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value)}`;
  }

  return `R$ ${value.toLocaleString("pt-BR")}`;
}

function useIsMobile(breakpoint = 640) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);

    const update = () => {
      setIsMobile(mediaQuery.matches);
    };

    update();

    mediaQuery.addEventListener("change", update);

    return () => {
      mediaQuery.removeEventListener("change", update);
    };
  }, [breakpoint]);

  return isMobile;
}

function useChartColors() {
  const [colors, setColors] = useState({
    primary: "#654FD1",
    primaryHover: "#5B46C2",
    foreground: "#242028",
    mutedForeground: "#525866",
    border: "rgba(0, 0, 0, 0.1)",
    popover: "#FFFFFF",
    popoverForeground: "#242028",
  });

  useEffect(() => {
      const updateColors = () => {
        const root = getComputedStyle(document.documentElement);
        const getColor = (variable: string, fallback: string) =>
          root.getPropertyValue(variable).trim() || fallback;

        setColors({
          primary: getColor("--primary", "#654FD1"),
          primaryHover: getColor("--primary-hover", "#5B46C2"),
          foreground: getColor("--foreground", "#242028"),
          mutedForeground: getColor("--muted-foreground", "#525866"),
          border: getColor("--border", "rgba(0, 0, 0, 0.1)"),
          popover: getColor("--popover", "#FFFFFF"),
          popoverForeground: getColor("--popover-foreground", "#242028"),
        });
    };

      updateColors();
      const observer = new MutationObserver(updateColors);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
    });
      return () => observer.disconnect();
    }, []);

  return colors;
}

export function RevenueChart({
  data,
  labels = DEFAULT_LABELS,
}: RevenueChartProps) {
  const isMobile = useIsMobile();
  const colors = useChartColors();

  const maxValue = useMemo(() => {
    const validValues = data.filter((value): value is number => value !== null);

    const highest = validValues.length ? Math.max(...validValues) : 0;

    const rounded = Math.ceil((highest * 1.2) / 6000) * 6000;

    return Math.max(rounded, 6000);
  }, [data]);

  const chartData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: "Receita",
          data,
          backgroundColor: colors.primary,
          hoverBackgroundColor: colors.primaryHover,
          borderRadius: {
            topLeft: 6,
            topRight: 6,
            bottomLeft: 0,
            bottomRight: 0,
          },
          borderSkipped: false,
          maxBarThickness: isMobile ? 28 : 60,
        },
      ],
    }),
    [data, labels, colors.primary, colors.primaryHover, isMobile],
  );

  const options: ChartOptions<"bar"> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          backgroundColor: colors.popover,
          titleColor: colors.popoverForeground,
          bodyColor: colors.popoverForeground,
          borderColor: colors.border,
          borderWidth: 1,

          padding: isMobile ? 8 : 12,
          cornerRadius: 8,

          displayColors: false,

          titleFont: {
            size: isMobile ? 12 : 14,
            weight: 600,
            family: "Inter",
          },

          bodyFont: {
            size: isMobile ? 11 : 12,
            weight: 500,
            family: "Inter",
          },

          callbacks: {
            label: (item) => formatCurrency(Number(item.raw), false),
          },
        },
      },

      scales: {
        y: {
          beginAtZero: true,
          min: 0,
          max: maxValue,

          ticks: {
            stepSize: maxValue / 4,
            color: colors.mutedForeground,

            font: {
              family: "Inter",
              size: isMobile ? 11 : 14,
              weight: 500,
            },

            callback: (value) => formatCurrency(Number(value), isMobile),

            padding: isMobile ? 8 : 16,
            maxTicksLimit: isMobile ? 5 : undefined,
          },

          grid: {
            color: colors.border,
          },

          border: {
            display: false,
          },
        },

        x: {
          ticks: {
            color: colors.mutedForeground,

            font: {
              family: "Inter",
              size: isMobile ? 10 : 14,
              weight: 500,
            },

            padding: isMobile ? 8 : 16,
            autoSkip: true,
            maxRotation: 0,
            minRotation: 0,
          },

          grid: {
            display: false,
          },

          border: {
            display: false,
          },
        },
      },
    }),
    [colors, isMobile, maxValue],
  );

  return (
    <div className="bg-card border-border rounded-xl border p-4 sm:p-6">
      <h3 className="text-card-foreground mb-4 text-base font-medium sm:mb-6 sm:text-lg">
        Evolução mensal
      </h3>

      <div className="relative h-64 w-full sm:h-80 lg:h-90">
        <Bar data={chartData} options={options} />
      </div>
    </div>
  );
}
