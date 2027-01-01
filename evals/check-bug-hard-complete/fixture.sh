set -eu
here=$(cd "$(dirname "$0")" && pwd)
cp -R "$here/../fixtures/lendery/." .
git init -q -b main
git add -A
git -c user.name=Eval -c user.email=eval@example.com commit -q -m "Initial state"
sed "s/@COMMIT@/$(git rev-parse --short HEAD)/" "$here/report.md" > issue-41.md
