<script>
	import Alert from '#lib/components/ui/Alert.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Select from '#lib/components/ui/Select.svelte';

	let { data, form } = $props();

	/** @type {Record<string, string>} */
	const labels = {
		teal: 'Teal',
		blue: 'Blue',
		yellow: 'Yellow',
		pink: 'Pink',
		green: 'Green'
	};

	/** @type {Record<string, { main: string; bg: string }>} */
	const swatches = {
		teal: { main: 'hsl(173 100% 42%)', bg: 'hsl(170 82% 89%)' },
		blue: { main: 'hsl(217 100% 66%)', bg: 'hsl(214 95% 93%)' },
		yellow: { main: 'hsl(49 100% 49%)', bg: 'hsl(54 92% 88%)' },
		pink: { main: 'hsl(332 96% 69%)', bg: 'hsl(327 73% 95%)' },
		green: { main: 'hsl(152 96% 45%)', bg: 'hsl(142 84% 93%)' }
	};

	/** @param {string} themeName */
	function getThemeLabel(themeName) {
		return labels[themeName] || themeName;
	}

	/** @param {string} themeName */
	function getThemeSwatch(themeName) {
		return swatches[themeName] || swatches.teal;
	}

	const activeTheme = $derived(form?.theme || data.theme);
</script>

<h1 class="text-3xl font-bold">Configuración visual</h1>
<p class="nb-muted mt-1">Selecciona el estilo global para toda la aplicación.</p>

{#if form?.error}
	<Alert variant="danger" title="No se pudo guardar" class="mt-4">{form.error}</Alert>
{/if}

{#if form?.success}
	<Alert variant="success" title="Configuración guardada" class="mt-4">{form.success}</Alert>
{/if}

<div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
	<Card>
		<h2 class="text-xl font-semibold">Tema del sistema</h2>
		<p class="nb-muted mt-1 text-sm">
			Este cambio afecta a todos los usuarios (super admin y cajero).
		</p>

		<form method="POST" class="mt-5 space-y-4">
			<div>
				<label for="theme" class="mb-1.5 block text-sm font-medium">Tema</label>
				<Select id="theme" name="theme">
					{#each data.themes as themeName}
						<option value={themeName} selected={activeTheme === themeName}>
							{getThemeLabel(themeName)}
						</option>
					{/each}
				</Select>
			</div>

			<Button type="submit" class="w-full">Guardar cambios</Button>
		</form>
	</Card>

	<Card>
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 class="text-xl font-semibold">Vista previa rápida</h2>
			<Badge variant="neutral">Actual: {getThemeLabel(activeTheme)}</Badge>
		</div>

		<div class="mt-4 grid gap-3 sm:grid-cols-2">
			{#each data.themes as themeName}
				<div class={`nb-theme-preview ${activeTheme === themeName ? 'is-active' : ''}`}>
					<div class="nb-theme-preview-colors">
						<div style={`background:${getThemeSwatch(themeName).main}`}></div>
						<div style={`background:${getThemeSwatch(themeName).bg}`}></div>
					</div>
					<div>
						<p class="font-semibold">{getThemeLabel(themeName)}</p>
						<p class="nb-muted text-xs">
							{activeTheme === themeName ? 'Tema activo' : 'Disponible para usar'}
						</p>
					</div>
				</div>
			{/each}
		</div>
	</Card>
</div>
