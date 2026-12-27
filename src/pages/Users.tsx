import { useEffect, useMemo, useState } from 'react';
import { Toast } from '../components/Toast';
import { ConfirmDialog, Field, Modal, PageHeader, TableSkeleton } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { roleLabel } from '../lib/roles';
import type { AccessRole, AccessUser, UserInput } from '../lib/types';

const emptyUser = (roleId: string): UserInput => ({
  name: '',
  phone: '',
  pin: '',
  roleId,
  active: true,
});

const emptyRole = () => ({
  name: '',
  nameUr: '',
  permissionKeys: ['dashboard'] as string[],
});

export function Users() {
  const {
    dict,
    lang,
    can,
    currentUser,
    accessUsers,
    accessRoles,
    accessPermissions,
    refreshAccess,
    upsertUser,
    deleteUser,
    upsertRole,
    deleteRole,
  } = useStore();
  const canUsers = can('users');
  const canRoles = can('roles');
  const [tab, setTab] = useState<'users' | 'roles'>(canUsers ? 'users' : 'roles');
  const [userForm, setUserForm] = useState<UserInput>(emptyUser(''));
  const [roleForm, setRoleForm] = useState(emptyRole());
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [editRoleId, setEditRoleId] = useState<string | null>(null);
  const [userOpen, setUserOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [deleteRoleId, setDeleteRoleId] = useState<string | null>(null);
  const [confirmUser, setConfirmUser] = useState(false);
  const [confirmRole, setConfirmRole] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const defaultRoleId = useMemo(() => {
    const salesman = accessRoles.find((role) => role.slug === 'salesman');
    return salesman?.id ?? accessRoles.find((role) => !role.isAdmin)?.id ?? accessRoles[0]?.id ?? '';
  }, [accessRoles]);

  useEffect(() => {
    if (!userForm.roleId && defaultRoleId) {
      setUserForm((prev) => ({ ...prev, roleId: defaultRoleId }));
    }
  }, [defaultRoleId, userForm.roleId]);

  useEffect(() => {
    void refreshAccess().catch((err: unknown) => {
      setLoadError(err instanceof Error ? err.message : dict.apiError);
    });
  }, [refreshAccess, dict.apiError]);

  const menuPerms = accessPermissions.filter((item) => item.kind === 'MENU');
  const featurePerms = accessPermissions.filter((item) => item.kind === 'FEATURE');
  const editingRole = accessRoles.find((role) => role.id === editRoleId) ?? null;

  const startEditUser = (user: AccessUser) => {
    setEditUserId(user.id);
    setUserForm({
      name: user.name,
      phone: user.phone,
      pin: '',
      roleId: user.roleId,
      active: user.active,
    });
    setTab('users');
    setUserOpen(true);
  };

  const startEditRole = (role: AccessRole) => {
    setEditRoleId(role.id);
    setRoleForm({
      name: role.name,
      nameUr: role.nameUr,
      permissionKeys: role.isAdmin ? accessPermissions.map((item) => item.key) : [...role.permissionKeys],
    });
    setTab('roles');
    setRoleOpen(true);
  };

  const togglePermission = (key: string) => {
    if (editingRole?.isAdmin) return;
    setRoleForm((prev) => ({
      ...prev,
      permissionKeys: prev.permissionKeys.includes(key)
        ? prev.permissionKeys.filter((item) => item !== key)
        : [...prev.permissionKeys, key],
    }));
  };

  const submitUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!can('users.write')) {
      setToast(dict.noAccess);
      return;
    }
    if (!userForm.name.trim() || !userForm.roleId) return;
    if (!editUserId && !userForm.pin.trim()) return;
    setConfirmUser(true);
  };

  const saveUser = async () => {
    if (busy) return;
    setBusy(true);
    const res = await upsertUser(userForm, editUserId ?? undefined);
    setBusy(false);
    if (!res.ok) {
      setToast(res.error);
      return;
    }
    setToast(dict.successSaved);
    setUserForm(emptyUser(defaultRoleId));
    setEditUserId(null);
    setUserOpen(false);
    setConfirmUser(false);
  };

  const submitRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!can('roles.write')) {
      setToast(dict.noAccess);
      return;
    }
    if (!roleForm.name.trim()) return;
    setConfirmRole(true);
  };

  const saveRole = async () => {
    if (busy) return;
    setBusy(true);
    const res = await upsertRole(roleForm, editRoleId ?? undefined);
    setBusy(false);
    if (!res.ok) {
      setToast(res.error);
      return;
    }
    setToast(dict.successSaved);
    setRoleForm(emptyRole());
    setEditRoleId(null);
    setRoleOpen(false);
    setConfirmRole(false);
  };

  return (
    <div>
      <PageHeader
        title={dict.users}
        subtitle={dict.usersSub}
        actions={
          tab === 'users' && canUsers ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditUserId(null);
                setUserForm(emptyUser(defaultRoleId));
                setUserOpen(true);
              }}
            >
              {dict.add}
            </button>
          ) : tab === 'roles' && canRoles ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditRoleId(null);
                setRoleForm(emptyRole());
                setRoleOpen(true);
              }}
            >
              {dict.addRole}
            </button>
          ) : null
        }
      />
      {loadError ? <p className="tip">{loadError}</p> : null}
      {!loadError && accessUsers.length === 0 && accessRoles.length === 0 ? (
        <section className="panel">
          <TableSkeleton rows={6} />
        </section>
      ) : null}

      <div className="tabs underline">
        {canUsers ? (
          <button type="button" className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>
            {dict.tabUsers}
          </button>
        ) : null}
        {canRoles ? (
          <button type="button" className={tab === 'roles' ? 'active' : ''} onClick={() => setTab('roles')}>
            {dict.tabRoles}
          </button>
        ) : null}
      </div>

      {tab === 'users' && canUsers ? (
        <section className="panel">
          <h3>{dict.tabUsers}</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.name}</th>
                  <th>{dict.phone}</th>
                  <th>{dict.role}</th>
                  <th>{dict.status}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {accessUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                        <span className="avatar">
                          {user.name
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((part) => part[0]?.toUpperCase() ?? '')
                            .join('')}
                        </span>
                        <div style={{ fontWeight: 600 }}>{user.name}</div>
                      </div>
                    </td>
                    <td>{user.phone || '—'}</td>
                    <td>
                      <span className="chip">{roleLabel(user.role, lang === 'easy')}</span>
                    </td>
                    <td>
                      <span className={`chip${user.active ? ' good' : ' warn'}`}>
                        {user.active ? dict.active : dict.inactive}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '0.35rem' }}>
                      <button type="button" className="btn btn-ghost" onClick={() => startEditUser(user)}>
                        {dict.edit}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        disabled={user.id === currentUser?.id || !can('users.write')}
                        onClick={() => setDeleteUserId(user.id)}
                      >
                        {dict.delete}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === 'roles' && canRoles ? (
        <section className="panel">
          <h3>{dict.tabRoles}</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{dict.role}</th>
                  <th>{dict.usersCount}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {accessRoles.map((role) => (
                  <tr key={role.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{roleLabel(role, lang === 'easy')}</div>
                      <small style={{ color: 'var(--muted)' }}>
                        {role.isAdmin ? dict.allAccess : `${role.permissionKeys.length} ${dict.permissionsCount}`}
                        {role.isSystem ? ` · ${dict.systemRole}` : ''}
                      </small>
                    </td>
                    <td>{role.userCount}</td>
                    <td style={{ display: 'flex', gap: '0.35rem' }}>
                      <button type="button" className="btn btn-ghost" onClick={() => startEditRole(role)}>
                        {dict.edit}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        disabled={role.isSystem || role.userCount > 0 || !can('roles.write')}
                        onClick={() => setDeleteRoleId(role.id)}
                      >
                        {dict.delete}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <Modal
        open={userOpen}
        title={editUserId ? dict.edit : dict.add}
        onClose={() => {
          if (!busy) setUserOpen(false);
        }}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setUserOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button type="submit" form="user-form" className="btn btn-primary" disabled={busy || !can('users.write')}>
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <form id="user-form" className="form-grid" onSubmit={submitUser}>
          <Field label={dict.name}>
            <input
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              required
            />
          </Field>
          <Field label={dict.phone}>
            <input value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
          </Field>
          <Field label={dict.pin}>
            <input
              type="password"
              inputMode="numeric"
              value={userForm.pin}
              onChange={(e) => setUserForm({ ...userForm, pin: e.target.value })}
              placeholder={editUserId ? dict.pinKeep : '4-8 digits'}
              required={!editUserId}
            />
          </Field>
          <Field label={dict.role}>
            <select
              value={userForm.roleId}
              onChange={(e) => setUserForm({ ...userForm, roleId: e.target.value })}
              required
            >
              {accessRoles.map((role) => (
                <option key={role.id} value={role.id}>
                  {roleLabel(role, lang === 'easy')}
                </option>
              ))}
            </select>
          </Field>
          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={userForm.active}
              onChange={(e) => setUserForm({ ...userForm, active: e.target.checked })}
            />
            {dict.active}
          </label>
        </form>
      </Modal>

      <Modal
        open={roleOpen}
        title={editRoleId ? dict.edit : dict.addRole}
        onClose={() => {
          if (!busy) setRoleOpen(false);
        }}
        wide
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setRoleOpen(false)} disabled={busy}>
              {dict.cancel}
            </button>
            <button
              type="submit"
              form="role-form"
              className="btn btn-primary"
              disabled={busy || !can('roles.write') || Boolean(editingRole?.isAdmin)}
            >
              {busy ? dict.loading : dict.save}
            </button>
          </>
        }
      >
        <form id="role-form" className="form-grid" onSubmit={submitRole}>
          <Field label={dict.name}>
            <input
              value={roleForm.name}
              onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
              required
              disabled={Boolean(editingRole?.isAdmin)}
            />
          </Field>
          <Field label={dict.nameUr}>
            <input
              value={roleForm.nameUr}
              onChange={(e) => setRoleForm({ ...roleForm, nameUr: e.target.value })}
              disabled={Boolean(editingRole?.isAdmin)}
            />
          </Field>
          <div className="perm-block">
            <p className="perm-title">{dict.menuAccess}</p>
            <div className="perm-grid">
              {menuPerms.map((item) => (
                <label key={item.key} className="perm-item">
                  <input
                    type="checkbox"
                    checked={roleForm.permissionKeys.includes(item.key) || Boolean(editingRole?.isAdmin)}
                    disabled={Boolean(editingRole?.isAdmin)}
                    onChange={() => togglePermission(item.key)}
                  />
                  <span>{lang === 'easy' ? `${item.name} — ${item.nameUr}` : item.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="perm-block">
            <p className="perm-title">{dict.featureAccess}</p>
            <div className="perm-grid">
              {featurePerms.map((item) => (
                <label key={item.key} className="perm-item">
                  <input
                    type="checkbox"
                    checked={roleForm.permissionKeys.includes(item.key) || Boolean(editingRole?.isAdmin)}
                    disabled={Boolean(editingRole?.isAdmin)}
                    onChange={() => togglePermission(item.key)}
                  />
                  <span>{lang === 'easy' ? `${item.name} — ${item.nameUr}` : item.name}</span>
                </label>
              ))}
            </div>
          </div>
          {editingRole?.isAdmin ? <p className="tip">{dict.adminLocked}</p> : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmUser}
        title={dict.confirmSaveTitle}
        body={dict.confirmSaveBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmUser(false);
        }}
        onConfirm={() => void saveUser()}
      />
      <ConfirmDialog
        open={confirmRole}
        title={dict.confirmSaveTitle}
        body={dict.confirmSaveBody}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmRole(false);
        }}
        onConfirm={() => void saveRole()}
      />
      <ConfirmDialog
        open={Boolean(deleteUserId)}
        title={dict.confirmDeleteTitle}
        body={dict.confirmDeleteBody}
        confirmLabel={dict.delete}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        danger
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) setDeleteUserId(null);
        }}
        onConfirm={() => {
          if (!deleteUserId || deleteBusy) return;
          setDeleteBusy(true);
          void deleteUser(deleteUserId)
            .then((res) => {
              setToast(res.ok ? dict.successDeleted : res.error);
              setDeleteUserId(null);
            })
            .finally(() => setDeleteBusy(false));
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteRoleId)}
        title={dict.confirmDeleteTitle}
        body={dict.confirmDeleteBody}
        confirmLabel={dict.delete}
        cancelLabel={dict.cancel}
        busyLabel={dict.loading}
        danger
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) setDeleteRoleId(null);
        }}
        onConfirm={() => {
          if (!deleteRoleId || deleteBusy) return;
          setDeleteBusy(true);
          void deleteRole(deleteRoleId)
            .then((res) => {
              setToast(res.ok ? dict.successDeleted : res.error);
              setDeleteRoleId(null);
            })
            .finally(() => setDeleteBusy(false));
        }}
      />
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
