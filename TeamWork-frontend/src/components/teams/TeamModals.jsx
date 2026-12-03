import { Mail } from "lucide-react";
import {
  FIELD_ERROR_CLASSES,
  HELPER_TEXT_CLASSES,
  LABEL_CLASSES,
  getInputClasses,
} from "../../utils/uiClasses";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Modal from "../ui/Modal";

export function CreateTeamModal({
  isOpen,
  teamName,
  onChangeTeamName,
  error,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Team"
      description="Create a new team for your projects and collaboration."
      maxWidth="max-w-md"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          id="create-team-name"
          label="Team name"
          type="text"
          value={teamName}
          onChange={(e) => onChangeTeamName(e.target.value)}
          placeholder="e.g. Marketing Team"
          error={error}
          autoFocus
          required
        />

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            loadingText="Creating..."
            disabled={!teamName.trim()}
          >
            Create Team
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function EditTeamModal({
  isOpen,
  teamName,
  onChangeTeamName,
  error,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Team"
      description="Update the name of your team."
      maxWidth="max-w-md"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          id="edit-team-name"
          label="Team name"
          type="text"
          value={teamName}
          onChange={(e) => onChangeTeamName(e.target.value)}
          placeholder="Enter team name"
          error={error}
          autoFocus
          required
        />

        <Alert variant="info" className="text-xs">
          Only team owners and administrators can change the team name.
        </Alert>

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            loadingText="Saving..."
            disabled={!teamName.trim()}
          >
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function InviteMemberModal({
  isOpen,
  teamName,
  email,
  onChangeEmail,
  error,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite Member"
      description={`Send an email invitation to join ${teamName}.`}
      maxWidth="max-w-md"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert variant="info" title="How invitations work" className="text-xs">
          <ul className="mt-1 space-y-1 text-xs">
            <li>An invitation link will be emailed to the recipient.</li>
            <li>Invitations expire after 24 hours.</li>
            <li>Only the account matching the invited email can accept and join as a Member.</li>
          </ul>
        </Alert>

        <div>
          <label htmlFor="invite-email" className={LABEL_CLASSES}>
            Email Address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => onChangeEmail(e.target.value)}
              placeholder="colleague@example.com"
              aria-invalid={error ? "true" : undefined}
              aria-describedby={error ? "invite-email-error" : undefined}
              className={getInputClasses({ hasError: Boolean(error), className: "pl-9" })}
              autoFocus
              required
            />
          </div>
          {error && (
            <p id="invite-email-error" role="alert" className={FIELD_ERROR_CLASSES}>
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            loadingText="Sending..."
            disabled={!email.trim()}
          >
            Send Invitation
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function JoinTeamModal({
  isOpen,
  joinCode,
  onChangeJoinCode,
  error,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Join a Team"
      description="Enter the invitation code shared by a team owner or admin."
      maxWidth="max-w-md"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="join-team-code" className={LABEL_CLASSES}>
            Invitation Code
          </label>
          <input
            id="join-team-code"
            type="text"
            value={joinCode}
            onChange={(e) => onChangeJoinCode(e.target.value)}
            placeholder="Paste your invitation code"
            aria-invalid={error ? "true" : undefined}
            aria-describedby={
              [
                "join-team-code-helper",
                error ? "join-team-code-error" : "",
              ]
                .filter(Boolean)
                .join(" ")
            }
            className={getInputClasses({
              hasError: Boolean(error),
              className: "font-mono",
            })}
            autoFocus
            required
          />
          <p id="join-team-code-helper" className={HELPER_TEXT_CLASSES}>
            Invitation codes expire 24 hours after they are created and must match your account email.
          </p>
          {error && (
            <p id="join-team-code-error" role="alert" className={FIELD_ERROR_CLASSES}>
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            loadingText="Joining..."
            disabled={!joinCode.trim()}
          >
            Join Team
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function TransferOwnershipModal({
  isOpen,
  teamName,
  eligibleMembers,
  selectedUserId,
  onSelectUserId,
  confirmed,
  onToggleConfirmed,
  error,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Transfer Team Ownership"
      description={`Select an active member to become the new owner of ${teamName}.`}
      maxWidth="max-w-md"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert variant="warning" className="text-xs">
          After transferring ownership, your role will automatically change to{" "}
          <span className="font-semibold">ADMIN</span>, and only the new owner will be able to
          archive, unarchive, transfer, or permanently delete this team.
        </Alert>

        <div>
          <label htmlFor="transfer-new-owner" className={LABEL_CLASSES}>
            New Owner
          </label>
          <select
            id="transfer-new-owner"
            value={selectedUserId}
            onChange={(e) => onSelectUserId(e.target.value)}
            className={getInputClasses({ hasError: Boolean(error) })}
            required
          >
            <option value="">Select an active team member</option>
            {eligibleMembers.map((member) => (
              <option key={member.userData.id} value={member.userData.id}>
                {member.userData.name} ({member.role})
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => onToggleConfirmed(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
          />
          <span>I understand ownership will transfer immediately and my role will become Admin.</span>
        </label>

        {error && (
          <p role="alert" className={FIELD_ERROR_CLASSES}>
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            loadingText="Transferring..."
            disabled={!selectedUserId || !confirmed}
            className="!bg-amber-600 hover:!bg-amber-700 focus-visible:!outline-amber-600"
          >
            Transfer Ownership
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function DeleteTeamModal({
  isOpen,
  teamName,
  confirmName,
  onChangeConfirmName,
  error,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  const matchesName = confirmName.trim() === teamName;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Permanently Delete Team"
      description="This action is irreversible and deletes all team data."
      maxWidth="max-w-md"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert
          variant="error"
          title={`Permanently deleting "${teamName}" will remove:`}
          className="text-xs"
        >
          All team projects, tasks, comments, pending invitations, memberships, team
          notifications, and team activity logs. User accounts are not affected.
        </Alert>

        <Input
          id="delete-team-confirm"
          label={
            <>
              Type <span className="font-mono font-semibold text-slate-900">{teamName}</span> to
              confirm deletion
            </>
          }
          type="text"
          value={confirmName}
          onChange={(e) => onChangeConfirmName(e.target.value)}
          placeholder={teamName}
          error={error}
          autoFocus
          required
        />

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="destructive"
            loading={isSubmitting}
            loadingText="Deleting..."
            disabled={!matchesName}
          >
            Permanently Delete Team
          </Button>
        </div>
      </form>
    </Modal>
  );
}
