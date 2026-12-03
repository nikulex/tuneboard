import { adminName, requireAdmin } from '@/lib/auth.js'
import { users } from '@/lib/db.js'
import { addUser, deleteUser, editUser } from '../actions.js'
import DeleteButton from '../delete-button.jsx'
import DialogForm from '../dialog-form.jsx'
import Field from '../field.jsx'
import { Muted, Row, Rows } from '../rows.jsx'
import Shell from '../shell.jsx'

const name = { label: 'Name', name: 'name', required: true, maxLength: 64, autoComplete: 'off' }
const password = { label: 'Password', name: 'password', type: 'password', minLength: 3, maxLength: 256, autoComplete: 'new-password' }

export default async function Users() {
	const user = await requireAdmin()
	return (
		<Shell user={user} title="Users">
			<div className="flex justify-end px-4 sm:px-0">
				<DialogForm trigger="Add user" title="Add user" submit="Add" action={addUser}>
					<Field {...name} />
					<Field {...password} required />
				</DialogForm>
			</div>
			<Rows>
				<Row><div><p className="font-semibold">{adminName()}</p><Muted>Administrator, from the environment</Muted></div></Row>
				{users().map(u => (
					<Row key={u.id}>
						<div><p className="font-semibold">{u.name}</p><Muted>Added by {u.created_by}</Muted></div>
						<div className="flex gap-2">
							<DialogForm trigger="Edit" variant="outline" title={`Edit ${u.name}`} submit="Save" action={editUser}>
								<input type="hidden" name="id" value={u.id} />
								<Field {...name} defaultValue={u.name} />
								<Field {...password} label="New password" placeholder="Unchanged" />
							</DialogForm>
							<DeleteButton what={u.name} action={deleteUser} field="id" value={u.id} />
						</div>
					</Row>
				))}
			</Rows>
		</Shell>
	)
}
