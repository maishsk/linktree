# linktree

A personal links page for Maish Saidel-Keesing: a self-hosted replacement for linktr.ee/maishsk, styled with the same palette and fonts as [blog.technodrone.cloud](https://blog.technodrone.cloud/).

Plain HTML, CSS and a little JavaScript. No framework, no build step.

## Layout

| Path | What it is |
|---|---|
| `index.html` | The page: hero, social icons, link buttons, latest posts, recent talks |
| `assets/css/style.css` | Styles. The palette tokens at the top are copied from the blog's dark and light themes |
| `assets/js/main.js` | Theme toggle, share button, and rendering of `data/feed.json` |
| `assets/img/hero.jpg` | The hero photo. Replace it with a 1200px or larger, square or portrait image |
| `data/feed.json` | Latest blog posts and recent talks (generated) |
| `scripts/update-feeds.mjs` | Builds `data/feed.json` from the blog RSS feed and the blog homepage's "Recent Talks" section |
| `.github/workflows/deploy.yml` | Deploys to GitHub Pages on push and once a day, refreshing the feed first |

## Run locally

```sh
node scripts/update-feeds.mjs   # refresh posts and talks (optional)
python3 -m http.server 8000     # then open http://localhost:8000
```

## Edit links

The social icons and link buttons are plain HTML in `index.html`. Copy an existing `<li>` and change its URL, title and icon. Icons are SVG symbols at the top of `<body>` (`#i-linkedin`, `#i-x`, `#i-github`, `#i-youtube`, `#i-rss`, `#i-globe`, `#i-pen`, `#i-calendar`).

## Deploy

1. Push to `main` on GitHub.
2. In the repo settings, under **Pages**, set **Source** to **GitHub Actions**.
3. For a custom domain (for example `links.technodrone.cloud`), add it under **Pages**, add a `CNAME` DNS record pointing to `maishsk.github.io`, and update the `canonical`, `og:url`, `og:image` and JSON-LD URLs in `index.html`.
