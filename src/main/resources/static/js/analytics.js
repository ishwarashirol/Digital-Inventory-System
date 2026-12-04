/**
 * Renders the Analytics & Reports Chart.js visualizations.
 */
document.addEventListener('DOMContentLoaded', () => {
    if (!window.ANALYTICS_DATA || typeof Chart === 'undefined') {
        return;
    }

    const data = window.ANALYTICS_DATA;
    const currency = data.currency || '₹';
    const gridColor = 'rgba(148, 163, 184, 0.12)';
    const tickColor = '#94a3b8';

    // 1. Revenue Trend Line Chart
    const revCtx = document.getElementById('analyticsRevenueChart');
    if (revCtx) {
        new Chart(revCtx, {
            type: 'line',
            data: {
                labels: data.trendLabels,
                datasets: [{
                    label: 'Revenue',
                    data: data.trendRevenue,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.18)',
                    fill: true,
                    tension: 0.35,
                    pointBackgroundColor: '#38bdf8',
                    pointRadius: 4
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
                    x: { grid: { display: false }, ticks: { color: tickColor } },
                    y: {
                        beginAtZero: true,
                        grid: { color: gridColor },
                        ticks: { color: tickColor, callback: v => `${currency}${v}` }
                    }
                }
            }
        });
    }

    // 2. Payment Method Doughnut Chart
    const payCtx = document.getElementById('analyticsPaymentChart');
    if (payCtx) {
        new Chart(payCtx, {
            type: 'doughnut',
            data: {
                labels: data.paymentLabels,
                datasets: [{
                    data: data.paymentValues,
                    backgroundColor: ['#3b82f6', '#38bdf8', '#8b5cf6'],
                    borderColor: '#0e172c',
                    borderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#cbd5e1', padding: 16 }
                    },
                    tooltip: {
                        callbacks: {
                            label: ctx => `${ctx.label}: ${currency}${Number(ctx.raw).toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                        }
                    }
                }
            }
        });
    }

    // 3. Category Sales Bar Chart
    const catCtx = document.getElementById('analyticsCategoryChart');
    if (catCtx) {
        new Chart(catCtx, {
            type: 'bar',
            data: {
                labels: data.categoryLabels,
                datasets: [{
                    label: 'Category Revenue',
                    data: data.categoryValues,
                    backgroundColor: 'rgba(56, 189, 248, 0.65)',
                    borderColor: '#38bdf8',
                    borderWidth: 1.5,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { display: false }, ticks: { color: tickColor } },
                    y: {
                        beginAtZero: true,
                        grid: { color: gridColor },
                        ticks: { color: tickColor, callback: v => `${currency}${v}` }
                    }
                }
            }
        });
    }

    // 4. Top Products Bar Chart
    const topCtx = document.getElementById('analyticsTopProductsChart');
    if (topCtx) {
        new Chart(topCtx, {
            type: 'bar',
            data: {
                labels: data.topProductNames,
                datasets: [{
                    label: 'Units Sold',
                    data: data.topProductQty,
                    backgroundColor: 'rgba(59, 130, 246, 0.72)',
                    borderColor: '#60a5fa',
                    borderWidth: 1.5,
                    borderRadius: 8
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: tickColor, stepSize: 1 } },
                    y: { grid: { display: false }, ticks: { color: tickColor } }
                }
            }
        });
    }
});
