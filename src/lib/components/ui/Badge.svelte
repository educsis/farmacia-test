<script>
	let { variant = 'default', class: className = '', children, ...rest } = $props();

	/** @type {Record<string, string>} */
	const variantClasses = {
		default: 'nb-badge-default',
		neutral: 'nb-badge-neutral',
		success: 'nb-badge-success',
		warning: 'nb-badge-warning',
		danger: 'nb-badge-danger'
	};
</script>

<span class={`nb-badge ${variantClasses[variant] ?? variantClasses.default} ${className}`} {...rest}>
	{@render children?.()}
</span>
