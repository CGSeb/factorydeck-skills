set -eu
here=$(cd "$(dirname "$0")" && pwd)
cp -R "$here/../fixtures/lendery/." .
cp "$here/spec.md" docs/specs/009-tell-me-when-it-is-back.md
git init -q -b main
git add -A
git -c user.name=Eval -c user.email=eval@example.com commit -q -m "Initial state"
