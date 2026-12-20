# Algorand Node Visualizer

A localhost view of this computer's Algorand node.

The sky stays quiet on purpose. A small burst means this node cast a vote. A medium burst means this node proposed a block. A grand burst means this node won a block proposal. The red antenna lights mean a new block was created. Blue windows show network votes arriving. Amber windows show a network proposal. The sailboat shows the no-block chance: it starts on the left at 100%, reaches the right at 1%, and sinks at 0%. When this node sends a heartbeat, the moon fades into a softly beating heart for five minutes, then fades back.

Style, view, graphics, color scheme, and the test animations are in the tray menu under **Settings**. Slop, Pixel, and Voxel are the three styles. 16:9 is the 1920×1080 look. 4:1 reshapes the skyline for a short, wide screen. 21:9 keeps tower size close to the 16:9 look and uses the extra width for more skyline. If you have not picked a view yet, a very wide short screen opens in 4:1, an ultrawide screen opens in 21:9, and other screens open in 16:9. Slop is the smooth skyline from before the pixel version. Frame rate can be 15, 30, 60, or 120. Particles can be Few, Normal, or Many. Reflections can be Off, Soft, or Full. The usual look is 30 frames, Normal particles, and Full reflections.

Color schemes are Twilight, Dawn, Daylight, and Dusk. Keep one scheme, or let the colors follow the time of day. Each scheme can have its own start and end time, and a range can cross midnight. Scheme changes fade over about six seconds. Activity colors stay the same in every scheme.

On this Linux desktop, Settings also has **Use as desktop background**. That puts the live skyline behind windows. **Stop desktop background** turns it off. The background uses the same style, view, and color scheme as the browser view.

The chosen style, view, graphics, and color scheme are remembered on this computer.

The node comes first. This app only reads. It does not change node settings, lock node files, or raise logging. This first version looks for the node in `/usr/share/func/algorand`.

## Open it

1. Leave the Algorand node running.
2. Start the tray with `python3 tray/tray.py` from this folder. That starts the watcher and opens the skyline.
3. Click the Node Visualizer icon near the clock for **Settings**, **Stop**, or to open the skyline again.
4. Choose **Stop** when you want the watcher off.

The app does not start when you log in. **Close tray** only hides the icon. It does not stop the watcher. Start the tray again to bring the icon back.

The watcher can also be started with `./run.sh`. The page is [http://127.0.0.1:8765](http://127.0.0.1:8765).

## Other computer

The node and the reader stay on this computer. Another computer on the same home network can open the skyline in a browser.

1. Start the watcher on this computer.
2. Open tray **Settings** and find **Other computer**. That shows the address and password.
3. On the other computer, open that address and enter the password.

This computer does not need a password. The other computer does. The node token stays on this computer. Do not open this page to the internet.

## InfoPanel sharing

If InfoPanel is open, install plugin **1.9.21** so the visualizer can reuse the status InfoPanel already fetched. Until that plugin is installed, the visualizer will not copy InfoPanel's 2-second node polls.

The plugin source is in `plugin/`. The plugin zip is `InfoPanel.Algorand.Linux.zip` in this folder.
