# The settings API (protocol 1)

What an app serves to be a source of tuneboard, under a base URL of its choice (`https://shop.internal/tunables`). The
settings page ([embed/index.html](embed/index.html)) asks it with relative addresses.

## Access

With a token, every request carries `Authorization: Bearer <token>`; without it or with another one the answer is
401. A write whose `Origin` is of another host is refused (403). Errors are `{"error": "text for a person"}`.
Answers are JSON with `Cache-Control: no-store`.

## Requests

| request | answer |
|---|---|
| `GET /meta` | `{"name", "description", "protocol": 1}` |
| `GET /schema` | `{"groups": [], "fields": [], "groupSets": []}` with an `ETag`; 304 when `If-None-Match` is it |
| `PUT /values/{key}` | body `{"value": ..., "rev": "..."}` (`rev` is optional) as `application/json`, at most 64 KB; the field or group set as it is now |
| `DELETE /values/{key}` | back to the default; the field or group set as it is now |
| `GET /sources/{name}/search?q=&limit=&offset=` | `{"items": [], "more"}`; read by a token instead: `&after=`, and `"next"` in the answer |
| `GET /sources/{name}/items?id=1&id=2` | `{"items": []}` |

A write answers 400 (a value that is not allowed), 404 (no such key), 415 (not JSON) or 500 (it cannot be saved;
nothing is changed). `limit` is 20 unless given, at most 50; `items` takes at most 100 ids.

## Changes made at the same time

A field and a group set may have a `rev`: any text that is another one whenever the value is (a hash of it, say). A
`PUT` that names a `rev` is made only while the setting still has it, else it answers 409 and nothing is changed. The
comparison and the write are one step, with no write by anybody else in between. An app with no `rev` leaves the page to
its own check: it reads the values again right before it saves.

The writes of one **Save** of the page carry the same `Tunables-Save` header (letters, digits, `-`, at most 64).

## Schema

**fields**: `key` (dots make the nesting), `name`, `desc`, `type`, `ui` (the component), `default`, `value`,
`modified`, `rev` (optional); as they apply: `item` (the type in a list or a set), `enum`, `min`, `max`, `precision`, `minlen`, `maxlen`,
`source` (picked from that data source), `custom` (an id outside it may be added), `optional` (the value may be null).

**groups** (headings over fields): `key`, `name`, `desc`, `rule`, `collapsed`, `feature`, `section`.

**groupSets** (the targeting groups of a feature; changed as a whole with `PUT /values/{key}`): `key`, `feature`, `max`,
`fields`, `groups` (as above), `rev` (optional, of `items`), `items`: `[{"id", "name", "percent", "random", "values": {key: value}}]`.

**items** of a data source: `{"id", "name", "image"}`.

## Discovery

Instead of the address of an app, tuneboard also takes an address that answers with a JSON list of base URLs of its
instances.

## Serving the page without tuneboard

An app may serve the page itself at its base URL. The page works as it is; to show the values at once, the server may
fill in these places (each is in the page once):

| place | with |
|---|---|
| `<title>tunables</title>`, `<span class="bar-title" id="name">tunables</span>`, `<h1 class="hero-title" id="heroName">tunables</h1>` | the name of the app, HTML escaped |
| `<p class="hero-desc" id="desc"></p>` | its description, HTML escaped |
| the `null` in `<script type="application/json" id="boot">` | `{"meta", "schema", "items", "tag"}`: the answers above, the items of the data sources the values name, the `ETag`; with `<`, `>`, `&` escaped. Not when a token is asked for: the page is public, the values are not |
| the `null` in `<script type="application/json" id="host-data">` | what a server in front of the app adds: `{"home": {"title", "href"}, "history": "/…?key={key}"}`; addresses of the same site |

Headers of the page: `Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src
'unsafe-inline'; connect-src 'self'; img-src https: data:`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`.
