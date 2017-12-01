import {createParallax, startParallax} from "./parallax";

const page = document.getElementById('page');
if (page) {
	startParallax(createParallax(page));
	page.focus(); // Without this, keyboard scrolling (space, arrows) wouldn't reach .page
} else {
	console.error("Cannot get #page");
}
