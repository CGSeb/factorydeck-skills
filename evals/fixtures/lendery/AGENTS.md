# Lendery

A web app where an organisation lends its equipment to its members. TypeScript run by Node, one HTTP server (`src/server`), one SQLite database (`src/db`), a nightly job (`src/jobs`) and a React UI (`src/ui`).

Routes only parse and answer; what they do lives in `src/services`.
