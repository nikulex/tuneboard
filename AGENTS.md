# Project

- Next.js web UI over sources of settings; web only, no Go.
- `embed/index.html` is the settings page that the libraries ship.
- A tag `v*` builds the image. `.env.example` documents the environment.
- Dev server: `npm run dev` (port 6767, may be taken by the user: use another one). Check with `npm test`.

# Rules

- Code is self-documenting. Add a comment only when the code really cannot be understood without it: short, why and how, no AI slop. `TODO` and the ones a tool reads are fine. Never delete commented-out code or comments that are already there.
- Keep changes simple; follow the existing code and UI style. No invented help text in UIs, no "·" as a separator, use "|".
- Show the commit message before committing, ask before every push.
- Never read `.env` files.
- Style UI components with `variant` and `size` props.
