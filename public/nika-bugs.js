// Nika • bug_reports is admin-read-only. Only bugPublish may change a report.
(function () {
    'use strict';
    const batch = 30;
    const clock = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    });
    const date = ms => Number.isFinite(ms) && Math.abs(ms) < 8.64e15 ? clock.format(ms) : '';
    const issue = n => Number.isSafeInteger(n) && n > 0;
    const pending = new Set();
    let session;

    function el(tag, cls, value) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (value != null) e.textContent = value;
        return e;
    }
    function button(text, action) {
        const b = el('button', '', text);
        b.type = 'button';
        b.addEventListener('click', action);
        return b;
    }
    function note(text) {
        const n = el('div', 'nb-note', text);
        n.setAttribute('role', 'status');
        return n;
    }
    function field(parent, title, value) {
        if (!value) return;
        parent.append(el('strong', '', title), el('div', 'nb-text', value));
    }

    // Admin SDK uploads may have no download token. Fetch private bytes on demand
    // with the named admin session, never a permanent share link.
    function photo(view, row, body, id, d) {
        if (!d.uid || !/^[^/\\]+$/.test(d.uid) || !/^[a-z0-9]{8,40}$/.test(id) ||
            d.image !== 'bug-shots/' + d.uid + '/' + id + '.jpg') return;
        const msg = note('');
        let objectURL, request;
        function hide() {
            if (request) request.abort();
            request = null;
            if (objectURL) URL.revokeObjectURL(objectURL);
            objectURL = null;
            msg.replaceChildren();
            toggle.disabled = false;
            toggle.textContent = 'View screenshot';
        }
        const toggle = button('View screenshot', async () => {
            if (objectURL) return hide();
            const ctrl = request = new AbortController();
            toggle.disabled = true;
            msg.textContent = 'Loading…';
            try {
                const user = adminApp.auth().currentUser;
                const token = await user.getIdToken();
                if (request !== ctrl || view !== session || adminApp.auth().currentUser !== user) return;
                const url = 'https://firebasestorage.googleapis.com/v0/b/' +
                    encodeURIComponent(adminApp.options.storageBucket) + '/o/' + encodeURIComponent(d.image) + '?alt=media';
                const response = await fetch(url, {
                    headers: { Authorization: 'Firebase ' + token }, signal: ctrl.signal,
                    cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer'
                });
                if (!response.ok) throw Error();
                const blob = await response.blob();
                if (blob.type !== 'image/jpeg' || !blob.size || blob.size > 5 * 1024 * 1024) throw Error();
                if (request !== ctrl || view !== session || !row.open || !row.isConnected) return;
                const img = el('img');
                img.alt = 'Report screenshot · Team only';
                img.src = objectURL = URL.createObjectURL(blob);
                img.onerror = () => {
                    if (request === ctrl) { hide(); msg.textContent = 'Screenshot unavailable.'; }
                };
                msg.replaceChildren(img);
                toggle.textContent = 'Hide screenshot';
            } catch (_) {
                if (request === ctrl) msg.textContent = 'Screenshot unavailable.';
            } finally {
                if (request === ctrl) toggle.disabled = false;
            }
        });
        row.addEventListener('toggle', () => { if (!row.open) hide(); });
        view.photos.set(row, hide);
        body.append(toggle, msg);
    }

    function publishControls(view, row, body, id) {
        const box = el('div', 'nb-confirm');
        const cancel = button('Cancel', () => { box.hidden = true; start.hidden = false; start.focus(); });
        const start = button('Create Issue now', () => {
            if (!row.open) return;
            start.hidden = true;
            box.hidden = false;
            cancel.focus();
        });
        start.className = 'nb-primary';
        const send = button('Publish to GitHub', async () => {
            if (pending.has(id) || !row.open || box.hidden || session !== view || !row.isConnected) return;
            pending.add(id);
            send.disabled = cancel.disabled = true;
            row.setAttribute('aria-busy', 'true');
            send.textContent = 'Publishing…';
            let message;
            try {
                const result = await adminApp.functions().httpsCallable('bugPublish')({ id });
                message = result.data?.dryRun ? 'Test only. No public Issue.' : 'Report processed.';
            } catch (error) {
                const reason = error.details?.code;
                message = reason === 'state' ? 'Report changed. Check its current status.' :
                    reason === 'offline' ? 'Service unavailable. Check GitHub before trying again.' :
                    'Publication unconfirmed. Check GitHub before trying again.';
            } finally {
                pending.delete(id);
            }
            if (session !== view) return;
            // Re-read after success or failure. Never replay a public action automatically.
            try {
                const snap = await db.collection('bug_reports').doc(id).get({ source: 'server' });
                if (session !== view || !row.isConnected) return;
                view.photos.get(row)?.();
                view.photos.delete(row);
                if (!snap.exists) { row.remove(); view.msg.textContent = 'Report no longer available.'; return; }
                const next = report(view, snap);
                row.replaceWith(next);
                next.open = true;
                next.querySelector('summary').focus({ preventScroll: true });
                next.append(note(message));
            } catch (_) {
                row.removeAttribute('aria-busy');
                box.replaceChildren(note(message + ' Refresh for the current status.'));
            }
        });
        send.className = 'nb-primary';
        box.hidden = true;
        box.append(el('p', '', 'Publish this report on public GitHub? The server checks the text and steps again. Screenshots and error logs stay private.'), cancel, send);
        row.addEventListener('toggle', () => {
            if (!row.open && !send.disabled) { box.hidden = true; start.hidden = false; }
        });
        body.append(start, box);
    }

    function report(view, snap) {
        const d = snap.data(), id = snap.id;
        const row = el('details', 'nb-row');
        const summary = el('summary');
        const kind = d.dryRun ? 'Test' : d.status === 'held' ? 'Held' : d.status === 'publishing' ? 'Publishing' :
            d.status === 'closed' ? (d.fixed ? 'Fixed ✓' : 'Closed') : d.status === 'open' ? 'Open' : 'Unknown';
        const badge = el('span', 'nb-badge', kind);
        badge.dataset.state = kind.split(' ')[0];
        const privateText = d.masked !== true || d.held === 'mask';
        const line = el('span', 'nb-line');
        line.append(badge, el('b', '', d.page || 'App'), el('span', '', d.ver), el('time', '', date(d.createdAtMs)));
        const caption = privateText ? 'Private · masking incomplete' : d.text || 'No description';
        const title = el('span', 'nb-caption', caption);
        summary.append(line, title);
        const body = el('div', 'nb-body');
        const meta = [d.lang, d.screen, d.ua, /^r-[a-f0-9]{8}$/.test(d.reporter) ? d.reporter : ''].filter(Boolean);
        if (d.closedAtMs) meta.push('Closed ' + date(d.closedAtMs));
        if (d.status === 'held') body.append(el('b', 'nb-reason', d.held === 'mask' ?
            'Privacy check pending · may contain personal data' : 'GitHub publication pending'));
        if (privateText) field(body, 'Report', d.text);
        field(body, 'Steps', d.steps);
        body.append(el('div', 'nb-meta', meta.join(' · ')));
        const number = issue(d.issue) ? d.issue : d.dupOf;
        if (issue(number) && !d.dryRun) {
            const link = el('a', '', (issue(d.dupOf) ? 'Duplicate · ' : '') + '#' + number + ' ↗');
            link.href = 'https://github.com/mlpditto/INTERN-PORT/issues/' + number;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            body.append(link);
        }
        const logs = Array.isArray(d.errorsTeam) ? d.errorsTeam.filter(x => typeof x === 'string').join('\n') : '';
        if (logs || d.image) {
            const team = el('div', 'nb-team');
            team.append(el('strong', '', '🔒 Team only'));
            if (logs) team.append(el('pre', '', logs));
            photo(view, row, team, id, d);
            body.append(team);
        }
        if (d.status === 'held' && d.issue == null && d.dupOf == null && !d.dryRun && d.text && /^[a-z0-9]{8,40}$/.test(id)) {
            if (pending.has(id)) body.append(note('Publishing… Refresh for the result.'));
            else publishControls(view, row, body, id);
        }
        row.append(summary, body);
        return row;
    }

    async function load(view) {
        const { list, more, msg, refresh } = view;
        more.disabled = refresh.disabled = true;
        msg.textContent = 'Loading…';
        try {
            let q = db.collection('bug_reports').orderBy('createdAtMs', 'desc');
            if (view.last) q = q.startAfter(view.last);
            const { docs } = await q.limit(batch + 1).get({ source: 'server' });
            if (session !== view) return;
            const page = docs.slice(0, batch);
            const rows = page.map(doc => report(view, doc));
            list.append(...rows);
            view.last = page[page.length - 1];
            more.hidden = docs.length <= batch;
            msg.textContent = list.childElementCount ? '' : 'No reports yet.';
        } catch (_) {
            msg.textContent = 'Could not load reports. Check your access or connection.';
        } finally {
            more.disabled = refresh.disabled = false;
        }
    }

    function close() {
        if (!session) return;
        session.photos.forEach(fn => fn());
        session.host.replaceChildren();
        session = null;
    }
    function open() {
        close();
        const host = document.getElementById('tab-bugs');
        const toolbar = el('div', 'nb-bar');
        const refresh = button('↻ Refresh', open);
        const list = el('div', 'nb-list');
        const msg = note('');
        const more = button('Load more', () => load(view));
        more.hidden = true;
        toolbar.append(el('strong', '', 'Bug reports'), el('span', '', 'Newest first · Bangkok time'), refresh);
        host.append(toolbar, msg, list, more);
        const view = session = { host, list, refresh, msg, more, photos: new Map() };
        load(view);
    }
    window.nikaBugs = { open, close };
})();
