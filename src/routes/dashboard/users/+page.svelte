<script>
	import Alert from '#lib/components/ui/Alert.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Input from '#lib/components/ui/Input.svelte';
	import Select from '#lib/components/ui/Select.svelte';

	let { data, form } = $props();
</script>

<h1 class="text-3xl font-bold">Usuarios</h1>
<p class="nb-muted mt-1">Crea usuarios de caja o super admins.</p>

{#if form?.error}
	<Alert variant="danger" title="No se pudo completar la acción" class="mt-4">{form.error}</Alert>
{/if}

{#if form?.success}
	<Alert variant="success" title="Operación exitosa" class="mt-4">{form.success}</Alert>
{/if}

<Card class="mt-6">
	<h2 class="text-xl font-semibold">Crear usuario</h2>
	<form method="POST" action="?/create" class="mt-4 grid gap-3 md:grid-cols-2">
		<div>
			<label class="mb-1 block text-sm font-medium" for="username">Usuario</label>
			<Input id="username" name="username" required />
		</div>
		<div>
			<label class="mb-1 block text-sm font-medium" for="full_name">Nombre completo</label>
			<Input id="full_name" name="full_name" />
		</div>
		<div>
			<label class="mb-1 block text-sm font-medium" for="password">Contraseña</label>
			<Input id="password" type="password" name="password" required minlength="6" />
		</div>
		<div>
			<label class="mb-1 block text-sm font-medium" for="role">Rol</label>
			<Select id="role" name="role">
				<option value="cashier">Cajero</option>
				<option value="superadmin">Super Admin</option>
			</Select>
		</div>
		<div class="md:col-span-2">
			<Button type="submit">Crear usuario</Button>
		</div>
	</form>
</Card>

<Card class="mt-6">
	<h2 class="text-xl font-semibold">Listado de usuarios</h2>
	<div class="nb-table-wrap mt-4">
		<table class="nb-table">
			<thead>
				<tr>
					<th>Usuario</th>
					<th>Nombre</th>
					<th>Rol</th>
					<th>Estado</th>
					<th>Creado</th>
					<th>Acción</th>
				</tr>
			</thead>
			<tbody>
				{#each data.users as user}
					<tr>
						<td class="font-semibold">{user.username}</td>
						<td>{user.full_name || '-'}</td>
						<td class="uppercase">{user.role}</td>
						<td>
							<Badge variant={user.is_active ? 'success' : 'neutral'}>
								{user.is_active ? 'Activo' : 'Inactivo'}
							</Badge>
						</td>
						<td>{user.created_at}</td>
						<td>
							<form method="POST" action="?/toggleStatus">
								<input type="hidden" name="user_id" value={user.id} />
								<input type="hidden" name="current_active" value={user.is_active} />
								<Button type="submit" variant="neutral" size="xs">
									{user.is_active ? 'Desactivar' : 'Activar'}
								</Button>
							</form>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</Card>
