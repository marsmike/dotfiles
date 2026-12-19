#!/bin/bash
# Runs agent-queue against a fake hc: no worker, no tokens, about three minutes.
D=$(cd "$(dirname "$0")" && pwd)
export FAKE=$(mktemp -d) AGENT_QUEUE_DIR=$(mktemp -d) AGENT_QUEUE_HC=$D/fake-hc HC_TERMINAL_ID=t1 AGENT_QUEUE_APP=/nonexistent AGENT_LOG_DIR=$(mktemp -d)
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
$Q report $id done "all good" --file $FAKE/r.md >/dev/null; $Q report $id done "all good" --file $FAKE/r.md >/dev/null
ok "same report twice is stored once" '[ $(ls $AGENT_QUEUE_DIR/$id/report-* | wc -l) = 1 ]'
$Q close $id accepted 2>/dev/null; ok "can't close with unread report" '[ $? = 1 ]'
$Q wait --timeout 5 > $FAKE/o; ok "wait returns the report" '[ $? = 0 ] && grep -q "all good" $FAKE/o && grep -q report-1.md $FAKE/o'
$Q read > $FAKE/o; ok "read once only" 'grep -q "nothing new" $FAKE/o'
echo idle > $FAKE/status; $Q send $id "one more thing" > $FAKE/o; ok "idle worker is woken once" '[ $(wc -l < $FAKE/typed) = 1 ]'
$Q check $id > $FAKE/o; ok "worker sees the message" 'grep -q "one more thing" $FAKE/o'
for i in $(seq 20); do $Q report $id done "n$i" >/dev/null & done; wait
ok "20 writers at once lose nothing" '[ $($Q read | grep -c DONE) = 20 ]'
for g in gw mike@gw.kube.im; do echo "$B" | $Q start pi-worker --subject x --on $g - 2>$FAKE/o; ok "nothing starts on $g" '[ $? = 1 ] && grep -q never $FAKE/o'; done
# f3a (Ubuntu) has another home folder: ~ and the folder you are in mean the same place there
echo "$B" > $FAKE/b.md
for c in "~/x" "$HOME/x"; do AGENT_QUEUE_DIR=$(mktemp -d) $Q start pi-worker --subject h --on f3a.home --cwd "$c" $FAKE/b.md >/dev/null 2>&1 & sleep 1.5; kill $!
ok "the home folder of the other machine: $c" 'tail -1 $FAKE/run | grep -q "\"/home/else/x\""'; done
# Workers on another machine get a space for themselves there, named after the project
S(){ AGENT_QUEUE_APP=$D/fake-app AGENT_QUEUE_DIR=$(mktemp -d) $Q start pi-worker --subject h --on f3a.home --cwd "$1" $FAKE/b.md >/dev/null 2>&1 & sleep 1.5; kill $!; tail -1 $FAKE/run; }
ok "the project's space for workers is used" 'S /w/known | grep -q "herdr.space=sp7" && [ ! -e $FAKE/space ]'
ok "a missing one is made, not one of Mike's taken" 'S /w/fresh | grep -q "herdr.space=sp8" && grep -q "\"name\": \"fresh agents\"" $FAKE/space && grep -q "\"focus\": false" $FAKE/space'
# The first line can get lost behind an announcement. It is typed again only on a harmless screen
U(){ rm -f $FAKE/typed $FAKE/keys; echo idle > $FAKE/status; echo "$1" > $FAKE/screen; AGENT_QUEUE_DIR=$(mktemp -d) $Q start pi-worker --subject h $FAKE/b.md >/dev/null 2>&1 & sleep 24; kill $!; rm $FAKE/screen; echo working > $FAKE/status; }
U "New model! esc to dismiss"; ok "an announcement is closed and the line typed again" 'grep -q esc $FAKE/keys && grep -q "agent-queue brief" $FAKE/typed'
U "Do you trust this folder? esc to dismiss"; ok "a trust question is left alone" '[ ! -e $FAKE/keys ] && [ ! -e $FAKE/typed ]'
# From the review by Codex, 2026-12-19
R=other.home/$id                                    # the same task, as a worker on another Mac sees it
echo working > $FAKE/status; $Q send $id "do not ship" >/dev/null; echo 1 > $FAKE/lose
$Q report $R done stale > $FAKE/o; ok "lost answer: the correction still arrives" '[ $? = 3 ] && grep -q "do not ship" $FAKE/o'
$Q send $id "second note" >/dev/null; echo 1 > $FAKE/lose; $Q check $R > $FAKE/o; ok "lost answer: check shows it" 'grep -q "second note" $FAKE/o'
echo 3 > $FAKE/lose; $Q report $R done v1 --file $FAKE/r.md 2>/dev/null; a=$?; $Q report $R done v1 --file $FAKE/r.md >/dev/null
ok "all answers lost, then repeated: one report" '[ $a = 5 ] && [ $($Q read | grep -c DONE) = 1 ]'
$Q report $id done v2 >/dev/null; ($Q read $id $id; $Q read $id) > $FAKE/o1 & $Q wait $id --timeout 1 > $FAKE/o2; wait
ok "two readers get a message once" '[ $(cat $FAKE/o1 $FAKE/o2 | grep -c DONE) = 1 ]'
$Q send $id redo >/dev/null; $Q check $id >/dev/null; $Q close $id accepted 2>/dev/null; a=$?
$Q report $id blocked "v3 failed" >/dev/null; $Q read >/dev/null; $Q close $id accepted 2>/dev/null; b=$?
ok "an old done can't be accepted" '[ $a = 1 ] && [ $b = 1 ]'
$Q send $id "change units" >/dev/null; $Q ask $id "which file?" > $FAKE/o; ok "an older message doesn't answer a new question" '[ $? = 3 ] && grep -q "NOT ASKED" $FAKE/o'
rm -f $FAKE/typed; $Q send $id "are you there" >/dev/null; echo done > $FAKE/status; $Q wait --timeout 100 > $FAKE/o; a=$?
ok "finished worker is woken once, then reported" '[ $a = 3 ] && [ $(wc -l < $FAKE/typed) = 1 ] && grep -q "react" $FAKE/o'
$Q check $id >/dev/null; echo "" > $FAKE/status; $Q wait --timeout 100 > $FAKE/o; ok "a terminal without an agent is reported" '[ $? = 3 ] && grep -q "no agent" $FAKE/o'
$Q rpc 000000 <<< '{"op":"unread"}' 2>/dev/null; ok "unknown task fails" '[ $? = 1 ]'
# From the second round of the review
$Q check $id >/dev/null; echo working > $FAKE/status; $Q report $id done same >/dev/null; $Q read >/dev/null; $Q send $id "redo it" >/dev/null; $Q check $id >/dev/null
$Q report $id done same > $FAKE/o; ok "an old report repeated after new instructions is refused" '[ $? = 3 ] && grep -q "what is new" $FAKE/o'
$Q report $id done new >/dev/null; { sleep 0.4; $Q read $id 2>/dev/null; } | true; ok "a reader that can't print loses nothing" '$Q read $id | grep -q DONE'
$Q send $id "not yet" >/dev/null; P(){ $Q rpc $id <<< '{"op":"post","try":"x1","kind":"done","text":"stale","report":null,"body":null}'; }
P >/dev/null; $Q check $id >/dev/null; P > $FAKE/o; ok "a lost refusal stays a refusal" 'grep -q "not yet" $FAKE/o && ! $Q read | grep -q stale'
mkdir $AGENT_QUEUE_DIR/bad000; echo "{" > $AGENT_QUEUE_DIR/bad000/task.json; $Q health 2>/dev/null > $FAKE/o; ok "a broken task doesn't stop the health check" 'grep -q "^$id" $FAKE/o'; rm -r $AGENT_QUEUE_DIR/bad000
python3 - $AGENT_QUEUE_DIR/$id/task.json <<'P2'
import json,sys
d=json.load(open(sys.argv[1])); del d["picked"]; json.dump(d,open(sys.argv[1],"w"))
P2
$Q send $id "old format" >/dev/null 2>&1; ok "tasks of the previous version still work" '[ $? = 0 ]'; $Q check $id >/dev/null
touch $FAKE/no-controller; $Q health > $FAKE/o; ok "a busy worker without a controller is noticed" 'grep -q "no controller" $FAKE/o'; rm $FAKE/no-controller
# Visibility and health
ok "the worker gets a tab in the controller's space" 'grep -q "herdr.space=sp1" $FAKE/run'
ok "state and message are on the terminal" 'grep -q "aq.state=delivered aq.note=v2" $FAKE/labels && grep -q "aq.state=blocked aq.note=v3 failed" $FAKE/labels'
H(){ python3 - "$AGENT_QUEUE_DIR/$id" "$@" <<'P'
import json,sys,time
f,key,sec=sys.argv[1]+"/health.json",sys.argv[2],int(sys.argv[3]); d=json.load(open(f)); d[key]=time.time()-sec; json.dump(d,open(f,"w"))
P
}
echo working > $FAKE/status; $Q health >/dev/null; ok "a working worker is healthy" '[ $? = 0 ]'
H still 1000; $Q health > $FAKE/o; ok "a frozen screen is a stall" '[ $? = 1 ] && grep -q stalled $FAKE/o && tail -1 $FAKE/labels | grep -q aq.state=problem'
$Q wait --timeout 20 >/dev/null; a=$?; $Q wait --timeout 1 >/dev/null; b=$?; ok "a known problem ends a wait only once" '[ $a = 3 ] && [ $b = 4 ]'
H look 0; $Q health >/dev/null; ok "health recovers" '[ $? = 0 ] && tail -1 $FAKE/labels | grep -qv problem'
echo idle > $FAKE/status; touch $FAKE/no-controller; $Q health > $FAKE/o; $Q health > $FAKE/o; ok "a lost controller is noticed" 'grep -q "no controller" $FAKE/o'; rm $FAKE/no-controller
echo blocked > $FAKE/status; $Q send $id go >/dev/null; $Q wait --timeout 40 > $FAKE/o; ok "blocked worker is reported" '[ $? = 3 ] && grep -q "is blocked" $FAKE/o'
echo gone > $FAKE/status; $Q wait --timeout 5 > $FAKE/o; ok "vanished worker is reported, also on the controller" '[ $? = 3 ] && grep -q gone $FAKE/o && grep -q "aq.alert=worker gone" $FAKE/labels'
echo working > $FAKE/status; HC_TERMINAL_ID=t2 $Q wait 2>/dev/null; ok "another controller has nothing to wait for" '[ $? = 2 ]'
HC_TERMINAL_ID=t2 $Q take $id >/dev/null; $Q check $id >/dev/null; $Q report $id done final >/dev/null; HC_TERMINAL_ID=t2 $Q read >/dev/null; HC_TERMINAL_ID=t2 $Q close $id accepted > $FAKE/o; ok "take and close despawn" 'grep -q despawned $FAKE/o'
T=$(ls -d $AGENT_LOG_DIR/tasks/*/*/*-one-$id); ok "closing keeps brief, reports and outcome in AgentLog" 'grep -q "taken seriously" $T/brief.md && [ -e $T/report-1.md ] && grep -q "Outcome: \*\*accepted" $T/task.md'
$Q check $id 2>$FAKE/o; ok "closed task tells the worker to stop" '[ $? = 6 ] && grep -q "Stop working" $FAKE/o'
$Q report $id done late 2>/dev/null; ok "a late report can't reopen a closed task" '[ $? = 6 ] && $Q list --all | grep -q "closed: accepted"'
ok "nothing was ever typed at the controller" '! grep -q "t1 " $FAKE/typed'
# Council: the same question to several families, everything in one folder of AgentLog
export AGENT_QUEUE_DIR=$(mktemp -d); echo "Where should this project go next, and what should it stop doing?" > $FAKE/q.md
$Q council "Next step" $FAKE/q.md 2>$FAKE/o; ok "no council without Mike's yes" '[ $? = 1 ] && grep -q expensive $FAKE/o && [ -z "$(ls $AGENT_QUEUE_DIR)" ]'
$Q council "Next step" $FAKE/q.md --mike-said-yes --members pi 2>/dev/null; ok "a council needs two members" '[ $? = 1 ] && [ -z "$(ls $AGENT_QUEUE_DIR)" ]'
echo working > $FAKE/status; $Q council "Next step" $FAKE/q.md --mike-said-yes --members pi,opus --cwd /tmp > $FAKE/o & sleep 3
for i in $(ls $AGENT_QUEUE_DIR); do $Q brief $i > $FAKE/b-$i; done; sleep 6; for i in $(ls $AGENT_QUEUE_DIR); do $Q brief $i > $FAKE/b-$i 2>/dev/null; done; wait
C=$(ls -d $AGENT_LOG_DIR/councils/*/*-next-step)
ok "every member gets the same text with the common rules" '[ $(ls $AGENT_QUEUE_DIR | wc -l) = 2 ] && [ $(grep -l "what should it stop" $FAKE/b-* | wc -l) = 2 ] && [ $(grep -l "Strictly read-only" $FAKE/b-* | wc -l) = 2 ]'
ok "the council's folder holds the question only" '[ "$(ls -A $C)" = question.md ] && grep -q "2 of 2" $FAKE/o'
for i in $(ls $AGENT_QUEUE_DIR); do echo "# My view token=ghp_abcdefghijklmnopqrstuvwxyz0123456789" > $FAKE/r.md; $Q report $i done "do less" --file $FAKE/r.md >/dev/null; done; $Q read > $FAKE/o
ok "each report lands there under the member's name, without secrets" 'grep -q "My view" $C/pi.md && grep -q "My view" $C/opus.md && ! grep -q ghp_abc $C/pi.md && grep -q "council: .*/pi.md" $FAKE/o'
p=$(mktemp -d); (echo "$B" | AGENT_QUEUE_DIR=$p $Q start pi-worker --subject secret --private - >/dev/null) & sleep 1.5; i=$(ls $p); export AGENT_QUEUE_DIR=$p; $Q brief $i >/dev/null; wait; $Q close $i cancelled >/dev/null
ok "a private task stays out of AgentLog" '! ls -d $AGENT_LOG_DIR/tasks/*/*/*-secret-* 2>/dev/null | grep -q .'
AGENT_QUEUE_APP=$D/fake-app $Q space "Real topic" > $FAKE/o; ok "the own space gets a name" 'grep -q "Mine -> Real topic" $FAKE/o'
export AGENT_QUEUE_APP=$D/fake-app; echo working > $FAKE/status; (echo "$B" | $Q start pi-worker --subject far --on f3a.home --cwd /w/known - >/dev/null) & sleep 2.5; i=$(ls -t $p | head -1); $Q brief $i >/dev/null; wait
echo busy > $FAKE/space-state; $Q close $i cancelled > $FAKE/o; ok "a space in use stays open" '! grep -q "space on" $FAKE/o && [ ! -e $FAKE/closed ]'
rm $FAKE/space-state; echo working > $FAKE/status; (echo "$B" | $Q start pi-worker --subject far --on f3a.home --cwd /w/known - >/dev/null) & sleep 2.5; i=$(ls -t $p | head -1); $Q brief $i >/dev/null; wait
$Q close $i cancelled > $FAKE/o; ok "the workers' empty space is closed" 'grep -q "its space on f3a.home closed" $FAKE/o && grep -q sp7 $FAKE/closed'
