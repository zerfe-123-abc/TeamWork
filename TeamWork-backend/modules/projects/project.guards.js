const ApiError = require("../../utils/ApiError");

/**
 * Reject mutations when a project has been archived.
 */
const assertProjectNotArchived = (project, message = "Archived projects are read-only") => {
    if (project && project.archivedAt !== null) {
        throw new ApiError(409, message);
    }
};

module.exports = {
    assertProjectNotArchived
};
