# Bot 11, the publisher: uploads the film to YouTube with its title, description, tags and category, and schedules it.
# Uses your own YouTube OAuth client (secrets YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN). Standard library only.
#   python bots/publish.py upload <job> [--at 2026-12-20T18:00 --tz Asia/Bangkok] [--private]
#       uploads as private; with --at, YouTube publishes it by itself at that time (publishAt). Writes <job>/published.json
#   python bots/publish.py schedule <video id> --at ... --tz ...   (sets publishAt on an uploaded private video: the approval step)
#   python bots/publish.py pin <job>       posts the pinned comment text as your comment (pinning itself is done in the app)
#   python bots/publish.py stats           views and likes of every film in data/history.json (for the teacher)
import json, os, sys, time, urllib.request, urllib.parse, urllib.error, datetime
from zoneinfo import ZoneInfo

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def token():
    body = urllib.parse.urlencode({'client_id': os.environ['YT_CLIENT_ID'], 'client_secret': os.environ['YT_CLIENT_SECRET'],
                                   'refresh_token': os.environ['YT_REFRESH_TOKEN'], 'grant_type': 'refresh_token'}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request('https://oauth2.googleapis.com/token', data=body), timeout=60) as r: return json.loads(r.read())['access_token']
    except urllib.error.HTTPError as e:
        err = e.read().decode(errors='replace')[:400]; print('::error::YouTube key refused by Google:', err, flush=True)
        hint = {'invalid_grant': 'YT_REFRESH_TOKEN is wrong, expired or revoked. Make a new one (SETUP-IPHONE.md, section 3 "The upload key"), and make sure the '
                                 'app is "In production" (in Testing, the key dies after 7 days).',
                'invalid_client': 'YT_CLIENT_ID or YT_CLIENT_SECRET is wrong (check for spaces, and that both come from the same OAuth client).',
                'unauthorized_client': 'the refresh token was made with a different client: in the OAuth Playground, tick "Use your own OAuth '
                                       'credentials" and paste YOUR client ID and secret, then make a new refresh token.'}
        raise SystemExit('YouTube key problem: ' + next((v for k, v in hint.items() if k in err), err))
def api(method, url, tok, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json', **(headers or {})})
    with urllib.request.urlopen(req, timeout=120) as r: return r.status, dict(r.headers), r.read()

def when(at, tz):
    """'2026-12-20T18:00' in the given time zone -> RFC 3339 UTC; must be at least 15 minutes ahead"""
    t = datetime.datetime.fromisoformat(at).replace(tzinfo=ZoneInfo(tz or 'UTC'))
    if t < datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=15): raise SystemExit(f'the publish time {t} is not in the future (at least 15 min ahead)')
    return t.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z')

def upload(job, at=None, tz=None):
    up = json.load(open(os.path.join(job, 'upload.json'))); video = os.path.join(job, 'final.mp4')
    # Not made for kids (keeps comments and the end screen); altered/synthetic content: no (a cartoon, not realistic footage,
    # and the narrator does not imitate a real person); standard YouTube licence; public view count; embeddable.
    status = {'privacyStatus': 'private', 'selfDeclaredMadeForKids': False, 'containsSyntheticMedia': False,
              'license': 'youtube', 'publicStatsViewable': True, 'embeddable': True}
    if at: status['publishAt'] = when(at, tz)
    meta = {'snippet': {'title': up['title'], 'description': up['description'], 'tags': up['tags'][:30], 'categoryId': up.get('category', '27'),
                        'defaultLanguage': 'en', 'defaultAudioLanguage': 'en'}, 'status': status}
    tok = token(); size = os.path.getsize(video)
    # resumable upload: start a session, then send the file in 8 MB pieces, resuming after a dropped connection
    st, h, _ = api('POST', 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', tok, meta,
                   {'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': str(size)})
    loc = h.get('Location') or h.get('location'); sent = 0; res = None; f = open(video, 'rb'); CH = 8 * 1024 * 1024
    while res is None:
        f.seek(sent); piece = f.read(CH); end = sent + len(piece) - 1
        req = urllib.request.Request(loc, data=piece, method='PUT', headers={'Authorization': 'Bearer ' + tok, 'Content-Length': str(len(piece)), 'Content-Range': f'bytes {sent}-{end}/{size}'})
        try:
            with urllib.request.urlopen(req, timeout=300) as r: res = json.loads(r.read())
        except urllib.error.HTTPError as e:
            if e.code == 308: rng = e.headers.get('Range'); sent = int(rng.split('-')[1]) + 1 if rng else 0; print(f'  uploaded {sent * 100 // size}%')
            elif e.code in (500, 502, 503, 504): time.sleep(5)
            else: raise SystemExit(f'upload failed: {e.code} {e.read()[:500]!r}')
    vid = res['id']; print('uploaded https://youtu.be/' + vid, '(scheduled ' + status['publishAt'] + ')' if at else '(private)')
    out = {'id': vid, 'url': 'https://youtu.be/' + vid, 'studio': f'https://studio.youtube.com/video/{vid}/edit', 'publishAt': status.get('publishAt'),
           'privacy_after_upload': res.get('status', {}).get('privacyStatus'), 'upload_status': res.get('status', {}).get('uploadStatus')}
    json.dump(out, open(os.path.join(job, 'published.json'), 'w'), indent=1)
    try: comment(tok, vid, up.get('pinned'))
    except Exception as e: print('  (comment not posted:', e, ')')
    return out

