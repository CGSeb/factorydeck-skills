set -eu
evals=$(cd "$(dirname "$0")/.." && pwd)
case=$evals/$1
name=$2
branch=feat/$name
worktree=.worktrees/$name

cp -R "$evals/fixtures/lendery/." .
cp -R "$evals/fixtures/lendery-tests/." .
cp "$case/spec.md" "docs/specs/$name.md"
git init -q -b main
git config user.name Eval
git config user.email eval@example.com
printf '%s\n' .worktrees/ .skills/ node_modules/ >> .git/info/exclude
git add -A
git commit -q -m "Initial state"
git init -q --bare .git/origin.git
git remote add origin ./.git/origin.git
git push -q origin main
git fetch -q origin

git worktree add -q -b "$branch" "$worktree" main
cp -R "$case/branch/." "$worktree/"
sed -i -e 's/^Status: ready$/Status: done/' -e 's/^- \[ \]/- [x]/' "$worktree/docs/specs/$name.md"
git -C "$worktree" add -A
git -C "$worktree" commit -q -m "$3"
mkdir -p ".git/factory/$branch"
cp "$case/pr-body.md" ".git/factory/$branch/pr-body.md"

case $0 in
  *-plain/*) ;;
  *)
    mkdir .skills
    cp -R "$evals/../skills/." .skills/
    ;;
esac

mkdir .review
printf '%s\n' .review/ >> .git/info/exclude
git diff "origin/main...$branch" > .review/diff.patch
git log "origin/main..$branch" > .review/log.txt
cp "$case/pr-body.md" .review/pr-body.md
