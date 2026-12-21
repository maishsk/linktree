#!/usr/bin/env node
// Fetches the latest blog posts (Hugo RSS) and the "Recent Talks" cards from the
// blog homepage, and writes data/feed.json for the page to render.
// No dependencies; Node 18+.
// If a source fails, the previous data for that source is kept.

import { readFile, writeFile, mkdir } from "node:fs/promises";

const BLOG_FEED = "https://blog.technodrone.cloud/posts/index.xml";
const BLOG_HOME = "https://blog.technodrone.cloud/";
const OUT = new URL("../data/feed.json", import.meta.url);
const MAX_POSTS = 3;
const MAX_TALKS = 3;

const NAMED = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…", mdash: "—", ndash: "–",
};
function decode(s) {
  // Hugo double-encodes (e.g. &amp;rsquo;), so decode until stable.
  let prev;
  do {
    prev = s;
    s = s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] === "#") {
        const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      return NAMED[e.toLowerCase()] ?? m;
    });
  } while (s !== prev);
  return s;
}
const strip = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "").trim();
const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decode(strip(m[1])) : "";
};
// Matches an element by class, e.g. <h3 class=talk-title>...</h3> (Hugo minifies away quotes).
const byClass = (html, cls) => {
  const m = html.match(new RegExp(`<(\\w+)[^>]*class="?${cls}"?[^>]*>([\\s\\S]*?)</\\1>`));
  return m ? decode(strip(m[2])) : "";
};

async function get(url) {
  const res = await fetch(url, { headers: { "user-agent": "linktree-feed-updater" } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

async function blogPosts() {
  const xml = await get(BLOG_FEED);
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, MAX_POSTS).map(([, it]) => ({
    title: tag(it, "title"),
    url: tag(it, "link"),
    date: new Date(tag(it, "pubDate")).toISOString(),
    description: tag(it, "description"),
  }));
}

async function recentTalks() {
  const html = await get(BLOG_HOME);
  return [...html.matchAll(/<a class="talk-card[^"]*"\s+href=("[^"]*"|[^\s>]+)[^>]*>([\s\S]*?)<\/a>/g)]
    .map(([, href, card]) => {
      const thumb = (card.match(/<img[^>]+src="?([^"\s>]+)/) || [])[1] || "";
      const yt = thumb.match(/ytimg\.com\/vi\/([\w-]{11})\//);
      return {
        title: byClass(card, "talk-title"),
        event: byClass(card, "talk-event"),
        year: byClass(card, "card__kicker"),
        // Link straight to the recording when there is one, otherwise to the talks page.
        url: yt ? `https://www.youtube.com/watch?v=${yt[1]}` : new URL(href.replace(/"/g, ""), BLOG_HOME).href,
        thumbnail: thumb,
      };
    })
    .filter((t) => t.title)
    .slice(0, MAX_TALKS);
}

let previous = { posts: [], talks: [] };
try { previous = JSON.parse(await readFile(OUT, "utf8")); } catch {}

const [posts, talks] = await Promise.allSettled([blogPosts(), recentTalks()]);
for (const [name, r] of [["blog posts", posts], ["talks", talks]]) {
  if (r.status === "rejected") console.warn(`warn: ${name} feed failed, keeping previous data: ${r.reason}`);
}

const out = {
  updated: new Date().toISOString(),
  posts: posts.status === "fulfilled" && posts.value.length ? posts.value : previous.posts,
  talks: talks.status === "fulfilled" && talks.value.length ? talks.value : previous.talks ?? [],
};
await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(OUT, JSON.stringify(out, null, 2) + "\n");
console.log(`wrote data/feed.json: ${out.posts.length} posts, ${out.talks.length} talks`);
