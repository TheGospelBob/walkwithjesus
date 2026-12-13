# Walk with Jesus

> **Experience the story of Jesus—walk alongside Him through ancient Galilee, witness His miracles, and discover His teachings and Scripture.**

![Art Style](https://img.shields.io/badge/Art%20Style-Blocky%20Claymation-d97736)
![Setting](https://img.shields.io/badge/Setting-1st--Century%20Galilee%20%26%20Nazareth-5e8b52)
![Hosted on](https://img.shields.io/badge/Hosted%20on-GitHub%20Pages-222222)

---

## About the Game

**Walk with Jesus** is a narrative-driven adventure and exploration game set in first-century Galilee. Designed with a warm, tactile, **hand-sculpted blocky claymation aesthetic**, players explore the village of Nazareth and surrounding hills, interact with townsfolk, complete meaningful quests, witness miracles, and learn Bible verses and teachings along the way.

### Key Highlights
* **Walk Through Living Scripture:** Follow the story from the early days of Mary and Joseph in Nazareth to walking alongside Jesus as He teaches and performs miracles.
* **Hand-Sculpted Blocky Clay World:** Every character, animal, terracotta jar, dry-stacked stone wall, and hillside is crafted with a stop-motion, faceted clay look and seamless hand-molded textures.
* **Village Quests & Interactions:** Help local villagers—such as assisting the potter's apprentice with clearing kiln-cracked grey jars, tending livestock, and exploring the winding cobblestone and packed-earth paths of Nazareth.
* **Scripture & Teachings:** Discover and collect Bible verses woven naturally into the world, character conversations, and miracle events.

---

## World & Visual Direction (`galilee_blocky_clay_pack`)

The visual identity of **Walk with Jesus** blends cozy, approachable stop-motion charm with historically inspired first-century Galilee architecture and textiles:

* **Characters & Cast:** Jesus, Mary, Joseph, the Angel Gabriel, Gospel Bob, the Olive Farmer, and young shepherds and villagers.
* **Galilee Wildlife & Livestock:** Blocky clay sheep, goats, chickens, shepherd dogs, donkeys, and sparrows.
* **Architecture & Environment:** Limewash mudbrick homes (including Mary's house), dry-stacked fieldstone walls, wooden signposts, olive trees, Mediterranean scrub, and modular Nazareth rocky cliff ridges.
* **Custom Albedo Texture Library (`T_Galilee_*`):** Hand-chiseled cobblestone pathways, packed dirt roads, limewash plaster, warm timber grain, weathered metals (bronze, copper, iron, gold), and woven robes and shawls in authentic earthy palettes.

---

## Tech Stack & Production Pipeline

This project combines modern AI-assisted 3D modeling, procedural scene assembly, and web deployment:

* **3D Modeling & Asset Generation:** Custom studio clay renders converted into `.glb` 3D meshes via **Tripo** and refined in **Blender**.
* **AI-Assisted Worldbuilding:** **Claude** connected to **Blender** via MCP (`mcp-for-blender`) for automated scene assembly, prop placement, and manifest indexing (`asset_manifest.json`).
* **Engine & Web Deployment:** Hosted via **GitHub Pages** (`github.io`) with **Unreal Engine** integration for expanded 3D worldbuilding and **Sentry** for automated bug tracking and stability monitoring.

---

## Project Structure

```text
walk-with-jesus/
├── galilee_blocky_clay_pack/
│   ├── characters/        # Playable and NPC .glb models & reference views
│   ├── environment/       # Modular Nazareth hills, cliff walls, and boulders
│   ├── foliage/           # Stylized olive trees and Mediterranean scrub
│   ├── props/             # Terracotta pots, kiln-cracked jars, and signposts
│   ├── sheep/             # Livestock models and multi-angle references
│   ├── structures/        # Mary's house and modular village homes
│   ├── textures/          # Seamless clay albedo tiles, metals, and textiles
│   └── asset_manifest.json
└── README.md
```

---

## Roadmap

- [x] Establish hand-sculpted blocky clay visual identity & custom Galilee texture pack
- [x] Build core Nazareth village structures, perimeter cliffs, and villager cast
- [x] Design animated boot screen, title emblem, and overworld ambient audio
- [ ] Expand interactive miracle chapters and Scripture journal entries
- [ ] Add additional village side quests and polish mobile/web controls

---

## Contributing & Feedback

Found a bug or have an idea for a Scripture moment or village quest? Feel free to open an **Issue** in this repository—reports help shape future updates as the journey continues!
