<script>
	import Alert from '#lib/components/ui/Alert.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Input from '#lib/components/ui/Input.svelte';

	let { form } = $props();
</script>

<Card class="mx-auto mt-10 w-full max-w-md">
	<h1 class="text-3xl font-bold">Iniciar sesión</h1>
	<p class="nb-muted mt-1 text-sm">Sistema de inventario de farmacia</p>

	{#if form?.error}
		<Alert variant="danger" title="Error de autenticación" class="mt-4">{form.error}</Alert>
	{/if}

	<form method="POST" class="mt-4 space-y-4">
		<div>
			<label for="username" class="mb-1 block text-sm font-medium">Usuario</label>
			<Input id="username" name="username" required value={form?.username ?? ''} />
		</div>

		<div>
			<label for="password" class="mb-1 block text-sm font-medium">Contraseña</label>
			<Input id="password" type="password" name="password" required />
		</div>

		<Button type="submit" class="w-full">Entrar</Button>
	</form>

	<p class="nb-muted mt-4 text-xs">
		Si es la primera vez, se crea automáticamente un super admin por defecto con
		<code class="rounded border-2 border-black bg-white px-1 py-0.5">admin / admin123</code>
		(configurable por variables de entorno).
	</p>
</Card>
