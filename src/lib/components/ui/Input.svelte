<script>
	let { value = $bindable(''), fullWidth = true, class: className = '', ...rest } = $props();
</script>

<input bind:value class={`nb-input ${fullWidth ? 'nb-input-full' : ''} ${className}`} {...rest} />