def comment(tok, vid, text):
    if not text: return
    api('POST', 'https://www.googleapis.com/youtube/v3/commentThreads?part=snippet', tok, {'snippet': {'videoId': vid, 'topLevelComment': {'snippet': {'textOriginal': text}}}})
    print('  posted the comment (open the video in the YouTube app to pin it: the API cannot pin)')

def schedule(vid, at, tz):
    tok = token(); _, _, b = api('GET', f'https://www.googleapis.com/youtube/v3/videos?part=status&id={vid}', tok)
    stt = json.loads(b)['items'][0]['status']
    stt.update({'privacyStatus': 'private', 'publishAt': when(at, tz)} if at else {'privacyStatus': 'public'}); stt.pop('uploadStatus', None); stt.pop('rejectionReason', None); stt.pop('failureReason', None)
    api('PUT', 'https://www.googleapis.com/youtube/v3/videos?part=status', tok, {'id': vid, 'status': stt})
    print('scheduled', vid, stt.get('publishAt') or 'public now')

def unpublish(vid):
    """stop a film: private, and no scheduled publish (works for scheduled and already-public videos)"""
    tok = token(); _, _, b = api('GET', f'https://www.googleapis.com/youtube/v3/videos?part=status&id={vid}', tok)
    stt = json.loads(b)['items'][0]['status']; stt['privacyStatus'] = 'private'
    for k in ('publishAt', 'uploadStatus', 'rejectionReason', 'failureReason'): stt.pop(k, None)
    api('PUT', 'https://www.googleapis.com/youtube/v3/videos?part=status', tok, {'id': vid, 'status': stt})
    print('stopped', vid, ': private, not scheduled')

def stats():
    hp = os.path.join(ROOT, 'data', 'history.json'); hist = json.load(open(hp)) if os.path.exists(hp) else []
    ids = [h['video'] for h in hist if h.get('video')]
    if not ids: return print('no films yet')
    tok = token(); _, _, b = api('GET', 'https://www.googleapis.com/youtube/v3/videos?part=statistics&id=' + ','.join(ids[:50]), tok)
    st = {i['id']: i['statistics'] for i in json.loads(b).get('items', [])}
    for h in hist:
        if h.get('video') in st: h['stats'] = st[h['video']]
    json.dump(hist, open(hp, 'w'), indent=1); print(json.dumps([(h['topic'], h.get('stats', {}).get('viewCount')) for h in hist]))

if __name__ == '__main__':
    a = sys.argv[1:]; opt = lambda k: a[a.index(k) + 1] if k in a and a.index(k) + 1 < len(a) and a[a.index(k) + 1] else None
    if a[0] == 'upload': upload(a[1], opt('--at'), opt('--tz'))
    elif a[0] == 'schedule': schedule(a[1], opt('--at'), opt('--tz'))
    elif a[0] == 'pin': comment(token(), json.load(open(os.path.join(a[1], 'published.json')))['id'], json.load(open(os.path.join(a[1], 'upload.json'))).get('pinned'))
    elif a[0] == 'stop': unpublish(a[1])
    elif a[0] == 'stats': stats()
