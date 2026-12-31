# Overworld

A single-file, offline fantasy overworld and wagon-journey game. No build step, no server code: `index.html` is the whole game.

## Host it on GitHub Pages (free)
1. Create a GitHub repo (e.g. `overworld`), then upload `index.html` and this README (Add file > Upload files).
2. Repo Settings > Pages > Build and deployment: Source = "Deploy from a branch", Branch = `main`, folder = `/ (root)`. Save.
3. After a minute the game is live at `https://YOUR-USERNAME.github.io/overworld/`.
4. To update: upload a new `index.html` over the old one (commit). The site refreshes by itself.

## Link it from your own site
Link or embed it: `<a href="https://YOUR-USERNAME.github.io/overworld/">Play Overworld</a>`, or
`<iframe src="https://YOUR-USERNAME.github.io/overworld/" style="width:100%;height:90vh;border:0"></iframe>`.

## Or upload straight to your web host
Put `index.html` in a folder such as `/overworld/` via your host's file manager or FTP. It then plays at `yourdomain.com/overworld/`.

## Saves
Games are saved by name in the player's own browser (localStorage). They stay on that device and browser, and are lost if the player clears site data. "Export file" in the Save window downloads a backup; "Import file" in the Load window restores it, including on another device.
