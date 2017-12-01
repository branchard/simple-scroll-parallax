import {ParallaxState, Section} from "./types";
import {clamp, toArray, passiveOption} from "./utils";

const SECTION_SELECTOR = '[data-parallax]';
const LAYER_SELECTOR = '[data-speed]';

/**
 * Builds the initial state for a scroller, without touching the page yet
 */
export function createParallax(scroller: HTMLElement): ParallaxState {
	return {
		scroller: scroller,
		sections: readSections(scroller),
		viewportHeight: 0,
		pixelRatio: 1,
		motion: 1,
		frameRequested: false,
		measureRequested: false
	};
}

/**
 * Listens to scroll, resize and reduced motion changes, then places the layers a first time
 */
export function startParallax(state: ParallaxState): void {
	/**
	 * Runs once per animation frame: measures again if needed, then moves the layers
	 */
	function frame(): void {
		state.frameRequested = false;
		if (state.measureRequested) {
			state.measureRequested = false;
			measure(state);
		}
		update(state);
	}

	/**
	 * Schedules a frame, unless one is already pending
	 */
	function requestFrame(): void {
		if (!state.frameRequested) {
			state.frameRequested = true;
			window.requestAnimationFrame(frame);
		}
	}

	/**
	 * Passive scroll listener: does no work itself, only asks for a frame
	 */
	function onScroll(): void {
		requestFrame();
	}

	/**
	 * Layout may have changed: measures again on the next frame
	 */
	function onResize(): void {
		state.measureRequested = true;
		requestFrame();
	}

	const passive = passiveOption();
	state.scroller.addEventListener('scroll', onScroll, passive);
	window.addEventListener('resize', onResize, passive);
	window.addEventListener('load', onResize); // Web fonts and late styles can move sections around

	if (window.matchMedia) {
		const query = window.matchMedia('(prefers-reduced-motion: reduce)');
		query.addListener(function () {
			state.motion = query.matches ? 0 : 1;
			onResize();
		});
		state.motion = query.matches ? 0 : 1;
	}

	measure(state);
	update(state);
}

/**
 * Finds the parallax sections inside the scroller, and their layers with their data-speed
 */
function readSections(scroller: HTMLElement): Section[] {
	return toArray(scroller.querySelectorAll(SECTION_SELECTOR)).map(function (el) {
		const layers = toArray(el.querySelectorAll(LAYER_SELECTOR)).map(function (layerEl) {
			const speed = clamp(parseFloat(layerEl.getAttribute('data-speed') || '') || 0, 0, 1);
			return { el: layerEl as HTMLElement, speed: speed, k: speed, y: NaN };
		});
		return { el: el as HTMLElement, layers: layers, top: 0, bottom: 0, rest: 0 };
	});
}

/**
 * Caches section positions and gives every layer the exact size it needs to cover its section during the whole time the section is on screen
 */
function measure(state: ParallaxState): void {
	// -- Reads
	const scroller = state.scroller;
	const scrollY = scroller.scrollTop;
	const vh = scroller.clientHeight;
	const maxScroll = Math.max(0, scroller.scrollHeight - vh);
	// Section rects are relative to the browser viewport, not the scroller
	const offset = scrollY - scroller.getBoundingClientRect().top;
	const sections = state.sections;
	const heights: number[] = [];

	state.viewportHeight = vh;
	state.pixelRatio = window.devicePixelRatio || 1;

	for (let i = 0; i < sections.length; i++) {
		const rect = sections[i].el.getBoundingClientRect();
		sections[i].top = rect.top + offset;
		sections[i].bottom = rect.bottom + offset;
		heights.push(rect.height);
	}

	// -- Writes
	for (let i = 0; i < sections.length; i++) {
		const section = sections[i];
		const T = section.top;
		const H = heights[i];

		// Scroll range during which the section is visible.
		const sMin = clamp(T - vh, 0, maxScroll);
		const sMax = clamp(T + H, 0, maxScroll);
		const rest = clamp(T + (H - vh) / 2, 0, maxScroll);
		section.rest = rest;

		// For a layer at translateY((s - rest) * k), its top edge is the most exposed when the section top meets the viewport top (s = T), and its
		// bottom edge when both bottoms meet (s = T + H - vh)
		const sTop = clamp(T, sMin, sMax);
		const sBottom = clamp(T + H - vh, sMin, sMax);

		for (let j = 0; j < section.layers.length; j++) {
			const layer = section.layers[j];
			const k = layer.speed * state.motion;
			const top = Math.max(0, sTop - T) - k * (sTop - rest);
			const bottom = Math.min(H, sBottom + vh - T) - k * (sBottom - rest);
			const layerTop = Math.floor(top) - 1; // 1px of slack on both sides for pixel snapping
			const style = layer.el.style;
			style.top = layerTop + 'px';
			style.height = Math.ceil(bottom) + 1 - layerTop + 'px';
			layer.k = k;
			layer.y = NaN;
		}
	}
}

/**
 * Moves the layers of visible sections for the current scroll position, writing only what changed
 */
function update(state: ParallaxState): void {
	const scrollY = state.scroller.scrollTop;
	const viewportBottom = scrollY + state.viewportHeight;
	const ratio = state.pixelRatio;
	const sections = state.sections;

	for (let i = 0; i < sections.length; i++) {
		const section = sections[i];
		if (viewportBottom <= section.top || scrollY >= section.bottom) {
			continue;
		}

		const delta = scrollY - section.rest;
		const layers = section.layers;

		for (let j = 0; j < layers.length; j++) {
			const layer = layers[j];
			const y = Math.round(delta * layer.k * ratio) / ratio; // Snap to the device pixel grid: crisp edges, and fewer writes
			if (y !== layer.y) {
				layer.y = y;
				layer.el.style.transform = 'translate3d(0,' + y + 'px,0)';
			}
		}
	}
}
