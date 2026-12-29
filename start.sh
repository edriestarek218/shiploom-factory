#!/bin/sh
# Starts ShipLoom on this computer only (Mac and Linux). Agents stay paused until you resume them in the dashboard.
#   ./start.sh ~/path/to/your/project
# To use the LangGraph worker, set its model first, for example:
#   export FACTORY_MODEL=openai:gpt-5.2
here=$(cd "$(dirname "$0")" && pwd)
project=${1:-"$here/test-project"}
if [ ! -e "$project/.git" ]; then
  echo "Not a Git project: $project"
  echo "Run: ./start.sh ~/path/to/your/project"
  exit 1
fi
cd "$project" || exit 1
FUSION_SKIP_ONBOARDING=1 exec "$here/shiploom/node_modules/.bin/fn" dashboard --paused --port 4040
