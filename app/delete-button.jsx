'use client'

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

// Delete, asked once more. field: what the action is told about the one to delete.
export default function DeleteButton({ what, action, field, value }) {
	return (
		<AlertDialog>
			<AlertDialogTrigger asChild><Button variant="destructive" size="sm">Delete</Button></AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete {what}?</AlertDialogTitle>
					<AlertDialogDescription className="sr-only">Delete {what}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<form className="contents" action={action}>
						<input type="hidden" name={field} value={value} />
						<Button variant="destructive">Delete</Button>
					</form>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
}
