# Artwork for avatar cosmetics in Shop

The existing avatar and frame item IDs keep their ownership, rarity and pricing. Original art files in `web/public/art/shop/profile/` replace only the presentation:

| Folder | Skin | Avatar item | Frame item | Shop motion |
| --- | --- | --- | --- | --- |
| `pet` | Pet Board | `avatar:pet-king` | `frame:pet` | Still |
| `sakura` | Sakura Blossom | `avatar:sakura-king` | `frame:sakura` | Still |
| `crimson` | Royal Crimson | `avatar:crimson-king` | `frame:crimson` | Still |
| `horrorfic` | Horrorfic Chess | `avatar:horrorfic-king` | `frame:horrorfic` | Animated |
| `sunmoon` | Nhật Nguyệt Thần Điện | `avatar:sunmoon-king` | `frame:sunmoon` | Animated |
| `minimal` | Minimalist | `avatar:minimal-king` | `frame:minimal` | Animated |

Artwork provenance: new avatar art was generated against the existing WeirdChess skin references (the Minimalist avatar is an original vector); the frames are original geometry for this project. Legendary motion uses art-specific layers over those masters. No third-party sprite or audio sources were imported. The Shop's two-tone Nhật–Nguyệt design is not an event unlock and does not replace the individual Nhật or Nguyệt event artwork.

All runtime exports are 192 × 192; the PNG frame has a transparent center. Legendary exports loop silently in Shop and Locker, including the catalog bundle extras. The game's reduced-motion preference uses the still images without requesting the animated files. Ranked/profile/other surfaces use still artwork; missing image data falls back to the earlier king or board frame.

For future Legendary sets, deliver both `avatar-motion.webp` and `frame-motion.webp` alongside `avatar.webp` and `frame.png` before release. Register the new art IDs and verify both autoplay independently in the Shop/Locker and fall back to still artwork in reduced-motion mode.
