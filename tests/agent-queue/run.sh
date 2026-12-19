#!/bin/bash
# Runs agent-queue against a fake hc: no worker, no tokens, about a minute.
D=$(cd "$(dirname "$0")" && pwd)
export FAKE=$(mktemp -d) AGENT_QUEUE_DIR=$(mktemp -d) AGENT_QUEUE_HC=$D/fake-hc HC_TERMINAL_ID=t1
Q="python3 $D/../../private_dot_local/bin/executable_agent-queue"; echo working > $FAKE/status
ok(){ if eval "$2"; then echo "ok   $1"; else echo "FAIL $1"; fi; }
B="Goal: a brief that is long enough to be taken seriously by the tool."
echo "" | $Q start pi-worker --subject x - 2>/dev/null; ok "empty brief refused" '[ $? = 1 ] && [ ! -e $FAKE/run ]'
echo "$B Read <path> first" | $Q start pi-worker --subject x - 2>/dev/null; ok "placeholder refused" '[ $? = 1 ] && [ ! -e $FAKE/run ]'
(echo "$B" | $Q start pi-worker --subject one --cwd /tmp - > $FAKE/start; echo $? >> $FAKE/start) & sleep 1.5
id=$(ls $AGENT_QUEUE_DIR); $Q brief $id > $FAKE/brief; wait
ok "start proves pickup and model" 'grep -q "brief read" $FAKE/start && grep -q "model: deepseek" $FAKE/start && tail -1 $FAKE/start | grep -qx 0'
ok "brief has commands" 'grep -q "agent-queue report .*/$id done" $FAKE/brief'
$Q send $id "use metres" > $FAKE/o; ok "busy worker is not typed at" '[ ! -e $FAKE/typed ] && grep -q "next check" $FAKE/o'
echo "# R" > $FAKE/r.md
$Q report $id done "all good" --file $FAKE/r.md > $FAKE/o; ok "report refused while a correction is unread" '[ $? = 3 ] && grep -q metres $FAKE/o'
$Q report $id done "all good" --file $FAKE/r.md --id aaaa0001 >/dev/null; $Q report $id done "all good" --file $FAKE/r.md --id aaaa0001 >/dev/null
ok "same report twice is stored once" '[ $(ls $AGENT_QUEUE_DIR/$id/report-* | wc -l) = 1 ]'
$Q close $id accepted 2>/dev/null; ok "can't close with unread report" '[ $? = 1 ]'
$Q wait --timeout 5 > $FAKE/o; ok "wait returns the report" '[ $? = 0 ] && grep -q "all good" $FAKE/o && grep -q report-1.md $FAKE/o'
$Q read > $FAKE/o; ok "read once only" 'grep -q "nothing new" $FAKE/o'
echo idle > $FAKE/status; $Q send $id "one more thing" > $FAKE/o; ok "idle worker is woken once" '[ $(wc -l < $FAKE/typed) = 1 ]'
$Q check $id > $FAKE/o; ok "worker sees the message" 'grep -q "one more thing" $FAKE/o'
for i in $(seq 20); do $Q report $id done "n$i" --id bbbb00$i >/dev/null & done; wait
ok "20 writers at once lose nothing" '[ $($Q read | grep -c DONE) = 20 ]'
echo blocked > $FAKE/status; $Q send $id go >/dev/null; $Q wait --timeout 40 > $FAKE/o; ok "blocked worker is reported" '[ $? = 3 ] && grep -q "is blocked" $FAKE/o'
echo gone > $FAKE/status; $Q wait --timeout 5 > $FAKE/o; ok "vanished worker is reported" '[ $? = 3 ] && grep -q gone $FAKE/o'
echo working > $FAKE/status; HC_TERMINAL_ID=t2 $Q wait 2>/dev/null; ok "another controller has nothing to wait for" '[ $? = 2 ]'
HC_TERMINAL_ID=t2 $Q take $id >/dev/null; HC_TERMINAL_ID=t2 $Q close $id accepted > $FAKE/o; ok "take and close despawn" 'grep -q despawned $FAKE/o'
$Q check $id 2>$FAKE/o; ok "closed task tells the worker to stop" '[ $? = 6 ] && grep -q "Stop working" $FAKE/o'
ok "nothing was ever typed at the controller" '! grep -q t1 $FAKE/typed'
