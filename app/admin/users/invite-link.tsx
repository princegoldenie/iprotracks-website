import { inviteStaffAction, setStaffAccessAction } from "@/app/actions/admin-users";

type Member = { id: string; email: string | null; role: string; access_active: boolean };

export default function InviteSignupLink({ members }: { members: Member[] }) {
  const staff = members.filter((member) => member.role !== "student");
  return <section className="authoring-panel admin-members-panel">
    <div className="panel-eyebrow">STAFF PROVISIONING · SUPER ADMIN ONLY</div>
    <h2>Invite authorized staff</h2>
    <p className="panel-description">Enter their email, choose the role you authorize, and send a secure invitation. New invitees do not need to register as learners first. Existing accounts can be granted staff access without creating a duplicate profile.</p>
    <form className="admin-member-role-form" action={inviteStaffAction}>
      <label>Full name<input name="fullName" required minLength={2} maxLength={120} placeholder="Staff member's full name"/></label>
      <label>Email address<input name="email" required type="email" maxLength={320} placeholder="name@example.com"/></label>
      <label>Authorized role<select name="role" required defaultValue="instructor">
        <option value="instructor">Instructor</option><option value="instructional_designer">Instructional Designer / Course Creator</option><option value="academic_admin">Academic Admin Staff</option><option value="admin">Operations Admin</option><option value="super_admin">Super Admin</option>
      </select></label>
      <button className="button-primary" type="submit">Send staff invitation ↗</button>
    </form>
    <div className="panel-eyebrow" style={{marginTop:"1.5rem"}}>AUTHORIZED STAFF DIRECTORY · {staff.length}</div>
    {staff.length ? <div className="admin-member-list">{staff.map((member) => <article className="admin-member-card" key={member.id}>
      <div className="admin-member-identity"><div className="admin-member-avatar">{(member.email||"S").slice(0,1).toUpperCase()}</div><div><strong>{member.email||"Email unavailable"}</strong><span className={"status-pill status-"+member.role}>{member.role.replaceAll("_"," ")}</span><span className={"status-pill "+(member.access_active?"status-published":"status-rejected")}>{member.access_active?"ACTIVE ACCESS":"DEACTIVATED"}</span></div></div>
      {member.role === "super_admin" ? <small>Super Admin access is protected from routine deactivation.</small> : <form action={setStaffAccessAction}><input type="hidden" name="profileId" value={member.id}/><input type="hidden" name="action" value={member.access_active?"deactivate":"activate"}/><button className={member.access_active?"header-cta":"button-primary"} type="submit">{member.access_active?"Deactivate access":"Reactivate access"}</button></form>}
    </article>)}</div> : <p>No authorized staff accounts have been assigned yet.</p>}
  </section>;
}
