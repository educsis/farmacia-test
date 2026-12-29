<script>
	import Alert from '#lib/components/ui/Alert.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import Input from '#lib/components/ui/Input.svelte';

	let { data, form } = $props();

	const money = new Intl.NumberFormat('es-GT', {
		style: 'currency',
		currency: 'GTQ'
	});

	const MAX_RESULTS = 18;

	let search = $state('');
	let barcodeInput = $state('');
	let cart = $state([]);
	let localError = $state('');
	let customerNit = $state('');
	let paidAmount = $state('');
	let customerNitInput;

	function normalize(value) {
		return String(value ?? '')
			.toLowerCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.trim();
	}

	function normalizeNit(value) {
		return String(value ?? '').trim().toUpperCase();
	}

	function isValidNit(value) {
		return value === 'CF' || /^\d{9}$/.test(value);
	}

	function getScore(product, normalizedQuery) {
		if (!normalizedQuery) return 1;

		const name = normalize(product.name);
		const sku = normalize(product.sku);
		const barcode = normalize(product.barcode);

		if (barcode && barcode === normalizedQuery) return 110;
		if (sku && sku === normalizedQuery) return 100;
		if (name === normalizedQuery) return 95;
		if (name.startsWith(normalizedQuery)) return 90;
		if (name.includes(normalizedQuery)) return 80;
		if (sku && sku.startsWith(normalizedQuery)) return 70;
		if (sku && sku.includes(normalizedQuery)) return 60;
		if (barcode && barcode.startsWith(normalizedQuery)) return 50;
		if (barcode && barcode.includes(normalizedQuery)) return 40;

		return 0;
	}

	const normalizedQuery = $derived(normalize(search));

	const filteredProducts = $derived.by(() => {
		const list = data.products ?? [];

		const ranked = list
			.map((product) => ({ product, score: getScore(product, normalizedQuery) }))
			.filter((item) => item.score > 0)
			.sort((a, b) => {
				if (b.score !== a.score) return b.score - a.score;
				return a.product.name.localeCompare(b.product.name);
			});

		return ranked.slice(0, MAX_RESULTS).map((item) => item.product);
	});

	function addProduct(product, quantity = 1) {
		localError = '';
		const wasEmpty = cart.length === 0;

		const existing = cart.find((item) => item.productId === product.id);
		if (existing) {
			const nextQuantity = existing.quantity + quantity;
			if (nextQuantity > product.stock) {
				localError = `Stock insuficiente para ${product.name}. Disponible: ${product.stock}.`;
				return;
			}

			existing.quantity = nextQuantity;
			cart = [...cart];
			return;
		}

		if (quantity > product.stock) {
			localError = `Stock insuficiente para ${product.name}. Disponible: ${product.stock}.`;
			return;
		}

		cart = [
			...cart,
			{
				productId: product.id,
				name: product.name,
				sku: product.sku,
				barcode: product.barcode,
				stock: product.stock,
				unitPrice: product.sale_price,
				quantity
			}
		];

		if (wasEmpty) {
			localError = 'Ingresa NIT del cliente (CF o 9 dígitos) para continuar con la venta.';
			queueMicrotask(() => customerNitInput?.focus());
		}
	}

	function setQuantity(productId, quantity) {
		const qty = Number(quantity);
		if (!Number.isInteger(qty) || qty <= 0) return;

		const nextCart = cart.map((item) => {
			if (item.productId !== productId) return item;
			return { ...item, quantity: Math.min(item.stock, qty) };
		});

		cart = nextCart;
	}

	function increment(productId) {
		const item = cart.find((entry) => entry.productId === productId);
		if (!item) return;
		setQuantity(productId, item.quantity + 1);
	}

	function decrement(productId) {
		const item = cart.find((entry) => entry.productId === productId);
		if (!item) return;

		if (item.quantity <= 1) {
			removeItem(productId);
			return;
		}

		setQuantity(productId, item.quantity - 1);
	}

	function removeItem(productId) {
		cart = cart.filter((item) => item.productId !== productId);
	}

	function clearCart() {
		cart = [];
		customerNit = '';
		paidAmount = '';
		localError = '';
	}

	function addByBarcode(event) {
		event.preventDefault();
		localError = '';

		const code = normalize(barcodeInput);
		if (!code) {
			localError = 'Ingresa o escanea un código de barras.';
			return;
		}

		const match = (data.products ?? []).find((product) => {
			const productBarcode = normalize(product.barcode);
			const productSku = normalize(product.sku);
			return productBarcode === code || productSku === code;
		});

		if (!match) {
			localError = `No se encontró producto para el código "${barcodeInput}".`;
			return;
		}

		addProduct(match, 1);
		barcodeInput = '';
	}

	function handleChargeSubmit(event) {
		localError = '';

		if (cart.length === 0) {
			event.preventDefault();
			localError = 'Agrega al menos un producto al carrito.';
			return;
		}

		customerNit = normalizeNit(customerNit);

		if (!isValidNit(customerNit)) {
			event.preventDefault();
			localError = 'NIT inválido. Debe ser CF o 9 dígitos.';
			customerNitInput?.focus();
			return;
		}

		const paid = Number(paidAmount);
		if (!Number.isFinite(paid) || paid <= 0) {
			event.preventDefault();
			localError = 'Ingresa un monto recibido válido.';
			return;
		}

		if (paid < cartTotal) {
			event.preventDefault();
			localError = 'El monto recibido no cubre el total de la venta.';
		}
	}

	const cartItemCount = $derived(cart.reduce((sum, item) => sum + item.quantity, 0));
	const cartTotal = $derived(Number(cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2)));
	const paidAmountNumber = $derived(Number(paidAmount));
	const changePreview = $derived.by(() => {
		if (String(paidAmount).trim() === '') return null;
		if (!Number.isFinite(paidAmountNumber)) return null;
		return Number((paidAmountNumber - cartTotal).toFixed(2));
	});
	const cartPayload = $derived(
		JSON.stringify(
			cart.map((item) => ({
				productId: item.productId,
				quantity: item.quantity
			}))
		)
	);
