# Customize a desk

Each desk in `office.config.json` has a name, short label, role, department ID and avatar. A room supports up to six desks. Assign `reportsTo` to another configured desk ID to draw their reporting line.

```json
{
  "id": "pixel",
  "name": "Pixel",
  "dept": "build",
  "label": "Pixel",
  "role": "Reviews and ships releases",
  "avatar": { "color": "#75c9f5", "accessory": "headphones" },
  "reportsTo": "orbit",
  "demoState": "done"
}
```

Accessories are `none`, `antenna`, `glasses`, `cap`, `headphones`, and `bow`. Set `human: true` for a human sprite and optionally supply an avatar `skin` hex color. Set `archived: true` for a cobweb desk or `placeholder: true` for a reserved role. Demo states can also include `stale` and `archived`.

Rooms use `penthouse`, `workshop`, `lounge`, `studio`, `lab`, `office`, `trading`, or `closet`. A room or desk can have named props of type `terminal`, `boxes`, `plant`, or `whiteboard`.

Run `npm run check` after editing. Restart the dev server if you changed the selected config.
