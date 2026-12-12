# Walk with Jesus
A pixel 2.5D adventure game that follows Jesus's ministry through the Gospels, with Scripture-based puzzles

## Run it

The game is plain HTML and JavaScript. Browsers block loading the verse files from a `file://` page, so serve the folder locally:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Click or press a key to start the sound (browsers block it until then). Arrow keys or the mouse move through the menu, Enter picks, Esc leaves Options.

## Your character

Start Game opens a character creator. You play as your own young follower from Galilee (name, home town, trade, skin, hair, beard, robe and belt), who writes an "orderly account" of what they witness (Luke 1:1-4). Each trade gives one small ability: a fisher jumps higher, a shepherd runs faster, a potter floats longer, and a carpenter picks up pages from farther away. The character is saved with the game in `wwj.save.player`.

In the levels Jesus walks ahead to each story event and speaks only Scripture. Called disciples follow him. Code: `js/player.js` (data and abilities), `js/creator.js` (the screen), and the guide in `js/story.js`.

## Level 1: Fishers of Men

Start Game opens Level 1, based on Luke 5:1-11, Matthew 4:18-22 and Mark 1:16-20. Walk the shore through the crowd to Simon's boat, teach from it, let down the nets in the deep water, haul in the great catch and signal James and John, then call them from Zebedee's boat. It ends with a verse challenge: catch the words of Matthew 4:19 in order. Scripture lines come from the translation picked in Options.

Controls: arrow keys or WASD to move, Space or Enter to act and advance text, Esc to pause. You can also click to walk, talk and advance text.

## Level 2: Authority in Capernaum

Finishing Level 1 leads into Level 2, based on Mark 1:21-34 (and Luke 4:31-41). Walk through Capernaum on the Sabbath to the synagogue, teach with authority and free the man with the unclean spirit, lift Simon's mother-in-law from her fever, then heal the sick the town brings to the door at sunset. It ends at night: light the street lamps in the order of the words of Mark 1:22. Continue on the title screen starts the next level you haven't finished.

## 2.5D test level

The original 2.5D test (js/proto3d.js, no longer on the title menu) is a short side-scrolling test in the new 2.5D style: blocky 3D characters modeled on the Walk with Jesus figure, built with [three.js](https://threejs.org) (r160, MIT license, vendored in `js/vendor/`). Run, jump (hold for higher), collect scrolls, and talk to people on the way to Simon's boat. Works with a keyboard or a gamepad.
