English | [简体中文](README.zh-CN.md)

# StarStash

Enter any GitHub username or profile URL to browse that user's public stars by category, language, and timeline. Open any repository to see its full details. It is fully static—no backend, no build step, no third-party dependencies—and keeps the quiet paper texture and dark mode.

The name comes from `git stash`: stash useful projects away and pull them back out when you need them. The interface follows the three-column layout of [HelloGitHub](https://hellogithub.com/).

![Preview](preview.png)

## Open

Double-click `index.html`, or use the Makefile to start a local static server:

```bash
make dev        # start in the foreground; Ctrl+C to stop
make dev-bg     # start in the background
make stop       # stop the server on port 4173
make open       # open in the browser
make status     # check whether the port is in use
```

The default port is `4173`; use `make dev PORT=8080` to change it. If you would rather not use make, the equivalent is:

```bash
python3 -m http.server 4173
# http://localhost:4173
```

## Usage

On the home page, enter a GitHub username, `@username`, `github.com/username`, or a profile URL. The page fetches that user's public stars.

- **Hash routing**: `#u=<username>` shows a user's stars, and `#u=<username>&repo=<owner/name>` also opens the detail drawer. Links can be shared directly, and the browser Back button returns to the previous view.
- **Automatic categories**: repositories are grouped by keyword into categories such as English learning, AI & LLM, developer tools, frontend, backend, data, indie hacking, tutorials & resources, life & fun, security, and the Apple ecosystem. Each repository belongs to a single primary category, chosen by weighted keyword signals (name/topics > language > description).
- **Search**: press `/` to focus the search box and search repository names, owners, descriptions, and topics.
- **Sort**: recently starred, most stars, recently updated, or earliest starred.
- **Time filter**: last 7 days, last 30 days, or last year.
- **Detail drawer**: full description, topics, stars / forks / issues, starred date, license, and homepage.
- **Random pick**: jump to a random repository from the current filters.
- **Language**: the page defaults to English and can be switched to Simplified Chinese with the toggle button; the choice is stored in `localStorage` under `starstash-lang`.
- **Dark mode**: remembers your choice.
- **Refresh**: fetches fresh data from GitHub; if it fails, the loaded data is kept and a notice is shown.

## Limits and privacy

- Only the public GitHub API is used. No login or token is required.
- Unauthenticated requests are limited to 60 per hour per IP. The page reads from the browser cache (`localStorage`) first, and only requests data when a user is viewed for the first time or when "Refresh" is clicked. Pages are fetched serially. Accounts with more than about 6,000 stars may not finish in one pass; the page reports that only some stars were loaded and shows the reset time when rate-limited.
- Fetched data stays in the visitor's own browser and is never uploaded to another server. If a refresh fails, existing data is kept. Clearing the browser's site data means the stars must be fetched again.
- The page only reads public stars. There is no login, no private repository access, and no write operations.

## Tests

```bash
node --test tests/*.test.js
```

You can also run `make test`.

## Structure

```
index.html             Page shell and state views
styles.css             All styles (paper texture / dark mode / responsive)
app.js                 Routing, page state, filtering, sorting, search, detail drawer
lib/classify.js        Data normalization, automatic categories, and statistics
lib/github.js          Username parsing, public API fetching, pagination, and rate-limit handling
lib/cache.js           Browser-local cache (localStorage)
lib/i18n.js            UI strings and English/Chinese switching, shared by browser and Node
tests/                 Unit tests (with fictional data)
docs/v1-design.md      V1.0 design and module interfaces
docs/ROADMAP.md        Roadmap
```

## Making changes

- **Category rules**: edit the keywords in `GROUPS` in `lib/classify.js`.
- **Colors / fonts**: the CSS variables at the top of `styles.css`.
- **Items per batch**: `BATCH = 60` in `app.js`.
- **UI language**: the page defaults to English and offers a Chinese switch on the page; edit the strings in `lib/i18n.js`. The selection is stored in `localStorage` under `starstash-lang`.
- **Future plans**: see [docs/ROADMAP.md](docs/ROADMAP.md).

To host on GitHub Pages later, push the whole directory to a repository and enable Pages; `index.html` uses relative paths, so no build step is needed.
