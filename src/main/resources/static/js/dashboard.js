/**
 * Renders the Dashboard Weekly Sales and Monthly Revenue Chart.js visualizations.
 */
document.addEventListener('DOMContentLoaded', () => {
    if (!window.DASHBOARD_DATA || typeof Chart === 'undefined') {
        return;
    }

    const { currency, weeklyLabels, weeklyRevenue, monthlyLabels, monthlyRevenue } = window.DASHBOARD_DATA;

    const commonGridColor = 'rgba(148, 163, 184, 0.12)';
    const commonTickColor = '#94a3b8';

    const weeklyCtx = document.getElementById('weeklySalesChart');
    if (weeklyCtx) {
        new Chart(weeklyCtx, {
            type: 'bar',
            data: {
                labels: weeklyLabels,
                datasets: [{
                    label: 'Sales Revenue',
                    data: weeklyRevenue,
                    backgroundColor: 'rgba(59, 130, 246, 0.65)',
                    borderColor: '#3b82f6',
                    borderWidth: 1.5,
                    borderRadius: 8,
                    hoverBackgroundColor: '#38bdf8'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: ctx => `${currency}${Number(ctx.raw).toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: commonTickColor }
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: commonGridColor },
                        ticks: {
                            color: commonTickColor,
                            callback: val => `${currency}${val}`
                        }
                    }
                }
            }
        });
    }

    const monthlyCtx = document.getElementById('monthlyRevenueChart');
    if (monthlyCtx) {
        new Chart(monthlyCtx, {
            type: 'line',
            data: {
                labels: monthlyLabels,
                datasets: [{
                    label: 'Monthly Revenue',
                    data: monthlyRevenue,
                    borderColor: '#38bdf8',
                    backgroundColor: 'rgba(56, 189, 248, 0.16)',
                    fill: true,
                    tension: 0.35,
                    pointBackgroundColor: '#3b82f6',
                    pointBorderColor: '#ffffff',
                    pointRadius: 5,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: ctx => `${currency}${Number(ctx.raw).toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: commonTickColor }
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: commonGridColor },
                        ticks: {
                            color: commonTickColor,
                            callback: val => `${currency}${val}`
                        }
                    }
                }
            }
        });
    }
});
