<script>
	import Alert from '#lib/components/ui/Alert.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Input from '#lib/components/ui/Input.svelte';

	let { data, form } = $props();
</script>

<h1 class="text-3xl font-bold">Categorías</h1>
<p class="nb-muted mt-1">Administra las categorías de productos de la farmacia.</p>

{#if form?.error}
	<Alert variant="danger" title="No se pudo completar la acción" class="mt-4">{form.error}</Alert>
{/if}

{#if form?.success}
	<Alert variant="success" title="Operación exitosa" class="mt-4">{form.success}</Alert>
{/if}

<Card class="mt-6">
	<h2 class="text-xl font-semibold">Nueva categoría</h2>
	<form method="POST" action="?/create" class="mt-4 grid gap-3">
		<div>
			<label for="name" class="mb-1 block text-sm font-medium">Nombre</label>
			<Input id="name" name="name" required />
		</div>
		<div>
			<label for="description" class="mb-1 block text-sm font-medium">Descripción</label>
			<textarea id="description" name="description" rows="3" class="nb-textarea"></textarea>
		</div>
		<div>
			<Button type="submit">Crear categoría</Button>
		</div>
	</form>
</Card>

<Card class="mt-6">
	<h2 class="text-xl font-semibold">Listado de categorías</h2>
	<div class="nb-table-wrap mt-4">
		<table class="nb-table">
			<thead>
				<tr>
					<th>Categoría</th>
					<th>Descripción</th>
					<th>Productos</th>
					<th>Creado</th>
				</tr>
			</thead>
			<tbody>
				{#each data.categories as category}
					<tr>
						<td class="font-semibold">{category.name}</td>
						<td>{category.description || '-'}</td>
						<td>{category.products_count}</td>
						<td>{category.created_at}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</Card>
