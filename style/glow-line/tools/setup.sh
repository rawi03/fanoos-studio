#!/bin/sh
# once per session: the frame renderer (headless Chrome) from the Lemo-Opuscar library. A few minutes the first time.
L=${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}
[ -d "$L/core/render" ] || git clone --quiet --depth 1 https://github.com/lemomo-ai/lemo-opuscar.git "$L"
LEMO_OPUSCAR_HOME="$L" sh "$L/plugin/skills/lemo-opuscar/scripts/setup.sh" deps
