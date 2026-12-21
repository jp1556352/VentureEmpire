'use strict';

const CloudSaves = (() => {
    const projectUrl = "https://vclrpbebqwdogtkhhxzi.supabase.co";
    const publishableKey = "sb_publishable_JLjQw6JMK7l5H4HMzb7N3w_7tIJoPOL";
    const siteUrl = location.protocol === 'file:' ? 'https://jp1556352.github.io/Venturely/' : new URL('./', location.href).href;

    function mount({ page, link, returningFromEmail, finishSignIn, readLocal, loadLocal }) {
        const signIn = page.querySelector('[data-cloud-sign-in]');
        const status = page.querySelector('[data-cloud-status]');
        if (!window.supabase) {
            signIn.hidden = true;
            status.textContent = 'Sign-in could not load. Refresh to try again.';
            return;
        }

        const client = window.supabase.createClient(projectUrl, publishableKey, {
            auth: { flowType: 'pkce' }
        });
        const saves = () => client.from('venturely_saves');
        const actions = page.querySelector('[data-cloud-actions]');
        const account = page.querySelector('[data-cloud-account]');
        const availability = page.querySelector('[data-cloud-availability]');
        const title = page.querySelector('h1');
        const controls = page.querySelectorAll('[data-cloud-work]');
        const noSave = 'No cloud save yet. Open Venturely in the browser with your company and choose Save to cloud.';
        let user = null;
        let busy = false;
        let ready = false;

        function render() {
            signIn.hidden = Boolean(user);
            actions.hidden = !user;
            title.textContent = user ? 'Cloud saves' : 'Sign in to Venturely';
            link.textContent = user ? 'Cloud saves' : 'Sign in';
            if (!page.hidden) document.title = title.textContent + ' | Venturely';
            account.textContent = user ? 'Signed in as ' + (user.email || 'your Venturely account') : '';
            for (const control of controls) control.disabled = busy || !ready;
        }

        async function run(operation) {
            if (busy) return;
            busy = true;
            status.textContent = '';
            render();
            try {
                await operation(user?.id);
            } catch {
                status.textContent = 'Cloud saves could not complete that request. Try again in a moment.';
            } finally {
                busy = false;
                render();
            }
        }

        async function readCloud(userId) {
            const { data, error } = await saves().select('company, revision')
                .eq('user_id', userId).maybeSingle();
            if (error) throw error;
            return data;
        }

        async function checkCloud(userId) {
            const checking = 'Checking for a cloud save…';
            availability.textContent = checking;
            let copy = 'Could not check for a cloud save. Try Load from cloud.';
            try {
                const { data, error } = await saves().select('updated_at').eq('user_id', userId).maybeSingle();
                if (!error) copy = data ? 'Cloud save available.' : noSave;
            } catch { /* Keep the retry message when the network is unavailable. */ }
            if (user?.id === userId && availability.textContent === checking) availability.textContent = copy;
        }

        client.auth.onAuthStateChange((event, session) => {
            const next = session?.user || null;
            const changed = user?.id !== next?.id;
            if (changed) status.textContent = '';
            user = next;
            if (event === 'INITIAL_SESSION') {
                ready = true;
                if (returningFromEmail) {
                    finishSignIn();
                    status.textContent = user ? 'Sign-in complete.'
                        : 'This link did not sign you in. Request a fresh link and open it in the same browser.';
                }
            }
            render();
            // Supabase holds a session lock inside auth event callbacks.
            if (changed && next) setTimeout(() => {
                if (user?.id === next.id) void checkCloud(next.id);
            }, 0);
        });
        if (returningFromEmail) status.textContent = 'Checking your sign-in link…';

        signIn.onsubmit = event => {
            event.preventDefault();
            const email = signIn.elements.email.value.trim();
            void run(async () => {
                const { error } = await client.auth.signInWithOtp({ email, options: { emailRedirectTo: siteUrl } });
                if (error) {
                    status.textContent = error.code === 'email_address_not_authorized'
                        ? 'Use the email address on your Supabase account for this preview.'
                        : 'Could not send the link. Check your email address and wait a minute before retrying.';
                    return;
                }
                status.textContent = 'Check your email and open the new link in the same browser you requested it from.';
            });
        };

        page.querySelector('[data-cloud-save]').onclick = () => void run(async userId => {
            if (!userId) return;
            const company = readLocal();
            if (!company) {
                status.textContent = 'There is no current company saved on this device.';
                return;
            }
            const current = await readCloud(userId);
            if (user?.id !== userId) return;
            if (current && !window.confirm('Replace your cloud save with the company from this device?')) return;

            const next = { company, revision: crypto.randomUUID(), updated_at: new Date().toISOString() };
            const result = current
                ? await saves().update(next).eq('user_id', userId).eq('revision', current.revision).select('revision').maybeSingle()
                : await saves().insert({ ...next, user_id: userId }).select('revision').single();
            if (user?.id !== userId) return;
            if (result.error?.code === '23505' || (!result.error && !result.data)) {
                status.textContent = 'The cloud save changed on another device. Review it before trying again.';
                return;
            }
            if (result.error) throw result.error;
            availability.textContent = 'Cloud save available.';
            status.textContent = 'Company saved to the cloud. You can load it on another device.';
        });

        page.querySelector('[data-cloud-load]').onclick = () => void run(async userId => {
            if (!userId) return;
            const current = await readCloud(userId);
            if (user?.id !== userId) return;
            if (!current) {
                availability.textContent = noSave;
                return;
            }
            availability.textContent = 'Cloud save available.';
            if (readLocal() && !window.confirm('Replace this device’s company with the cloud save?')) return;
            if (!loadLocal(current.company)) {
                status.textContent = 'The cloud company could not be loaded. Your local save was preserved.';
            }
        });

        page.querySelector('[data-cloud-sign-out]').onclick = () => void run(async () => {
            const { error } = await client.auth.signOut({ scope: 'local' });
            if (error) throw error;
            status.textContent = 'Signed out. Your company is still saved on this device.';
        });
        render();
    }

    return { mount };
})();
