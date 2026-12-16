import type { DefaultTheme } from "vitepress";

export const sidebar: DefaultTheme.Sidebar = [
  {
    text: "Guide",
    items: [
      { text: "Getting started", link: "/guide/getting-started" },
      { text: "Browser usage", link: "/guide/browser" },
    ],
  },
  {
    text: "Formats",
    items: [
      { text: "DFF models", link: "/formats/dff" },
      { text: "TXD textures", link: "/formats/txd" },
      { text: "IFP animations", link: "/formats/ifp" },
      { text: "FXP particle effects", link: "/formats/fxp" },
    ],
  },
  {
    text: "Examples",
    items: [
      { text: "TXD to PNG", link: "/examples/txd-to-png" },
      { text: "DFF to JSON", link: "/examples/dff-to-json" },
      { text: "Three.js DFF loader", link: "/examples/threejs-dff-loader" },
      { text: "IFP animation data", link: "/examples/ifp-animation-data" },
    ],
  },
  {
    text: "More",
    items: [
      { text: "Live demo", link: "/demo" },
      { text: "API reference", link: "/api/", target: "_self" },
      { text: "FAQ", link: "/faq" },
      { text: "Migrating from rw-parser-ng", link: "/migration/rw-parser-ng" },
    ],
  },
];
