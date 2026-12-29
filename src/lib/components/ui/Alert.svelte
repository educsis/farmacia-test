<script>
	let { variant = 'neutral', title = '', class: className = '', children, ...rest } = $props();

	/** @type {Record<string, string>} */
	const variantClasses = {
		neutral: 'nb-alert-neutral',
		success: 'nb-alert-success',
		warning: 'nb-alert-warning',
		danger: 'nb-alert-danger'
	};
</script>

<div
	role="alert"
	class={`nb-alert ${variantClasses[variant] ?? variantClasses.neutral} ${className}`}
	{...rest}
>
	{#if title}
		<p class="nb-alert-title">{title}</p>
	{/if}
	<div class="nb-alert-content">
		{@render children?.()}
	</div>
</div>
