<script>
	let { class: className = '', compact = false, children, ...rest } = $props();
</script>

<section class={`nb-card ${compact ? 'nb-card-compact' : ''} ${className}`} {...rest}>
	{@render children?.()}
</section>
