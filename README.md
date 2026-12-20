# Algorand Node Visualizer

A skyline view of Algorand node activity.

The sky stays quiet on purpose. A small burst means this node cast a vote. A medium burst means this node proposed a block. A grand burst means this node won a block proposal. The red antenna lights mean a new block was created. Blue windows show network votes. Amber windows show a network proposal. The sailboat shows the no-block chance. When this node sends a heartbeat, the moon becomes a beating heart for one minute.

This app only reads. It does not change node settings, lock node files, or raise logging.

## What it can do

Each computer can do any of these:

- Watch the FUNC node on that same computer.
- Show and control the visualizer on another computer on the home network. Either machine can be the node host. Windows can watch the node while Linux shows the skyline, or Linux can watch the node while Windows shows the skyline.
- Follow one or more public Algorand addresses. This does not need a local node.

## Install on Windows

1. Install [Python](https://www.python.org/downloads/) if it is not already on this PC.
2. Download this project and open the folder.
3. Double-click **Start Node Visualizer**.
4. Click the Node Visualizer icon near the clock, then open **Settings**.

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

4. Click the Node Visualizer icon near the clock, then open **Settings**.

## Use it

1. In **Settings**, under **Where the node data comes from**, choose **This computer**, **Local network PC**, or **Public address**.
2. For **This computer**, leave the FUNC node running if this machine is the node host.
3. For **Local network PC**, enter that computer's address and the password from its Settings, then click **Connect**.
4. For **Public address**, enter the Algorand address, then click **Use these addresses**. Separate more than one address with a comma.
5. Choose **Open skyline** to see it again later.

**This computer** looks for the node in `C:\ProgramData\FUNC\algorand` on Windows and `/usr/share/func/algorand` on Linux.

Settings also has style, aspect ratio, color scheme, frame rate, particles, and reflections. Desktop is the usual full-screen skyline. Banner is for a short, wide screen. **Use as desktop background** puts the live skyline behind the desktop. **Start when this computer starts** brings it back after you log in.

## Share with another computer

The node host runs the visualizer. The other computer can open that skyline.

1. Start Node Visualizer on the node host.
2. On that host, open **Settings** and find the share address and password.
3. On the other computer, choose **Local network PC**, enter that address and password, then click **Connect**.

A browser on the home network can also open the share address and enter the password. The node host itself does not need a password. Do not open this page to the internet. The node token stays on the node host.

## InfoPanel

InfoPanel is optional. If it is open on the node host, install Algorand plugin **1.9.21** so the visualizer can reuse the status InfoPanel already fetched.

Get the Windows and Linux plugin files from [AlgorandInfoPanel](https://github.com/childrenofbert/AlgorandInfoPanel). Download the zip for that computer, then in InfoPanel open **Plugins**, choose **Import Plugin**, and select the zip. Do not unzip it first.

Use `InfoPanel.Algorand.zip` on Windows and `InfoPanel.Algorand.Linux.zip` on Linux.
