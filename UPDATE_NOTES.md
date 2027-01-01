# Reminder recipient filtering — targeted patch

Apply `src/pages/OurReminders.tsx` to the matching GitHub path. No SQL migration required.

The floating reminder component now excludes records whose `created_by` equals the signed-in user's ID. The author can still view and manage reminders on the Our Reminders page; their own reminder will not float for them. The partner can still receive it.

This patch does not implement Family Music, Family Chats, or Family Reminders. Family recipients will need explicit family-scoped permissions and author filtering in their own module.

Build verification was not completed: dependency installation timed out. Test with both partner accounts after deployment.
