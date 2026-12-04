# tuneboard
Web UI for runtime configs and feature flags. Connect sources, edit settings live, with auth and audit log.

A source is an app that serves the settings API of [gotunables](https://github.com/nikulex/gotunables) (in Go:
`t.API()`, no page in the app). tuneboard keeps no settings: it finds an instance of the app, shows the settings
page and passes the changes on. Several instances of an app must share a store (`store/pg` or `peers`).

## Try it

```
bun install
bun run demo          # needs Go and ../gotunables; http://127.0.0.1:6767/, admin / admin (or as .env says)
```

It connects three sources: **shop**, three instances found by service discovery, **blog**, one instance by its
address, and **demo**, an app with its page in it (http://127.0.0.1:6768/): the settings are the same on both. Change a setting and see the terminal print it in every instance; type the number of a shop instance and
Enter to stop it, again to start it; add a user under **Users**; look at **Log**.

## Run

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
- **Token.** `TUNEBOARD_TOKEN` is the one token of all the sources: give every app the same
  (`tunables.WithToken`). It is sent to every address that is added.
- **Logs.** Who did what, in two kinds. **Log** (in the header, for the administrator) is that of tuneboard itself:
  sign-ins (also failed ones) and sign-outs, sources and users added, changed and deleted. Every source has its own
  **History**, read by every user: changes and resets made on its settings page (before and after, whether it failed;
  written down before the change is made; every Save is a card of its own with its changes); every setting, group and feature have a link to their
  part of it. Both are filtered by person. Changes made past tuneboard are not seen.

## The settings page

The page of a source is `ui/index.html`, one HTML file without a build (the other pages of tuneboard are shadcn/ui,
with the same colours). `ui/` is also the Go module `github.com/nikulex/tuneboard/ui`: gotunables embeds the page from
it in the apps that serve it on their own, with the same settings and without the way back and the history that
tuneboard adds. It is released with tags `ui/vX.Y.Z`; to see changes in gotunables before that, add `../tuneboard/ui`
to its `go.work`.
