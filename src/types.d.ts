type Layer = {
	el: HTMLElement;
	speed: number; // Speed from data-speed (between 0 and 1)
	k: number; // Speed actually applied (0 when the user prefers reduced motion)
	y: number; // Last translation written, to skip redundant style writes
};

export type Section = {
	el: HTMLElement;
	layers: Layer[];
	top: number;
	bottom: number;
	rest: number;
};

export type ParallaxState = {
	scroller: HTMLElement;
	sections: Section[];
	viewportHeight: number;
	pixelRatio: number;
	motion: number; // 0 when the user prefers reduced motion, 1 otherwise
	frameRequested: boolean;
	measureRequested: boolean;
};
