# Your comment on a film's issue: approve (schedule or publish now), redo (make again with notes), or reject.
import os, re, subprocess, sys
body, issue, ib = os.environ['BODY'].strip(), os.environ['ISSUE'], os.environ.get('ISSUE_BODY', '')
m = re.search(r'<!-- job:(\S+) video:(\S+) date:(\S*) time:(\S*) tz:(\S*) topic:(.*?) -->', ib)
if not m: sys.exit('no film data in this issue')
job, vid, date, tm, tz, topic = m.groups()
say = lambda s: subprocess.run(['gh', 'issue', 'comment', issue, '--body', s], check=True)
low = body.lower()
if low.startswith('approve'):
    mm = re.search(r'(\d{4}-\d{2}-\d{2})[ T](\d{1,2}:\d{2})', body)
    if mm: date, tm = mm.group(1), mm.group(2).zfill(5)
    args = ['--at', f'{date}T{tm}', '--tz', tz or 'UTC'] if date else []
    r = subprocess.run([sys.executable, 'bots/publish.py', 'schedule', vid, *args], capture_output=True, text=True)
    if r.returncode: say(f'Could not schedule it:\n```\n{(r.stdout + r.stderr)[-1500:]}\n```\nCheck the time (it must be at least 15 minutes ahead) and comment again.'); sys.exit(1)
    say(f'Approved. ' + (f'It will go public on {date} at {tm} ({tz}).' if date else 'It is public now.') + f' https://youtu.be/{vid}')
    subprocess.run(['gh', 'issue', 'close', issue], check=True)
elif low.startswith('redo'):
    notes = body.split(':', 1)[1].strip() if ':' in body else body[4:].strip()
    subprocess.run(['gh', 'workflow', 'run', 'make-film.yml', '-f', f'topic={topic}', '-f', f'notes={notes}', '-f', 'mode=approve',
                    '-f', f'publish_date={date}', '-f', f'publish_time={tm or "18:00"}', '-f', f'timezone={tz or "UTC"}'], check=True)
    say('Making it again with your notes. A new issue will appear when it is ready (the old video stays private; delete it in YouTube Studio if you like).')
    subprocess.run(['gh', 'issue', 'close', issue], check=True)
elif low.startswith(('reject', 'stop', 'cancel')):
    r = subprocess.run([sys.executable, 'bots/publish.py', 'stop', vid], capture_output=True, text=True)
    if r.returncode: say(f'Could not stop it:\n```\n{(r.stdout + r.stderr)[-1500:]}\n```\nMake it private in YouTube Studio: https://studio.youtube.com/video/{vid}/edit'); sys.exit(1)
    say('Stopped: the video is private and will not be published.'); subprocess.run(['gh', 'issue', 'close', issue], check=True)
