const uuid = value => typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const email = value => typeof value === 'string' ? value.trim().toLowerCase() : '';

// Resolve developer permissions only on the server. The signed-in Wix member
// email must match the verified Supabase user before any permission row is read.
export async function resolveDeveloperPermissions(token, {
    project,
    serviceRoleKey,
    memberEmail,
    fetcher = fetch
} = {}) {
    if (typeof token !== 'string' || !token || token.length > 15000 ||
        typeof project !== 'string' || !project || !serviceRoleKey ||
        !email(memberEmail)) return null;

    const base = project.replace(/\/+$/, '');
    let auth;
    try {
        auth = await fetcher(base + '/auth/v1/user', {
            headers: {
                apikey: serviceRoleKey,
                Authorization: 'Bearer ' + token
            },
            signal: AbortSignal.timeout(10000)
        });
    } catch {
        throw new Error('Developer permissions could not be checked');
    }
    if (!auth?.ok) return null;

    let user;
    try {
        user = await auth.json();
    } catch {
        return null;
    }
    if (!uuid(user?.id) || user.is_anonymous === true) return null;
    const verifiedEmail = email(user.email);
    if (!verifiedEmail || verifiedEmail !== email(memberEmail)) return null;

    const query = new URLSearchParams({
        select: 'master_access,test_funds',
        user_id: 'eq.' + user.id,
        limit: '2'
    });
    let permissionsResponse;
    try {
        permissionsResponse = await fetcher(base + '/rest/v1/developer_access?' + query, {
            headers: {
                apikey: serviceRoleKey,
                Authorization: 'Bearer ' + serviceRoleKey
            },
            signal: AbortSignal.timeout(10000)
        });
    } catch {
        throw new Error('Developer permissions could not be checked');
    }
    if (!permissionsResponse.ok) throw new Error('Developer permissions could not be checked');

    let rows;
    try {
        rows = await permissionsResponse.json();
    } catch {
        throw new Error('Developer permissions could not be checked');
    }
    if (!Array.isArray(rows) || rows.length !== 1 || !rows[0] || typeof rows[0] !== 'object') return null;
    return {
        master_access: rows[0].master_access === true,
        test_funds: rows[0].test_funds === true
    };
}
