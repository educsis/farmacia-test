<script>
	import Badge from '#lib/components/ui/Badge.svelte';
	import Card from '#lib/components/ui/Card.svelte';

	let { data } = $props();

	const money = new Intl.NumberFormat('es-GT', {
		style: 'currency',
		currency: 'GTQ'
	});

	function formatShortDay(isoDate) {
		const [, month, day] = String(isoDate).split('-');
		return `${day}/${month}`;
	}

	function relativePercent(value, max) {
		if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 4;
		return Math.max(4, Math.round((value / max) * 100));
	}

	const maxDailyTotal = $derived(
		Math.max(1, ...(data.dailySales ?? []).map((point) => point.total))
	);
	const maxCategoryRevenue = $derived(
		Math.max(1, ...(data.categoryPerformance ?? []).map((category) => category.revenue))
	);
</script>

<h1 class="text-3xl font-bold">Dashboard</h1>
<p class="nb-muted mt-1">Hola, {data.user.fullName || data.user.username}</p>

<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
	<Card compact>
		<p class="nb-muted text-sm">Productos activos</p>
		<p class="mt-1 text-2xl font-semibold">{data.summary.activeProducts}</p>
	</Card>
	<Card compact>
		<p class="nb-muted text-sm">Categorías</p>
		<p class="mt-1 text-2xl font-semibold">{data.summary.categories}</p>
	</Card>
	<Card compact>
		<p class="nb-muted text-sm">Usuarios activos</p>
		<p class="mt-1 text-2xl font-semibold">{data.summary.activeUsers}</p>
	</Card>
	<Card compact>
		<p class="nb-muted text-sm">Unidades en stock</p>
		<p class="mt-1 text-2xl font-semibold">{data.summary.stockUnits}</p>
	</Card>
	<Card compact>
		<p class="nb-muted text-sm">Tickets hoy</p>
		<p class="mt-1 text-2xl font-semibold">{data.summary.todayTickets}</p>
	</Card>
	<Card compact>
		<p class="nb-muted text-sm">Ventas hoy</p>
		<p class="mt-1 text-2xl font-semibold">{money.format(data.summary.todaySales)}</p>
	</Card>
</div>

<div class="mt-8 grid gap-6 lg:grid-cols-2">
	<Card>
		<div class="mb-3 flex items-center justify-between gap-2">
			<div>
				<h2 class="text-xl font-semibold">Ventas diarias (14 días)</h2>
				<p class="nb-muted text-xs">Tendencia de ingresos y tickets por día</p>
			</div>
			<Badge variant="neutral">GTQ</Badge>
		</div>

		{#if data.dailySales.length === 0}
			<p class="nb-muted text-sm">Aún no hay ventas para mostrar.</p>
		{:else}
			<div class="nb-daily-chart">
				{#each data.dailySales as point, index}
					<div class="nb-daily-col" title={`${point.day} · ${money.format(point.total)} · ${point.tickets} tickets`}>
						<div class="nb-daily-bar-wrap">
							<div
								class={`nb-daily-bar color-${(index % 5) + 1}`}
								style={`height:${relativePercent(point.total, maxDailyTotal)}%`}
							></div>
						</div>
						<p class="nb-muted mt-1 text-[11px] font-semibold">{formatShortDay(point.day)}</p>
					</div>
				{/each}
			</div>
		{/if}
	</Card>

	<Card>
		<div class="mb-3">
			<h2 class="text-xl font-semibold">Top categorías (30 días)</h2>
			<p class="nb-muted text-xs">Comparativo de ingresos y utilidad por categoría</p>
		</div>

		{#if data.categoryPerformance.length === 0}
			<p class="nb-muted text-sm">No hay datos de categorías en este período.</p>
		{:else}
			<div class="space-y-3">
				{#each data.categoryPerformance as category, index}
					<div>
						<div class="mb-1 flex items-center justify-between gap-2">
							<p class="truncate font-semibold">{category.category}</p>
							<p class="text-sm font-bold">{money.format(category.revenue)}</p>
						</div>
						<div class="nb-progress-track">
							<div
								class={`nb-progress-fill color-${(index % 5) + 1}`}
								style={`width:${relativePercent(category.revenue, maxCategoryRevenue)}%`}
							></div>
						</div>
						<p class="nb-muted mt-1 text-xs">
							Utilidad: {money.format(category.profit)} · Unidades: {category.units}
						</p>
					</div>
				{/each}
			</div>
		{/if}
	</Card>
</div>

<div class="mt-8 grid gap-6 lg:grid-cols-2">
	<Card>
		<h2 class="text-xl font-semibold">Productos con bajo stock</h2>
		{#if data.lowStockProducts.length === 0}
			<p class="nb-muted mt-2 text-sm">Sin alertas de stock.</p>
		{:else}
			<div class="nb-table-wrap mt-3">
				<table class="nb-table">
					<thead>
						<tr>
							<th>Producto</th>
							<th>Stock</th>
							<th>Mínimo</th>
						</tr>
					</thead>
					<tbody>
						{#each data.lowStockProducts as product}
							<tr>
								<td>{product.name}</td>
								<td>
									<Badge variant="warning">{product.stock}</Badge>
								</td>
								<td>{product.minimum_stock}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</Card>

	<Card>
		<h2 class="text-xl font-semibold">Ventas recientes</h2>
		{#if data.recentSales.length === 0}
			<p class="nb-muted mt-2 text-sm">Aún no hay ventas registradas.</p>
		{:else}
			<div class="nb-table-wrap mt-3">
				<table class="nb-table">
					<thead>
						<tr>
							<th>Ticket</th>
							<th>Cajero</th>
							<th>Total</th>
							<th>Fecha</th>
						</tr>
					</thead>
					<tbody>
						{#each data.recentSales as sale}
							<tr>
								<td>#{sale.id}</td>
								<td>{sale.cashier_name || sale.cashier_username}</td>
								<td>{money.format(sale.total_amount)}</td>
								<td>{sale.created_at}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</Card>
</div>
