export function clamp(value: number, min: number, max: number): number {
	return value < min ? min : value > max ? max : value;
}

export function toArray<T extends Element>(list: NodeListOf<T>): T[] {
	return Array.prototype.slice.call(list);
}

/**
 * Passive listeners let the browser scroll without waiting for our JS
 */
export function passiveOption(): boolean | AddEventListenerOptions {
	let supported = false;
	try {
		const options = Object.defineProperty({}, 'passive', {
			get: function () {
				supported = true;
				return true;
			}
		});
		const noop = function () {};
		window.addEventListener('test', noop, options);
		window.removeEventListener('test', noop, options);
	} catch (e) {
		// Old browser: the third argument is a boolean
	}
	return supported ? { passive: true } : false;
}
