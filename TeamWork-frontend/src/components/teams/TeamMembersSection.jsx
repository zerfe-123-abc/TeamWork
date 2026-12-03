import { Crown, Trash2, Users } from "lucide-react";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import RoleBadge from "../ui/RoleBadge";

const formatDate = (date) => {
  if (!date) return "-";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "-" : parsed.toLocaleDateString();
};

export default function TeamMembersSection({
  selectedTeam,
  members,
  membersLoading,
  currentUserId,
  currentUserRole,
  isArchived,
  updatingMemberId,
  onRoleChange,
  onRequestRemove,
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Team Members</h2>
          <p className="mt-1 text-sm text-slate-600">
            People who currently belong to{" "}
            <span className="font-medium text-slate-900">{selectedTeam.name}</span>.
          </p>
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Users className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      {membersLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading team members">
          {[1, 2, 3].map((item) => (
            <div key={item} className="animate-pulse rounded-xl border border-slate-100 p-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-slate-200" />
                <div className="flex-1">
                  <div className="h-3.5 w-32 rounded bg-slate-200" />
                  <div className="mt-2 h-3 w-48 rounded bg-slate-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No active members"
          description="Invite teammates to join this workspace."
        />
      ) : (
        <div className="space-y-3">
          {members.map((member) => {
            const user = member.userData;
            const isSelf = user.id?.toString() === currentUserId?.toString();

            const canEditRole =
              !isArchived &&
              currentUserRole === "OWNER" &&
              member.role !== "OWNER" &&
              !isSelf;

            const canRemove =
              !isArchived &&
              !isSelf &&
              member.role !== "OWNER" &&
              (currentUserRole === "OWNER" ||
                (currentUserRole === "ADMIN" && member.role === "MEMBER"));

            const isUpdating = updatingMemberId?.toString() === user.id?.toString();

            return (
              <div
                key={member.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-4 transition hover:border-slate-300 hover:bg-slate-50/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    name={user.name || "Team Member"}
                    colorKey={user.id || user.name}
                    size="lg"
                  />

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                      {isSelf && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                          You
                        </span>
                      )}
                      {member.role === "OWNER" && (
                        <Crown
                          className="h-3.5 w-3.5 shrink-0 text-amber-500"
                          strokeWidth={2}
                          aria-label="Team Owner"
                        />
                      )}
                    </div>

                    <p className="truncate text-sm text-slate-600">{user.email}</p>
                    {member.joinedAt && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Joined {formatDate(member.joinedAt)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
                  {canEditRole ? (
                    <select
                      aria-label={`Role for ${user.name}`}
                      value={member.role}
                      disabled={isUpdating}
                      onChange={(e) => onRoleChange(member, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="ADMIN">Admin</option>
                      <option value="MEMBER">Member</option>
                    </select>
                  ) : (
                    <RoleBadge role={member.role} />
                  )}

                  {canRemove && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onRequestRemove(member)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>Remove</span>
                      </span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
