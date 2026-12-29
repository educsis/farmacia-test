<script>
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Input from '#lib/components/ui/Input.svelte';

	let { data } = $props();

	const money = new Intl.NumberFormat('es-GT', {
		style: 'currency',
		currency: 'GTQ'
	});
</script>

<h1 class="text-3xl font-bold">Reportes</h1>
<p class="nb-muted mt-1">Analiza ventas, costos y utilidad.</p>

<Card class="mt-6">
	<form method="GET" class="grid gap-3 md:grid-cols-[200px_200px_auto] md:items-end">
		<div>
			<label for="start" class="mb-1 block text-sm font-medium">Desde</label>
			<Input id="start" type="date" name="start" value={data.filters.startDate} />
		</div>
		<div>
			<label for="end" class="mb-1 block text-sm font-medium">Hasta</label>
			<Input id="end" type="date" name="end" value={data.filters.endDate} />
		</div>
		<div>
			<Button type="submit">Filtrar</Button>
		</div>
	</form>
</Card>

<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
	<Card compact>
		<p class="nb-muted text-sm">Tickets</p>
		<p class="mt-1 text-2xl font-semibold">{data.summary.tickets}</p>
	</Card>
	<Card compact>
		<p class="nb-muted text-sm">Ingresos</p>
		<p class="mt-1 text-2xl font-semibold">{money.format(data.summary.revenue)}</p>
	</Card>
	<Card compact>
		<p class="nb-muted text-sm">Costos</p>
		<p class="mt-1 text-2xl font-semibold">{money.format(data.summary.cost)}</p>
	</Card>
	<Card compact>
		<p class="nb-muted text-sm">Utilidad</p>
		<p class="mt-1 text-2xl font-semibold">{money.format(data.summary.profit)}</p>
	</Card>
</div>

<Card class="mt-6">
	<h2 class="text-xl font-semibold">Top productos vendidos</h2>
	{#if data.topProducts.length === 0}
		<p class="nb-muted mt-3 text-sm">No hay datos en el período seleccionado.</p>
	{:else}
		<div class="nb-table-wrap mt-3">
			<table class="nb-table">
				<thead>
					<tr>
						<th>Producto</th>
						<th>Cantidad</th>
						<th>Ingresos</th>
						<th>Costo</th>
						<th>Utilidad</th>
					</tr>
				</thead>
				<tbody>
					{#each data.topProducts as product}
						<tr>
							<td>{product.name}</td>
							<td>{product.quantity_sold}</td>
							<td>{money.format(product.revenue)}</td>
							<td>{money.format(product.cost)}</td>
							<td>{money.format(product.profit)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</Card>

<Card class="mt-6">
	<h2 class="text-xl font-semibold">Ventas del período</h2>
	{#if data.sales.length === 0}
		<p class="nb-muted mt-3 text-sm">No hay ventas en este rango de fechas.</p>
	{:else}
		<div class="nb-table-wrap mt-3">
			<table class="nb-table">
				<thead>
					<tr>
						<th>Ticket</th>
						<th>Cajero</th>
						<th>Ingresos</th>
						<th>Costos</th>
						<th>Utilidad</th>
						<th>Fecha</th>
					</tr>
				</thead>
				<tbody>
					{#each data.sales as sale}
						<tr>
							<td>#{sale.id}</td>
							<td>{sale.cashier_name || sale.cashier_username}</td>
							<td>{money.format(sale.total_amount)}</td>
							<td>{money.format(sale.total_cost)}</td>
							<td>{money.format(sale.profit)}</td>
							<td>{sale.created_at}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</Card>
