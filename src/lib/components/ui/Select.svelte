<script>
	let { value = undefined, class: className = '', children, ...rest } = $props();
</script>

<select value={value} class={`nb-select ${className}`} {...rest}>
	{@render children?.()}
</select>
