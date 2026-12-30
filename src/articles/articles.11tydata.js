// Per-article page data, computed from each article's own frontmatter.
//
// Why this file exists: the share-preview tags (title, description,
// image) are printed in the page <head> by the base layout. A value
// set with {% set %} inside the article layout never reaches the base
// layout, so every article used to fall back to the site icon. Data
// computed here is visible to every layout, so the tags fill in
// correctly. Plain strings are returned (not template strings) so the
// layout escapes them exactly once.
const SITE = "https://readjameswolfe.com";
const DEFAULT_OG = SITE + "/assets/og/og-default.png";

function isImageFile(image) {
  if (!image) return false;
  return /\.(png|jpe?g|webp|gif|svg)$/i.test(image) || image.includes("/");
}

module.exports = {
  eleventyComputed: {
    pageTitle: (data) => `${data.title} — Read James Wolfe`,
    pageDescription: (data) =>
      String(data.excerpt || "").replace(/\s+/g, " ").trim() ||
      "Helping weary Christians find comfort and confidence in Christ.",
    ogImage: (data) => {
      if (!isImageFile(data.image)) return DEFAULT_OG;
      const clean = String(data.image).replace(/^\/+/, "");
      return `${SITE}/img.php?src=${encodeURIComponent(clean)}&w=1200`;
    }
  }
};
