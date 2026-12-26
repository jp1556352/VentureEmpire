# Account-based multiplayer

Multiplayer uses the existing Wix member login, validated server-side against VentureEmpire's OAuth client/site. The Supabase edge endpoint rejects visitor tokens. Rooms and company revisions stay in Supabase; Wix solo saves are untouched. Each team member's Wix member ID, nickname and join date are persisted.

New shared companies start with £60,000 in headquarters. A private invite link or code grants immediate membership to a signed-in player, and each newly approved teammate adds £15,000 to the shared pot once. Existing members can reopen a company without another bonus. Only share the invite with trusted people. Previously pending members can reopen the invite to join directly. Deletion votes remain anonymous to teammates; the current rule is one Yes to delete. Private chat group invitations and moderation remain separate.

Return to joined teams from My multiplayer companies on any device. Existing company balances are preserved. Invite links store a pending invitation in session storage for up to 30 minutes during secure sign-in.

Deployment: apply the membership, private chat, deletion vote, direct invite and 26 December 2026 team privilege-isolation migrations, deploy ve-team-account with verify_jwt=false (the function validates Wix access tokens itself before database access), and publish the updated frontend. The `ve-team-account` Edge Function and `ve_team_member` RPC reject developer, test and privilege fields on `create`/`save`; staging application and live verification are still pending. Never grant anonymous or authenticated access to the service-only team RPC or put a service-role key in the public client. Public purchases remain disabled.
