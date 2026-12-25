/** The window of the Resolve Studio plugin. */

import { studioHost } from "./host/studio.ts";
import { startPanel } from "./ui/panel.ts";

declare const __VERSION__: string;

startPanel(studioHost(__VERSION__));