</script>

<h1 class="text-3xl font-bold">POS - Caja</h1>
<p class="nb-muted mt-1">Búsqueda inteligente, lector de código de barras y carrito rápido.</p>

{#if form?.error}
	<Alert variant="danger" title="Error al cobrar" class="mt-4">{form.error}</Alert>
{/if}

{#if localError}
	<Alert variant="warning" title="Revisa el ticket" class="mt-4">{localError}</Alert>
{/if}

{#if form?.success}
	<Alert variant="success" title="Venta registrada" class="mt-4">
		<p>{form.success}</p>
		{#if form.total}
			<p>
				Total: <strong>{money.format(form.total)}</strong> | Cambio:
				<strong>{money.format(form.change || 0)}</strong>
			</p>
		{/if}
		{#if form.saleId}
			<p class="mt-1">
				<a
					href={`/dashboard/pos/invoice?sale_id=${form.saleId}`}
					target="_blank"
					rel="noreferrer"
					class="font-semibold underline"
				>
					Generar / imprimir factura PDF
				</a>
			</p>
		{/if}
	</Alert>
{/if}

<section class="mt-6 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
	<Card>
		<h2 class="text-xl font-semibold">Buscar productos</h2>
		<p class="nb-muted mt-1 text-xs">
			Puedes buscar por nombre, SKU o código de barras. El scanner funciona como teclado: enfoca el
			campo y escanea.
		</p>

		<div class="mt-4 grid gap-3 md:grid-cols-2">
			<div>
				<label for="search" class="mb-1 block text-sm font-medium">Búsqueda inteligente</label>
				<Input
					id="search"
					bind:value={search}
					placeholder="Ej: paracetamol, ANL-001..."
				/>
			</div>

			<form onsubmit={addByBarcode}>
				<label for="barcode" class="mb-1 block text-sm font-medium">Scanner / Código</label>
				<div class="flex gap-2">
					<Input id="barcode" bind:value={barcodeInput} placeholder="Escanear código..." />
					<Button type="submit" variant="neutral">Agregar</Button>
				</div>
			</form>
		</div>

		<div class="nb-table-wrap mt-4 max-h-[28rem] overflow-auto">
			<table class="nb-table">
				<thead class="sticky top-0">
					<tr>
						<th>Producto</th>
						<th>Precio</th>
						<th>Stock</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#if filteredProducts.length === 0}
						<tr>
							<td colspan="4" class="text-center">Sin resultados</td>
						</tr>
					{:else}
						{#each filteredProducts as product}
							<tr>
								<td>
									<p class="font-semibold">{product.name}</p>
									<p class="nb-muted text-xs">
										SKU: {product.sku || '-'} | BAR: {product.barcode || '-'}
									</p>
								</td>
								<td>{money.format(product.sale_price)}</td>
								<td>{product.stock}</td>
								<td class="text-right">
									<Button type="button" size="xs" onclick={() => addProduct(product, 1)}>
										Agregar
									</Button>
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</Card>

	<Card>
		<div class="flex items-center justify-between">
			<h2 class="text-xl font-semibold">Ticket actual</h2>
			<Button type="button" variant="ghost" size="xs" onclick={clearCart}>Limpiar</Button>
		</div>

		<div class="nb-table-wrap mt-4 max-h-[24rem] overflow-auto">
			<table class="nb-table">
				<thead class="sticky top-0">
					<tr>
						<th>Producto</th>
						<th>Cant.</th>
						<th>Subtotal</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#if cart.length === 0}
						<tr>
							<td colspan="4" class="text-center">No hay productos en el carrito.</td>
						</tr>
					{:else}
						{#each cart as item}
							<tr>
								<td>
									<p class="font-semibold">{item.name}</p>
									<p class="nb-muted text-xs">{money.format(item.unitPrice)} c/u</p>
								</td>
								<td>
									<div class="flex items-center gap-1">
										<Button
											type="button"
											variant="neutral"
											size="xs"
											onclick={() => decrement(item.productId)}
										>
											-
										</Button>
										<Input
											type="number"
											min="1"
											max={item.stock}
											value={item.quantity}
											fullWidth={false}
											onchange={(event) => setQuantity(item.productId, event.currentTarget.value)}
											class="w-14 text-center"
										/>
										<Button
											type="button"
											variant="neutral"
											size="xs"
											onclick={() => increment(item.productId)}
										>
											+
										</Button>
									</div>
								</td>
								<td>{money.format(item.unitPrice * item.quantity)}</td>
								<td class="text-right">
									<Button
										type="button"
										variant="neutral"
										size="xs"
										onclick={() => removeItem(item.productId)}
									>
										Quitar
									</Button>
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>

		<form method="POST" action="?/charge" class="mt-4 space-y-3" onsubmit={handleChargeSubmit}>
			<input type="hidden" name="items_json" value={cartPayload} />

			<div class="grid gap-3 md:grid-cols-2">
				<div>
					<label for="customer_nit" class="mb-1 block text-sm font-medium">NIT cliente (CF o 9 dígitos)</label>
					<Input
						id="customer_nit"
						name="customer_nit"
						bind:value={customerNit}
						bind:this={customerNitInput}
						placeholder="CF o 123456789"
						required
					/>
				</div>
				<div>
					<label for="paid_amount" class="mb-1 block text-sm font-medium">Monto recibido</label>
					<Input
						id="paid_amount"
						name="paid_amount"
						type="number"
						step="0.01"
						min="0"
						bind:value={paidAmount}
						required
					/>
				</div>
			</div>

			<div class="nb-card nb-card-compact" style="background: color-mix(in srgb, var(--main) 12%, white)">
				<div class="flex items-center justify-between text-sm">
					<span>Unidades</span>
					<Badge variant="neutral">{cartItemCount}</Badge>
				</div>
				<div class="mt-1 flex items-center justify-between text-lg font-semibold">
					<span>Total</span>
					<span>{money.format(cartTotal)}</span>
				</div>
				<div class="mt-1 flex items-center justify-between text-sm">
					<span>Cambio estimado</span>
					<strong class={changePreview !== null && changePreview < 0 ? 'text-red-600' : ''}>
						{changePreview === null ? '-' : money.format(changePreview)}
					</strong>
				</div>
			</div>

			<Button type="submit" size="lg" class="w-full" disabled={cart.length === 0}>Cobrar ticket</Button>
		</form>
	</Card>
</section>
