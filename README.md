# Algorand Node Visualizer

A view of Algorand node activity as a skyline.

The sky stays quiet on purpose. A small burst means this node cast a vote. A medium burst means this node proposed a block. A grand burst means this node won a block proposal. The red antenna lights mean a new block was created. Blue windows show network votes arriving. Amber windows show a network proposal. The sailboat shows the no-block chance: it starts on the left at 100%, reaches the right at 1%, and sinks at 0%. When this node sends a heartbeat, the moon fades into a softly beating heart for five minutes, then fades back.

Style, view, graphics, color scheme, and the test animations are in the tray menu under **Settings**. Slop, Pixel, and Voxel are the three styles. 16:9 is the 1920×1080 look. 4:1 reshapes the skyline for a short, wide screen. 21:9 keeps tower size close to the 16:9 look and uses the extra width for more skyline. If you have not picked a view yet, a very wide short screen opens in 4:1, an ultrawide screen opens in 21:9, and other screens open in 16:9. Slop is the smooth skyline from before the pixel version. Frame rate can be 15, 30, 60, or 120. Particles can be Few, Normal, or Many. Reflections can be Off, Soft, or Full. The usual look is 30 frames, Normal particles, and Full reflections.

Color schemes are Twilight, Dawn, Daylight, and Dusk. Keep one scheme, or let the colors follow the time of day. Each scheme can have its own start and end time, and a range can cross midnight. Scheme changes fade over about six seconds. Activity colors stay the same in every scheme.

The chosen style, view, graphics, and color scheme are remembered.

The node comes first. This app only reads. It does not change node settings, lock node files, or raise logging.

## Windows

This Windows copy can do two jobs:

- Watch a FUNC node on this computer. It looks in the usual FUNC folder, `C:\ProgramData\FUNC\algorand`, and follows a moved data folder if FUNC left a pointer.
- Show and control the Linux computer on this home network. The Linux computer still watches the node. This computer remembers the address and password, opens the skyline, and can change the same settings.

### Open it

1. Double-click **Start Node Visualizer**.
2. Click the Node Visualizer icon near the clock.
3. Open **Settings**.
4. Choose **This computer** or **Linux computer**.
5. For the Linux computer, enter the address and the password from that computer, then click **Connect**.
6. Choose **Open skyline** to see it again later. The saved password is used, so the password page should not appear.
7. Choose **Stop** when you want this computer to stop watching or disconnect.

Settings has **Start when this PC starts**. Turn that on if this computer should reconnect to the Linux skyline after you log in and put it back on the desktop. The Linux computer needs to stay on. **Close tray** only hides the icon. It does not stop a local watcher. Start the tray again to bring the icon back.

If InfoPanel is open on this computer, install Algorand plugin **1.9.21** so the visualizer can reuse the status InfoPanel already fetched.

### Desktop background

Settings has **Use as desktop background**. That puts the live skyline behind windows and desktop icons. **Stop desktop background** turns it off.

On Windows this is a live window behind the desktop, not a normal still wallpaper. After sleep, a display change, or some Windows updates, turn it on again if it disappears. Fullscreen apps cover it. The usual view is still **Open skyline**.

## Linux

This Linux copy can do two jobs:

- Watch a FUNC node on this computer. It looks in `/usr/share/func/algorand`.
- Show and control another computer on this home network. That other computer still watches the node. This computer remembers the address and password, opens the skyline, and can change the same settings.

On Linux, start the tray with `python3 tray/tray.py` from this folder. Settings also has **Use as desktop background** for that Linux desktop.

1. Leave the Algorand node running if this computer is watching the node.
2. Start the tray with `python3 tray/tray.py`.
3. Click the Node Visualizer icon near the clock and open **Settings**.
4. Choose **This computer** or **Other computer**.
5. For the other computer, enter the address and the password from that computer, then click **Connect**.
6. Choose **Open skyline** to see it again later. The saved password is used, so the password page should not appear.
7. Choose **Stop** when you want this computer to stop watching or disconnect.

Settings has **Start when this computer starts**. Turn that on if this computer should start the skyline again after you log in. If **Other computer** is selected, it reconnects and can put that skyline back on the desktop. The other computer needs to stay on.

The watcher can also be started with `./run.sh`. The page on this computer is [http://127.0.0.1:8765](http://127.0.0.1:8765).

## Other computer

The node and the reader stay on the computer that is watching the node. Another computer on the same home network can open the skyline in a browser.

1. Start the watcher on the node computer.
2. Open tray **Settings** and find **Share with another computer**. That shows the address and password.
3. On the other computer, open that address and enter the password.

The node computer does not need a password. The other computer does. The node token stays on the node computer. Do not open this page to the internet.

The Windows app can do that sign-in for you when **Linux computer** is selected. The Linux app can do the same when **Other computer** is selected. Both apps live in this one project.

## InfoPanel sharing

If InfoPanel is open, install plugin **1.9.21** so the visualizer can reuse the status InfoPanel already fetched. Until that plugin is installed, the visualizer will not copy InfoPanel's 2-second node polls.

The Linux plugin source is in `plugin/`. The Linux plugin zip is `InfoPanel.Algorand.Linux.zip` in this folder.
