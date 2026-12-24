
import { createClient } from
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

const supabase = createClient(
  'https://vclrpbebqwdogtkhhxzi.supabase.co',
  'sb_publishable_JLjQw6JMK7l5H4HMzb7N3w_7tIJoPOL',
    {
        auth: {
            storageKey: 've-developer-auth'
        }
    }
);

export async function getDeveloperPermissions() {
    const { data: { user }, error } =
        await supabase.auth.getUser();

    if (error || !user) return null;

    const { data, error: permissionError } =
        await supabase
            .from('developer_access')
            .select('master_access, test_funds')
            .eq('user_id', user.id)
            .maybeSingle();

    if (permissionError) return null;

    return data;
}

export async function developerLogin(email, password) {
    const { error } =
        await supabase.auth.signInWithPassword({
            email,
            password
        });

    if (error) throw error;

    const permissions = await getDeveloperPermissions();

    if (!permissions) {
        await supabase.auth.signOut();
        throw new Error('Developer access denied');
    }

    return permissions;
}

export async function developerLogout() {
    await supabase.auth.signOut();
}
