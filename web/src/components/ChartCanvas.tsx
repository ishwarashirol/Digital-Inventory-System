"use client";

import React, { useEffect, useRef } from "react";
import {
  Chart,
  ChartConfiguration,
  ChartData,
  ChartOptions,
  ChartType,
  registerables,
} from "chart.js";

Chart.register(...registerables);

interface ChartCanvasProps<TType extends ChartType = ChartType> {
  type: TType;
  data: ChartData<TType>;
  options?: ChartOptions<TType>;
  heightClass?: string;
}

export function ChartCanvas<TType extends ChartType = ChartType>({
  type,
  data,
  options,
  heightClass = "h-72",
}: ChartCanvasProps<TType>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<TType> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const config: ChartConfiguration<TType> = {
      type,
      data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        ...options,
      } as ChartOptions<TType>,
    };

    chartRef.current = new Chart(canvas, config);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [type, data, options]);

  return (
    <div className={`relative w-full ${heightClass}`}>
      <canvas ref={canvasRef} />
    </div>
  );
}
