# Film-only mode: put a finished film in a Release (a pre-release, so it can be watched in the web app without downloading),
# with the title, description, tags and pinned comment ready to copy, so you can save the video and upload it yourself.
# The repository is public, so anyone who finds a Release can watch the film too.
#   python .github/scripts/release.py <job>        (needs GH_TOKEN and GITHUB_REPOSITORY)
import json, os, sys, subprocess
job = sys.argv[1]; J = os.path.join('engine', 'jobs', job)
rd = lambda n, d=None: json.load(open(os.path.join(J, n))) if os.path.exists(os.path.join(J, n)) else d
up, sc, st, rs = rd('upload.json', {}), rd('score.json', {}), rd('status.json', {}), rd('research.json', {})
if not os.path.exists(os.path.join(J, 'final.mp4')): sys.exit('no final.mp4')
tags = ', '.join(up.get('tags', []))
def _src(s):   # a source can arrive as the text of a dict ("{'title': ..., 'url': ...}"): read it back
    if isinstance(s, str) and s.strip().startswith('{'):
        try:
            import ast; d = ast.literal_eval(s.strip())
            if isinstance(d, dict): return d
        except Exception: pass
    return s
rs['sources'] = [_src(x) for x in (rs.get('sources') or [])]
srcs = '\n'.join(f"- [{s.get('title') or s.get('url')}]({s.get('url')})" if isinstance(s, dict) else f'- {s}' for s in (rs.get('sources') or [])[:6])
why = st.get('not_ready_why') or []
ready = st.get('ready', not why) and not why
warn = '' if ready else ("> [!WARNING]\n> **NOT READY: watch it before posting.** " + '; '.join(why or ['a check failed']) + '.\n'
       "> To try again: Actions > **1. Make a film** > Run workflow, with the same topic.\n"
       + ''.join(f"> - {e}\n" for e in (st.get('checker_left') or [])[:8]) + '\n')
body = f"""{warn}## {up.get('title', job)}

**Watch it:** in the Paper Mysteries studio web app. **Save the video:** tap **final.mp4** below (or Download in the app).

Score **{sc.get('total', '?')}/100** · sound check {'PASS' if st.get('audio_pass') else 'FAIL'} · picture check {'PASS' if st.get('picture_pass') else 'FAIL (watch it before posting)'}

### Title
```
{up.get('title', '')}
```
### Description
```
{up.get('description', '')}
```
### Tags
```
{tags}
```
### Comment to pin
```
{up.get('pinned', '')}
```
YouTube settings: Shorts, category **Education**, not made for kids, altered content **No**.

<details><summary>Sources</summary>

{srcs}
</details>
"""
nf = os.path.join(J, 'release.md'); open(nf, 'w').write(body)
title = (('' if ready else 'NOT READY · ') + f"{job}: {up.get('title', '')}")[:120]
subprocess.run(['gh', 'release', 'delete', job, '-y', '-R', os.environ['GITHUB_REPOSITORY']], capture_output=True)
subprocess.run(['gh', 'release', 'create', job, os.path.join(J, 'final.mp4'), '--prerelease', '--latest=false', '--title', title, '--notes-file', nf,
                '-R', os.environ['GITHUB_REPOSITORY']], check=True)
print('release ready:', title)
