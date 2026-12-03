# simple-scroll-parallax

A technical demo for our dev team: the same GPU-accelerated parallax effect, built two ways on one page:

- **JS**: layers moved with `translate3d` on each animation frame.
- **Pure CSS**: with `perspective`, no JS at all.

## Run it

Requires Node 8.

```
npm install
npm run dev
```

Then open http://localhost:8080.

## Update 2026

This demo is not compatible with recent versions of Node. To run it with Node 8 using FNM:

```
fnm exec --using=8.9.1 npm i
fnm exec --using=8.9.1 npm run dev
```
