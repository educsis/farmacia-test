<script>
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import Button from '#lib/components/ui/Button.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';

	let { children, data } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Farmacia - Inventario</title>
</svelte:head>

<div class="app-shell" data-theme={data.theme ?? 'teal'}>
	<header class="nb-topbar">
		<div class="nb-container nb-topbar-inner">
			<div>
				<a href="/" class="text-xl font-bold tracking-tight">Farmacia</a>
				<p class="nb-muted text-xs">Sistema de inventario y ventas</p>
			</div>

			{#if data.user}
				<div class="flex flex-wrap items-center justify-end gap-3 text-sm">
					<nav class="nb-nav">
						{#if data.user.role === 'superadmin'}
							<a href="/dashboard">Dashboard</a>
							<a href="/dashboard/users">Usuarios</a>
							<a href="/dashboard/categories">Categorías</a>
							<a href="/dashboard/products">Productos</a>
							<a href="/dashboard/reports">Reportes</a>
							<a href="/dashboard/settings">Configuración</a>
						{/if}
						<a href="/dashboard/pos">{data.user.role === 'cashier' ? 'POS' : 'Caja'}</a>
					</nav>

					<div class="text-right">
						<p class="font-semibold">{data.user.fullName || data.user.username}</p>
						<Badge variant="neutral" class="mt-1 uppercase">{data.user.role}</Badge>
					</div>

					<form method="POST" action="/logout">
						<Button type="submit" variant="neutral" size="sm">Salir</Button>
					</form>
				</div>
			{:else}
				<a href="/login" class="nb-btn nb-btn-primary nb-btn-sm">Iniciar sesión</a>
			{/if}
		</div>
	</header>

	<main class="nb-container py-6">
		{@render children()}
	</main>
</div>
