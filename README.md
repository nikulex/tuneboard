# tuneboard
Web UI for runtime configs and feature flags. Connect sources, edit settings live, with auth and audit log.

A source is an app that serves the settings API described in [PROTOCOL.md](PROTOCOL.md), in whatever language it is
written. tuneboard keeps no settings: it finds an instance of the app, shows the settings page and passes the changes
on. Several instances of an app have to keep their settings in step among themselves.

## Run with Docker

```
curl -O https://raw.githubusercontent.com/nikulex/tuneboard/main/compose.yml
curl -o .env https://raw.githubusercontent.com/nikulex/tuneboard/main/.env.example
# fill .env in
docker compose up -d           # http://127.0.0.1:6767/
```

The users, the sources and the log are in the volume `data`.

## Run from the source

Node 22.13 or later (`node:sqlite`). Copy `.env.example` to `.env`, fill it in, then:

```
bun install
bun run build
bun run start         # http://127.0.0.1:6767/
```

Keep it behind a VPN: whoever signs in can change the settings of every source.

- **Users.** The administrator is `TUNEBOARD_ADMIN_USER` / `TUNEBOARD_ADMIN_PASSWORD`. Only they add and delete
  sources and users; every user edits settings and reads the history of the sources. A deleted user, or one given a new
  password, is out at once.
- **Sources.** Only an address is given: the base URL of the settings API of an instance (or several), a name that
  resolves to every instance (DNS), or a service discovery (an address that answers with a JSON list of base URLs,
  asked every time). A service in **Consul** is `consul://host:8500/service/path` (`consuls://` over https; the ACL
  token is `TUNEBOARD_CONSUL_TOKEN`), one in **Kubernetes** `k8s://namespace/service:port/path` (by its EndpointSlices:
  in the cluster tuneboard needs the right to list them, outside it `TUNEBOARD_KUBE_API`, `_TOKEN`, `_CA`); `path` is
  where the settings API is mounted, the port is named when the Service has several. Which it is, tuneboard finds out; the name and the description are what the app says of itself.
- **Sources from a file.** For a tuneboard that is set up by its deployment: `TUNEBOARD_SOURCES` is the path of a
  JSON file such as `[{"name": "shop", "address": "https://shop.internal/settings"}]`. `address` is one or a list;
  `kind` (`dns`, `http`) is needed only for those two. The file is the whole list: sources are then not added or deleted
  on the pages, and a changed file is picked up without a restart.
- **Token.** `TUNEBOARD_TOKEN` is the one token of all the sources: give every app the same. It is sent to every address that is added.
- **Logs.** Who did what, in two kinds. **Log** (in the header, for the administrator) is that of tuneboard itself:
  sign-ins (also failed ones) and sign-outs, sources and users added, changed and deleted. Every source has its own
  **History**, read by every user: changes and resets made on its settings page (before and after, whether it failed;
  written down before the change is made; every Save is a card of its own with its changes); every setting, group and feature have a link to their
  part of it. Both are filtered by person. Changes made past tuneboard are not seen.

## The settings page

The page of a source is [embed/index.html](embed/index.html), one HTML file without a build (the other pages of
tuneboard are shadcn/ui, with the same colours). An app may also serve this file itself, without tuneboard:
[PROTOCOL.md](PROTOCOL.md) says what it needs.

To release a change of the page: `bun run test`, commit, then a tag `vX.Y.Z` pushed to GitHub. Whoever embeds the page
takes it by that tag, so a pushed tag is never moved.

## License

[Business Source License 1.1](LICENSE), as HashiCorp has it for Consul: the source is open to read and change, run it
yourself and use it in your company for free. What is not allowed is to offer it to others for money, as a service or
as a product that competes with tuneboard. Every version becomes [MPL 2.0](https://www.mozilla.org/MPL/2.0/) four years
after it is published.

Implementing the protocol of [PROTOCOL.md](PROTOCOL.md) in your own app or library is free.
