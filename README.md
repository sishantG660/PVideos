# PVideos

A YouTube-style, single-creator video site for GitHub Pages.

- **Visitors can only watch**: browse, search, filter by category, like/save on their own device, and share links. There is no public upload form.
- **Only the owner can upload**: publishing is protected by the repository owner's GitHub account. Only the signed-in owner can add video files or edit `videos.json`. No password is stored in the website code (a password in static site code would be visible to everyone and would not be real protection).

## Publish a video

Open the site's **Owner studio** (`#/studio`) and follow the 3 steps:

1. Small video: upload an MP4/WebM into the `videos/` folder on GitHub.
   Large video: upload it to your own YouTube channel and use its link instead — viewers still watch it on this site.
2. Fill in the Owner studio form to build an updated `videos.json`, then download it.
3. Upload that `videos.json` to the repository root, replacing the old one. GitHub Pages republishes automatically.

## Size limits to know

- GitHub browser uploads: **25 MiB per file**.
- GitHub blocks files larger than **100 MiB**.
- A published GitHub Pages site may be no larger than **1 GB**, with a soft bandwidth limit of **100 GB/month**.

So keep repository videos short and small, and use YouTube links for large videos.

## Files

- `index.html`, `styles.css`, `app.js` — the website
- `videos.json` — channel info and the video list (the owner edits this to publish)
- `videos/` — small MP4/WebM files uploaded by the owner

The two entries marked **DEMO** in `videos.json` are sample films (Blender Foundation) for testing the player. Delete them when publishing your own videos.

## Deploy on GitHub Pages

Repository **Settings → Pages → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save**.
The site will be live at `https://sishantg660.github.io/pvideos/`.
