import RowActionMenu from '../../components/tables/RowActionMenu'
import PageDataLoading from '../../components/feedback/PageDataLoading'
import TableSearch from '../../components/tables/TableSearch'
import FormDialog from '../../components/dialogs/FormDialog'
import { useEffect, useState } from 'react'
import { Check, LockKeyhole, Pencil, Plus, Trash2, UsersRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { canManageRoles } from '../../lib/adminConfig'
import { roleManagementApi } from '../../lib/api'
import { confirmAction } from '../../lib/confirmAction'
import { formatDate } from '../../lib/formatDate'
import TablePageSizeSelect from '../../components/tables/TablePageSizeSelect'
import TablePagination from '../../components/tables/TablePagination'

function RoleManagement() {
  const { user } = useAuth()
  const canCreateRoles = canManageRoles(user)
  const [roles, setRoles] = useState([])
  const [roleName, setRoleName] = useState('')
  const [editingSlug, setEditingSlug] = useState(null)
  const [roleDialogOpen, setRoleDialogOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loading, setLoading] = useState(true)
  const [savingRole, setSavingRole] = useState(false)
  const [deletingSlug, setDeletingSlug] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadRoles() {
      try {
        const payload = await roleManagementApi.getRoles()
        if (!active) return
        setRoles(payload.roles)
      } catch (loadError) {
        if (active) setError(loadError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadRoles()
    return () => { active = false }
  }, [])

  function closeRoleDialog() {
    setRoleName('')
    setEditingSlug(null)
    setRoleDialogOpen(false)
    setError('')
  }

  function createRole() {
    if (!canCreateRoles) return
    setRoleName('')
    setEditingSlug(null)
    setError('')
    setRoleDialogOpen(true)
  }

  async function editRole(role) {
    const confirmation = await confirmAction({
      title: 'Edit this role?',
      text: `Changes to ${role.name} will affect every account assigned to this role.`,
      confirmButtonText: 'Edit',
    })
    if (!confirmation.isConfirmed) return

    setRoleName(role.name)
    setEditingSlug(role.slug)
    setError('')
    setRoleDialogOpen(true)
  }

  async function saveRole(event) {
    event.preventDefault()
    setSavingRole(true)
    setError('')

    try {
      const payload = { name: roleName }
      const response = editingSlug
        ? await roleManagementApi.updateRole(editingSlug, payload)
        : await roleManagementApi.createRole(payload)

      setRoles((current) => editingSlug
        ? current.map((role) => role.slug === editingSlug ? { ...role, ...response.role } : role)
        : [...current, { ...response.role, users_count: 0 }].sort((first, second) => first.name.localeCompare(second.name)))
      closeRoleDialog()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSavingRole(false)
    }
  }

  async function deleteRole(role) {
    if (role.users_count > 0) {
      await confirmAction({
        title: 'Role is in use',
        text: `Reassign the ${role.users_count} accounts using ${role.name} before deleting it.`,
        confirmButtonText: 'Got it',
        showCancelButton: false,
      })
      return
    }
    const confirmation = await confirmAction({
      title: `Delete ${role.name}?`,
      text: 'This action cannot be undone.',
      confirmButtonText: 'Delete role',
      destructive: true,
    })
    if (!confirmation.isConfirmed) return

    setDeletingSlug(role.slug)
    setError('')

    try {
      await roleManagementApi.deleteRole(role.slug)
      setRoles((current) => current.filter((item) => item.slug !== role.slug))
    } catch (deleteError) {
      setError(deleteError.message)
    } finally {
      setDeletingSlug(null)
    }
  }

  const filteredRoles = roles.filter((role) => `${role.name} ${role.slug}`.toLowerCase().includes(search.toLowerCase()))
  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visibleRoles = filteredRoles.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  return (
    <div className="role-management">
      {error && !roleDialogOpen && <p className="role-feedback role-feedback-error" role="alert">{error}</p>}

      <section className="panel role-table-panel">
        <div className="role-table-toolbar">
          <div className="role-table-heading">
            <UsersRound size={17} aria-hidden="true" />
            <div>
              <h2>Roles</h2>
              <p>{roles.length} {roles.length === 1 ? 'role' : 'roles'}</p>
            </div>
          </div>
          <div className="admin-toolbar role-table-actions">
            <TablePageSizeSelect value={pageSize} onChange={(value) => { setPageSize(value); setPage(1) }} />
            <TableSearch label="Search roles" value={search} onChange={value => { setSearch(value); setPage(1) }} />
            {canCreateRoles && <button className="admin-button admin-button-primary" onClick={createRole} type="button"><Plus size={15} aria-hidden="true" /> Create role</button>}
          </div>
        </div>
        {loading ? <PageDataLoading label="Loading roles..." /> : filteredRoles.length === 0 ? (
          <p className="role-empty">No matching roles.</p>
        ) : (
          <div className="admin-table-viewport admin-table-frame">
            <table className="admin-data-table role-table">
              <thead>
                <tr>
                  <th scope="col">Role</th>
                  <th scope="col">Users</th>
                  <th scope="col">Type</th>
                  <th scope="col">Created by</th>
                  <th scope="col">Created date</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleRoles.map((role) => (
                  <tr key={role.slug}>
                    <th scope="row">
                      <span className="role-table-name">{role.name}</span>
                      <span className="role-table-slug">{role.slug}</span>
                    </th>
                    <td>{role.users_count}</td>
                    <td>{role.is_system ? <span className="role-system-tag"><LockKeyhole size={11} aria-hidden="true" /> System</span> : <span className="role-custom-tag">Custom</span>}</td>
                    <td>{role.created_by ?? 'System'}</td>
                    <td>{formatDate(role.created_at)}</td>
                    <td>
                      {canCreateRoles && (
                        <RowActionMenu label={`Actions for ${role.name}`} actions={[
                          { label: 'Edit role', icon: Pencil, onSelect: () => editRole(role) },
                          { label: 'Delete role', icon: Trash2, danger: true, disabled: deletingSlug === role.slug, onSelect: () => deleteRole(role) },
                        ]} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && filteredRoles.length > 0 && <TablePagination page={currentPage} pageSize={pageSize} total={filteredRoles.length} onPageChange={setPage} />}
      </section>

      {roleDialogOpen && (
        <FormDialog title={editingSlug ? 'Edit role' : 'Create role'} saving={savingRole} onClose={closeRoleDialog} onSubmit={saveRole}>
          <div className="admin-dialog-body">
            {error && <p className="role-feedback role-feedback-error" role="alert">{error}</p>}
            <label className="role-field">
              <span>Role name</span>
              <input autoFocus maxLength={80} minLength={2} onChange={(event) => setRoleName(event.target.value)} required value={roleName} />
            </label>
          </div>
          <div className="admin-dialog-footer">
            <button className="admin-button" disabled={savingRole} onClick={closeRoleDialog} type="button">Cancel</button>
            <button className="admin-button admin-button-primary" disabled={savingRole} type="submit">
              {editingSlug ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
              {savingRole ? 'Saving…' : editingSlug ? 'Save role' : 'Create role'}
            </button>
          </div>
        </FormDialog>
      )}
    </div>
  )
}

export default RoleManagement
