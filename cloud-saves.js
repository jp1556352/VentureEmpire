'use strict';

const CloudSaves = (() => {
    const projectUrl = "https://vclrpbebqwdogtkhhxzi.supabase.co";
    const publishableKey = "sb_publishable_JLjQw6JMK7l5H4HMzb7N3w_7tIJoPOL";
    const siteUrl = 'https://jp1556352.github.io/Venturely/';

    function mount({ dialog, button, readLocal, loadLocal }) {
        if (!window.supabase) {
            button.addEventListener('click', () => window.alert('Cloud saves could not load. Refresh to try again.'));
            return;
        }

        const client = window.supabase.createClient(projectUrl, publishableKey, {
            auth: { flowType: 'pkce' }
        });
        const saves = () => client.from('venturely_saves');
        const signIn = dialog.querySelector('[data-cloud-sign-in]');
        const actions = dialog.querySelector('[data-cloud-actions]');
        const account = dialog.querySelector('[data-cloud-account]');
        const status = dialog.querySelector('[data-cloud-status]');
        const controls = dialog.querySelectorAll('[data-cloud-work]');
        let user = null;
        let busy = false;

        function render() {
            signIn.hidden = Boolean(user);
            actions.hidden = !user;
            account.textContent = user ? 'Signed in as ' + (user.email || 'your Venturely account') : '';
            for (const control of controls) control.disabled = busy;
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

        button.onclick = () => dialog.showModal();
        dialog.querySelector('[data-cloud-close]').onclick = () => dialog.close();
        client.auth.onAuthStateChange((_event, session) => {
            const next = session?.user || null;
            if (user?.id !== next?.id) status.textContent = '';
            user = next;
            render();
        });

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
                status.textContent = 'Check your email and open the sign-in link on this device.';
            });
        };

        dialog.querySelector('[data-cloud-save]').onclick = () => void run(async userId => {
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
            status.textContent = 'Company saved to the cloud. You can load it on another device.';
        });

        dialog.querySelector('[data-cloud-load]').onclick = () => void run(async userId => {
            if (!userId) return;
            const current = await readCloud(userId);
            if (user?.id !== userId) return;
            if (!current) {
                status.textContent = 'There is no cloud save yet. Use Save to cloud on the device with your company.';
                return;
            }
            if (readLocal() && !window.confirm('Replace this device’s company with the cloud save?')) return;
            if (loadLocal(current.company)) {
                dialog.close();
                status.textContent = '';
            } else {
                status.textContent = 'The cloud company could not be loaded. Your local save was preserved.';
            }
        });

        dialog.querySelector('[data-cloud-sign-out]').onclick = () => void run(async () => {
            const { error } = await client.auth.signOut({ scope: 'local' });
            if (error) throw error;
            status.textContent = 'Signed out. Your company is still saved on this device.';
        });
        render();
    }

    return { mount };
})();
