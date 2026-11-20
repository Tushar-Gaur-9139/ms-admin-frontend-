import RowActionMenu from '../../components/tables/RowActionMenu'
import PageDataLoading from '../../components/feedback/PageDataLoading'
import TableSearch from '../../components/tables/TableSearch'
import FormDialog from '../../components/dialogs/FormDialog'
import { Link, useSearchParams } from 'react-router-dom'
import { Ban, Check, CircleCheck, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import TablePagination from '../../components/tables/TablePagination'
import { userManagementApi } from '../../lib/api'
import { confirmAction } from '../../lib/confirmAction'
import { formatDate, formatDateTime } from '../../lib/formatDate'

const defaultTableControls = { search: '', page: 1, pageSize: 10 }
const emptyUserForm = { name: '', email: '', role: '', password: '' }
const privilegedRoles = ['admin', 'super_admin']
const actionLabels = {
  created: 'Created',
  updated: 'Updated',
  role_changed: 'Role changed',
  blocked: 'Blocked',
  unblocked: 'Unblocked',
  deleted: 'Deleted',
}

function UserManagement() {
  const { user: currentUser } = useAuth()
  const [searchParams] = useSearchParams()
  const showActivity = searchParams.get('tab') === 'activity'
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [activity, setActivity] = useState([])
  const [assignments, setAssignments] = useState({})
  const [userForm, setUserForm] = useState(emptyUserForm)
  const [editingUser, setEditingUser] = useState(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [tableControls, setTableControls] = useState({ accounts: defaultTableControls, activity: defaultTableControls })
  const [loading, setLoading] = useState(true)
  const [savingUser, setSavingUser] = useState(false)
  const [savingRoleId, setSavingRoleId] = useState(null)
  const [busyUserId, setBusyUserId] = useState(null)
  const [error, setError] = useState('')
  const isSuperAdmin = currentUser.role === 'super_admin'

  useEffect(() => {
    let active = true

    async function loadUsers() {
      try {
        const payload = await userManagementApi.getUsers()
        if (!active) return
        setUsers(payload.users)
        setRoles(payload.roles)
        setActivity(payload.activity ?? [])
        setAssignments(Object.fromEntries(payload.users.map((user) => [user.id, user.role])))
      } catch (loadError) {
        if (active) setError(loadError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadUsers()
    return () => { active = false }
  }, [])

  function rememberActivity(entry) {
    if (!entry) return
    setActivity((current) => [entry, ...current.filter((item) => item.id !== entry.id)].slice(0, 50))
  }

  function closeDialog() {
    setDialogOpen(false)
    setEditingUser(null)
    setUserForm(emptyUserForm)
    setError('')
  }

  function startCreateUser() {
    setEditingUser(null)
    setUserForm({ ...emptyUserForm, role: roles.find((role) => role.slug === 'customer')?.slug ?? roles[0]?.slug ?? '' })
    setError('')
    setDialogOpen(true)
  }

  async function startEditUser(user) {
    const confirmation = await confirmAction({
      title: 'Edit user account?',
      text: `You can update ${user.name}'s profile and role assignment.`,
      confirmButtonText: 'Continue to edit',
    })
    if (!confirmation.isConfirmed) return

    setEditingUser(user)
    setUserForm({ name: user.name, email: user.email, role: user.role, password: '' })
    setError('')
    setDialogOpen(true)
  }

  async function saveUser(event) {
    event.preventDefault()
    setSavingUser(true)
    setError('')

    try {
      const payload = { name: userForm.name, email: userForm.email, role: userForm.role }
      if (userForm.password) payload.password = userForm.password

      const response = editingUser
        ? await userManagementApi.updateUser(editingUser.id, payload)
        : await userManagementApi.createUser(payload)
      const savedUser = response.user

      setUsers((current) => editingUser
        ? current.map((user) => user.id === editingUser.id ? savedUser : user)
        : [...current, savedUser].sort((first, second) => first.name.localeCompare(second.name)))
      setAssignments((current) => ({ ...current, [savedUser.id]: savedUser.role }))
      rememberActivity(response.activity)
      closeDialog()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSavingUser(false)
    }
  }

  async function saveAssignedRole(user) {
    const role = assignments[user.id] ?? user.role
    if (role === user.role) return

    setSavingRoleId(user.id)
    setError('')

    try {
      const response = await userManagementApi.assignRole(user.id, role)
      setUsers((current) => current.map((item) => item.id === user.id ? response.user : item))
      setAssignments((current) => ({ ...current, [user.id]: response.user.role }))
      rememberActivity(response.activity)
    } catch (saveError) {
      setError(saveError.message)
      setAssignments((current) => ({ ...current, [user.id]: user.role }))
    } finally {
      setSavingRoleId(null)
    }
  }

  async function toggleUserStatus(user) {
    const nextStatus = !user.is_active
    const confirmation = await confirmAction({
      title: `${nextStatus ? 'Unblock' : 'Block'} ${user.name}?`,
      text: nextStatus
        ? 'This account will be able to sign in again.'
        : 'This account will lose access until it is unblocked.',
      confirmButtonText: nextStatus ? 'Unblock account' : 'Block account',
      destructive: !nextStatus,
    })
    if (!confirmation.isConfirmed) return

    setBusyUserId(user.id)
    setError('')

    try {
      const response = await userManagementApi.setUserStatus(user.id, nextStatus)
      setUsers((current) => current.map((item) => item.id === user.id ? response.user : item))
      rememberActivity(response.activity)
    } catch (statusError) {
      setError(statusError.message)
    } finally {
      setBusyUserId(null)
    }
  }

  async function deleteUser(user) {
    const confirmation = await confirmAction({
      title: `Delete ${user.name}'s account?`,
      text: 'This permanently removes the account and cannot be undone.',
      confirmButtonText: 'Delete account',
      destructive: true,
    })
    if (!confirmation.isConfirmed) return

    setBusyUserId(user.id)
    setError('')

    try {
      const response = await userManagementApi.deleteUser(user.id)
      setUsers((current) => current.filter((item) => item.id !== user.id))
      rememberActivity(response.activity)
    } catch (deleteError) {
      setError(deleteError.message)
    } finally {
      setBusyUserId(null)
    }
  }

  const currentTab = showActivity ? 'activity' : 'accounts'
  const { search, page, pageSize } = tableControls[currentTab]
  const query = search.trim().toLowerCase()
  const entries = showActivity ? activity : users
  const visibleEntries = entries.filter(entry => {
    const searchable = showActivity
      ? [entry.actor_name, entry.actor_role, entry.subject_name, entry.subject_email, actionLabels[entry.action] ?? entry.action, entry.summary]
      : [entry.name, entry.email]
    return searchable.join(' ').toLowerCase().includes(query)
  })
  const currentPage = Math.min(page, Math.max(1, Math.ceil(visibleEntries.length / pageSize)))
  const pageEntries = visibleEntries.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  function updateTableControls(changes) {
    setTableControls(current => ({ ...current, [currentTab]: { ...current[currentTab], ...changes } }))
  }

  const availableRoles = roles.filter((role) => isSuperAdmin || !privilegedRoles.includes(role.slug) || role.slug === editingUser?.role)
  return (
    <div className="role-management">
      {error && !dialogOpen && <p className="role-feedback role-feedback-error" role="alert">{error}</p>}

      <nav className="workspace-tabs" aria-label="User management">
        <Link to="/users" aria-current={!showActivity ? 'page' : undefined}>Accounts</Link>
        <Link to="/users?tab=activity" aria-current={showActivity ? 'page' : undefined}>Activity history</Link>
      </nav>

      <section className="panel role-table-panel">
        <header className="role-table-toolbar">
          <div className="role-table-heading">
            <UserRound size={17} aria-hidden="true" />
            <div>
              <h2>{showActivity ? 'Activity history' : 'User accounts'}</h2>
              <p>{entries.length} {showActivity ? (entries.length === 1 ? 'event' : 'events') : (entries.length === 1 ? 'account' : 'accounts')}</p>
            </div>
          </div>
          <div className="admin-toolbar role-table-actions">
            {!showActivity && <button className="admin-button admin-button-primary" onClick={startCreateUser} type="button"><Plus size={15} aria-hidden="true" /> Create user</button>}
            <TablePageSizeSelect value={pageSize} onChange={value => updateTableControls({ pageSize: value, page: 1 })} />
            <TableSearch label={showActivity ? 'Search activity' : 'Search users'} placeholder={showActivity ? 'Search activity' : 'Search people'} value={search} onChange={value => updateTableControls({ search: value, page: 1 })} />
          </div>
        </header>
        {loading ? (
          <PageDataLoading label={showActivity ? 'Loading activity...' : 'Loading users...'} />
        ) : visibleEntries.length === 0 ? (
          <p className="role-empty">{showActivity ? (query ? 'No matching activity.' : 'No account changes recorded yet.') : 'No matching users.'}</p>
        ) : (
          <div className="admin-table-viewport admin-table-frame">
            {showActivity ? (
              <table className="admin-data-table role-table user-activity-table">
                <thead>
                  <tr>
                    <th scope="col">When</th>
                    <th scope="col">Performed by</th>
                    <th scope="col">Action</th>
                    <th scope="col">Account</th>
                    <th scope="col">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {pageEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td>{formatDateTime(entry.created_at)}</td>
                      <th scope="row">
                        <span className="role-table-name">{entry.actor_name}</span>
                        <span className="role-table-slug">{entry.actor_role}</span>
                      </th>
                      <td>{actionLabels[entry.action] ?? entry.action}</td>
                      <td>
                        <span className="role-table-name">{entry.subject_name}</span>
                        <span className="role-table-slug">{entry.subject_email}</span>
                      </td>
                      <td>{entry.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="admin-data-table role-table user-role-table">
                <thead>
                  <tr>
                    <th scope="col">User</th>
                    <th scope="col">Role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Created by</th>
                    <th scope="col">Created date</th>
                    <th scope="col">Last changed by</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageEntries.map((user) => {
                    const selectedRole = assignments[user.id] ?? user.role
                    const protectedUser = !isSuperAdmin && privilegedRoles.includes(user.role)
                    const protectedRole = !isSuperAdmin && privilegedRoles.includes(selectedRole)
                    const isSelf = user.id === currentUser.id
                    const rowBusy = busyUserId === user.id
              
                    return (
                      <tr key={user.id}>
                        <th scope="row">
                          <span className="role-table-name">{user.name}</span>
                          <span className="role-table-slug">{user.email}</span>
                        </th>
                        <td>
                          <div className="user-role-editor">
                            <select
                              aria-label={`Role for ${user.name}`}
                              className="role-table-select"
                              disabled={isSelf || protectedUser}
                              onChange={(event) => setAssignments((current) => ({ ...current, [user.id]: event.target.value }))}
                              value={selectedRole}
                            >
                              {roles.filter((role) => isSuperAdmin || !privilegedRoles.includes(role.slug) || role.slug === user.role).map((role) => (
                                <option key={role.slug} value={role.slug}>{role.name}</option>
                              ))}
                            </select>
                            <button aria-label={`Save role for ${user.name}`} className="role-icon-button" disabled={selectedRole === user.role || savingRoleId === user.id || isSelf || protectedUser || protectedRole} onClick={() => saveAssignedRole(user)} title="Save role" type="button"><Check size={14} aria-hidden="true" /></button>
                          </div>
                        </td>
                        <td><span className={`user-status-tag${user.is_active ? ' user-status-active' : ' user-status-blocked'}`}>{user.is_active ? 'Active' : 'Blocked'}</span></td>
                        <td>{user.created_by ?? 'Self registration'}</td>
                        <td>{formatDate(user.created_at)}</td>
                        <td>
                          <span className="role-table-name">{user.last_changed_by ?? '—'}</span>
                          <span className="role-table-slug">{user.last_changed_at ? formatDateTime(user.last_changed_at) : 'No later changes'}</span>
                        </td>
                        <td>
                          <RowActionMenu label={`Actions for ${user.name}`} actions={[
                            { label: 'Edit user', icon: Pencil, disabled: rowBusy || protectedUser, onSelect: () => startEditUser(user) },
                            { label: user.is_active ? 'Block user' : 'Unblock user', icon: user.is_active ? Ban : CircleCheck, disabled: rowBusy || isSelf || protectedUser, onSelect: () => toggleUserStatus(user) },
                            { label: 'Delete user', icon: Trash2, danger: true, disabled: rowBusy || isSelf || protectedUser, onSelect: () => deleteUser(user) },
                          ]} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
        {!loading && <TablePagination page={currentPage} pageSize={pageSize} total={visibleEntries.length} onPageChange={value => updateTableControls({ page: value })} />}
      </section>

      {dialogOpen && (
        <FormDialog title={editingUser ? 'Edit user' : 'Create user'} saving={savingUser} onClose={closeDialog} onSubmit={saveUser}>
          <div className="admin-dialog-body">
            {error && <p className="role-feedback role-feedback-error" role="alert">{error}</p>}
            <label className="role-field">
              <span>Full name</span>
              <input autoFocus maxLength={255} minLength={2} onChange={(event) => setUserForm((current) => ({ ...current, name: event.target.value }))} required value={userForm.name} />
            </label>
            <label className="role-field">
              <span>Email address</span>
              <input autoComplete="email" maxLength={255} onChange={(event) => setUserForm((current) => ({ ...current, email: event.target.value }))} required type="email" value={userForm.email} />
            </label>
            <label className="role-field">
              <span>Role</span>
              <select disabled={editingUser?.id === currentUser.id} onChange={(event) => setUserForm((current) => ({ ...current, role: event.target.value }))} required value={userForm.role}>
                {availableRoles.map((role) => <option key={role.slug} value={role.slug}>{role.name}</option>)}
              </select>
            </label>
            <label className="role-field">
              <span>{editingUser ? 'New password (optional)' : 'Temporary password'}</span>
              <input autoComplete="new-password" minLength={8} onChange={(event) => setUserForm((current) => ({ ...current, password: event.target.value }))} required={!editingUser} type="password" value={userForm.password} />
            </label>
          </div>
          <div className="admin-dialog-footer">
            <button className="admin-button" disabled={savingUser} onClick={closeDialog} type="button">Cancel</button>
            <button className="admin-button admin-button-primary" disabled={savingUser} type="submit">
              {savingUser ? 'Saving…' : editingUser ? 'Save changes' : 'Create user'}
            </button>
          </div>
        </FormDialog>
      )}
    </div>
  )
}

export default UserManagement
