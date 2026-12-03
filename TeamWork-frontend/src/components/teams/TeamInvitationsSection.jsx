import { Ban, Check, Copy, Mail, UserPlus } from "lucide-react";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import StatusBadge from "../ui/StatusBadge";

const formatDateTime = (date) => {
  if (!date) return "-";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "-" : parsed.toLocaleString();
};

export default function TeamInvitationsSection({
  selectedTeam,
  invitations,
  invitationsLoading,
  isArchived,
  copiedInvitationId,
  copiedCodeInvitationId,
  cancellingId,
  onCopyInviteLink,
  onCopyInviteCode,
  onOpenInviteModal,
  onRequestCancel,
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Pending Invitations</h2>
          <p className="mt-1 text-sm text-slate-600">
            Active invitations for{" "}
            <span className="font-medium text-slate-900">{selectedTeam.name}</span>.
          </p>
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <UserPlus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      {invitationsLoading ? (
        <div className="animate-pulse space-y-3" aria-busy="true" aria-label="Loading invitations">
          <div className="h-20 rounded-xl bg-slate-100" />
          <div className="h-20 rounded-xl bg-slate-100" />
        </div>
      ) : invitations.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title="No active invitations"
          description="Send an invitation link so teammates can join this team."
          actionLabel={!isArchived ? "Send an invitation" : undefined}
          onAction={!isArchived ? onOpenInviteModal : undefined}
        />
      ) : (
        <div className="space-y-3">
          {invitations.map((invitation) => {
            const invitationId = invitation._id || invitation.id;
            const status = invitation.status || "PENDING";
            const isPending = status === "PENDING";
            const isCopied = copiedInvitationId === invitationId;
            const isCodeCopied = copiedCodeInvitationId === invitationId;
            const isCancelling = cancellingId === invitationId;

            return (
              <div
                key={invitationId}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-900">
                        <Mail
                          className="h-4 w-4 shrink-0 text-slate-500"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                        <span className="truncate">{invitation.email}</span>
                      </div>
                      <StatusBadge status={status} />
                    </div>

                    <p className="text-xs text-slate-600">
                      Grants <span className="font-semibold text-slate-800">Member</span> role
                      upon acceptance by this email address.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                    <div className="mr-2 text-left lg:text-right">
                      <p className="text-xs text-slate-500">Expires</p>
                      <p className="text-xs font-semibold text-slate-700">
                        {formatDateTime(invitation.expiresAt)}
                      </p>
                    </div>

                    {isPending && !isArchived && (
                      <>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => onCopyInviteLink(invitation)}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {isCopied ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-emerald-600"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                                <span>Link Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                                <span>Copy Link</span>
                              </>
                            )}
                          </span>
                        </Button>

                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => onCopyInviteCode?.(invitation)}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {isCodeCopied ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-emerald-600"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                                <span>Code Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                                <span>Copy Code</span>
                              </>
                            )}
                          </span>
                        </Button>

                        <Button
                          type="button"
                          variant="destructiveOutline"
                          size="sm"
                          disabled={isCancelling}
                          onClick={() => onRequestCancel(invitation)}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Ban className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                            <span>{isCancelling ? "Cancelling..." : "Cancel"}</span>
                          </span>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
