<script>
	let { variant = 'default', size = 'md', class: className = '', children, ...rest } = $props();

	/** @type {Record<string, string>} */
	const variantClasses = {
		default: 'nb-btn-primary',
		neutral: 'nb-btn-neutral',
		outline: 'nb-btn-outline',
		danger: 'nb-btn-danger',
		ghost: 'nb-btn-ghost'
	};

	/** @type {Record<string, string>} */
	const sizeClasses = {
		xs: 'nb-btn-xs',
		sm: 'nb-btn-sm',
		md: 'nb-btn-md',
		lg: 'nb-btn-lg'
	};
</script>

<button
	class={`nb-btn ${variantClasses[variant] ?? variantClasses.default} ${sizeClasses[size] ?? sizeClasses.md} ${className}`}
	{...rest}
>
	{@render children?.()}
</button>
