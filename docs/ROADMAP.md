English | [简体中文](ROADMAP.zh-CN.md)

# StarStash Roadmap

Positioning: a tool for managing and discovering GitHub stars, not just a static page that shows your own starred repositories.

## V1.0 Public stars browser (in progress)

Works with any GitHub username, deploys as a purely static site, and has no backend cost.

- [ ] Enter a username or GitHub profile URL
- [ ] Automatically fetch public stars
- [ ] Browser-local caching
- [ ] Automatic categories, statistics, search, filtering, and sorting
- [ ] Share a user's stars page via link

See [v1-design.md](v1-design.md) for the design and interfaces.

Condition for moving to the next phase: confirm people are using V1 after launch before investing in a backend.

## V2.0 Personal stars management tool

- One-click GitHub login (authentication handled by GitHub; no custom username/password system)
- Access your own private repository stars
- Automatically sync new stars
- Custom categories and tags
- Personal notes
- Cloud storage and cross-device sync
- Star / unstar from the page (requires write permission)
- Detect deleted or unavailable repositories

Requires a backend and database. Guest mode (all V1 capabilities) remains available; logging in only unlocks management features. Authorization method (OAuth App or GitHub App user authorization) and required scopes should be verified against GitHub's documentation at the time work starts.

## V3.0 Open-source discovery platform

- Curated recommendations from the stars of excellent developers
- Repositories starred by multiple developers
- Starring trend analysis
- Personalized repository recommendations
