<script>
	import Alert from '#lib/components/ui/Alert.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Select from '#lib/components/ui/Select.svelte';

	let { data, form } = $props();

	const money = new Intl.NumberFormat('es-GT', {
		style: 'currency',
		currency: 'GTQ'
	});
</script>

<div class="flex flex-wrap items-end justify-between gap-3">
	<div>
		<h1 class="text-3xl font-bold">Productos</h1>
		<p class="nb-muted mt-1">Gestiona inventario, costo, precio y código de barras.</p>
	</div>

	<form method="POST" action="?/seedDemo">
		<Button type="submit" variant="neutral">Cargar productos ficticios de prueba</Button>
	</form>
</div>

{#if form?.error}
	<Alert variant="danger" title="No se pudo completar la acción" class="mt-4">{form.error}</Alert>
{/if}

{#if form?.success}
	<Alert variant="success" title="Operación exitosa" class="mt-4">{form.success}</Alert>
{/if}

<Card class="mt-6">
	<h2 class="text-xl font-semibold">Nuevo producto</h2>
	<form method="POST" action="?/create" class="mt-4 grid gap-3 md:grid-cols-2">
		<div>
			<label for="name" class="mb-1 block text-sm font-medium">Nombre</label>
			<Input id="name" name="name" required />
		</div>
		<div>
			<label for="sku" class="mb-1 block text-sm font-medium">SKU (opcional)</label>
			<Input id="sku" name="sku" />
		</div>
		<div>
			<label for="barcode" class="mb-1 block text-sm font-medium">Código de barras (opcional)</label>
			<Input id="barcode" name="barcode" />
		</div>
		<div>
			<label for="category_id" class="mb-1 block text-sm font-medium">Categoría</label>
			<Select id="category_id" name="category_id">
				<option value="">Sin categoría</option>
				{#each data.categories as category}
					<option value={category.id}>{category.name}</option>
				{/each}
			</Select>
		</div>
		<div>
			<label for="cost_price" class="mb-1 block text-sm font-medium">Costo</label>
			<Input id="cost_price" type="number" step="0.01" min="0" name="cost_price" required />
		</div>
		<div>
			<label for="sale_price" class="mb-1 block text-sm font-medium">Precio de venta</label>
			<Input id="sale_price" type="number" step="0.01" min="0" name="sale_price" required />
		</div>
		<div>
			<label for="stock" class="mb-1 block text-sm font-medium">Stock inicial</label>
			<Input id="stock" type="number" step="1" min="0" name="stock" required />
		</div>
		<div>
			<label for="minimum_stock" class="mb-1 block text-sm font-medium">Stock mínimo</label>
			<Input
				id="minimum_stock"
				type="number"
				step="1"
				min="0"
				name="minimum_stock"
				required
			/>
		</div>
		<div class="md:col-span-2">
			<label for="description" class="mb-1 block text-sm font-medium">Descripción</label>
			<textarea id="description" name="description" rows="3" class="nb-textarea"></textarea>
		</div>
		<div class="md:col-span-2">
			<Button type="submit">Crear producto</Button>
		</div>
	</form>
</Card>

<Card class="mt-6">
	<h2 class="text-xl font-semibold">Inventario</h2>
	<div class="nb-table-wrap mt-4">
		<table class="nb-table">
			<thead>
				<tr>
					<th>Producto</th>
					<th>Categoría</th>
					<th>Código</th>
					<th>Costo</th>
					<th>Precio</th>
					<th>Stock</th>
					<th>Mínimo</th>
					<th>Estado</th>
					<th>Ajuste</th>
					<th>Acción</th>
				</tr>
			</thead>
			<tbody>
				{#each data.products as product}
					<tr>
						<td>
							<p class="font-semibold">{product.name}</p>
							<p class="nb-muted text-xs">{product.description || '-'}</p>
						</td>
						<td>{product.category_name || '-'}</td>
						<td>
							<p class="font-mono text-xs">{product.barcode || '-'}</p>
							<p class="nb-muted text-xs">SKU: {product.sku || '-'}</p>
						</td>
						<td>{money.format(product.cost_price)}</td>
						<td>{money.format(product.sale_price)}</td>
						<td>
							<Badge variant={product.stock <= product.minimum_stock ? 'warning' : 'neutral'}>
								{product.stock}
							</Badge>
						</td>
						<td>{product.minimum_stock}</td>
						<td>
							<Badge variant={product.is_active ? 'success' : 'neutral'}>
								{product.is_active ? 'Activo' : 'Inactivo'}
							</Badge>
						</td>
						<td>
							<form method="POST" action="?/adjustStock" class="flex items-center gap-2">
								<input type="hidden" name="product_id" value={product.id} />
								<Input
									type="number"
									name="delta"
									step="1"
									required
									placeholder="+/-"
									fullWidth={false}
									class="w-20"
								/>
								<Button type="submit" variant="neutral" size="xs">Ajustar</Button>
							</form>
						</td>
						<td>
							<form method="POST" action="?/toggleActive">
								<input type="hidden" name="product_id" value={product.id} />
								<input type="hidden" name="current_active" value={product.is_active} />
								<Button type="submit" variant="neutral" size="xs">
									{product.is_active ? 'Desactivar' : 'Activar'}
								</Button>
							</form>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</Card>
