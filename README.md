# Algorand Node Visualizer

A skyline view of Algorand node activity.

A small firework means this node cast a vote. A medium firework means this node proposed a block. Grand multiple fireworks means this node won a block proposal, and a UFO pulls a banner across the screen with block/reward details.

The red antenna lights mean a new block was created. Blue windows show network votes seen by the node. Amber windows show a network proposal seen by the node. The boat shows the node's current no-block probability (boat at the far left means 100%, far right means 1%, the boat sinks if you hit 0%) . When this node sends a heartbeat, the moon/sun becomes a beating heart for one minute. Ducks on the right half of the water show how many blocks this node has won. Each duck is one win. White ducks are the usual ones, and every fifth duck is a mallard. In Settings, under Ducks, choose Disable, 24h, 7D, or Month, and the time of day the count resets. Disable hides the ducks. When the count resets, the ducks swim off to the right.

This app only reads. It does not change node settings, lock node files, or raise logging.

## What it can do

Each PC with the app can do any of these:

- Watch the ALGOD node on that same computer.
- Show and control the visualizer on another computer on the home network. Either machine can be the node host. Windows can watch the node while Linux shows the skyline, or Linux can watch the node while Windows shows the skyline.
- Follow one or more public Algorand node addresses for visualization data. This uses chunks of delayed public data spread out over a 3 second window, rather than a live stream of local data. Public address visualization does not need a local node to work.

## Install on Windows

1. Install [Python](https://www.python.org/downloads/) if it is not already on this PC.
2. Download this project and open the folder.
3. Double-click **Start Node Visualizer**.

The first start installs the small Windows pieces it needs.

## Install on Linux

1. Install Python 3 and the desktop pieces the tray uses:

```bash
sudo apt install python3 python3-gi gir1.2-gtk-3.0 gir1.2-ayatanaappindicator3-0.1 gir1.2-webkit2-4.1
```

2. Download this project and open a terminal in that folder.
3. Start the tray:

```bash
python3 tray/tray.py
```


## Use it

1. In **Settings**, under **Where the node data comes from**, choose **This computer**, **Local network PC**, or **Public address**.
2. For **This computer**, leave the FUNC node running if this machine is the node host.
3. For **Local network PC**, enter that computer's address and the password from its Settings, then click **Connect**.
4. For **Public address**, enter the Algorand address, then click **Use these addresses**. Separate more than one address with a comma.
5. Choose **Open skyline** to see it the visualizer in browser.

**This computer** looks for the node in `C:\ProgramData\FUNC\algorand` on Windows and `/usr/share/func/algorand` on Linux, but a custom directory can be set if needed. In **Settings**, choose that **Node folder**, then click **Use this folder**.

Settings also has style, aspect ratio, color scheme, frame rate, particles, and reflections. Desktop is the usual full-screen skyline. Banner is for a short, wide screen. **Use as desktop background** puts the live skyline behind the desktop. **Start when this computer starts** brings it back after you log in.

## Share with another computer

The node host gathers the node data and shares it over your local network. The other computer can run the visualizer using this local stream of data.

1. Start Node Visualizer on the node host.
2. On that host, open **Settings** and find the share address and password.
3. On the other computer, choose **Local network PC**, enter that address and password, then click **Connect**.
(You DO NOT need to have the Node Visualizer app installed on the visualizer PC in this setup. You can simply open the URL provided by the host PC and enter the password. But using the visualizer as your desktop background or using 'start on startup' will require having the app installed)

## InfoPanel

InfoPanel is an open source app that lets you build custom PC hardware monitor windows/screens. The Windows version that works with most USB panel screens can be found here: https://github.com/emaspa/infopanel-1
and the Linux version here: https://github.com/emaspa/InfoPanel-linux

The [Algorand InfoPanel Plugin](https://github.com/childrenofbert/AlgorandInfoPanel) adds various Algorand price data and local node data feeds as available sensors in InfoPanel. If InfoPanel with the Algorand Plugin is running on the same PC as the Node Visualizer, the visualizer app will get its data from the InfoPanel feed rather than fetching duplicate data. If InfoPanel is not running, the visualizer reads the local node itself. (InfoPanel is not used at all when visualizing a public node address, only for local node data)

To install the InfoPanel plugin, download the zip, then in InfoPanel open **Plugins**, choose **Import Plugin**, and select the zip. Do not unzip it first. Use `InfoPanel.Algorand.zip` on Windows and `InfoPanel.Algorand.Linux.zip` on Linux.
