import DefaultTheme from "vitepress/theme";
import type { Theme } from "vitepress";
import TxdInspector from "./TxdInspector.vue";

const theme: Theme = {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("TxdInspector", TxdInspector);
  },
};

export default theme;
