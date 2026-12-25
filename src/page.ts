/** The web page for the free DaVinci Resolve. */

import { pageHost } from "./host/page.ts";
import { startPanel } from "./ui/panel.ts";

declare const __VERSION__: string;

startPanel(pageHost(__VERSION__));
