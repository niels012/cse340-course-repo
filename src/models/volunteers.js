import db from './db.js'

/**
 * Signs a user up as a volunteer for a service project.
 * Signing up twice for the same project is ignored (ON CONFLICT DO NOTHING).
 * @param {number} userId - The ID of the user volunteering.
 * @param {number} projectId - The ID of the service project.
 * @returns {Promise<boolean>} True if a new sign-up was added, false if the user was already a volunteer.
 */
const addVolunteer = async (userId, projectId) => {
    const query = `
        INSERT INTO public.project_volunteers (user_id, project_id)
        VALUES ($1, $2)
        ON CONFLICT (user_id, project_id) DO NOTHING
        RETURNING user_id;
    `;

    const result = await db.query(query, [userId, projectId]);

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log(`User ${userId} volunteered for project ${projectId}:`, result.rowCount === 1 ? 'added' : 'already volunteering');
    }

    return result.rowCount === 1;
};

/**
 * Removes a user as a volunteer from a service project.
 * @param {number} userId - The ID of the user.
 * @param {number} projectId - The ID of the service project.
 * @returns {Promise<boolean>} True if a sign-up was removed, false if the user was not volunteering.
 */
const removeVolunteer = async (userId, projectId) => {
    const query = `
        DELETE FROM public.project_volunteers
        WHERE user_id = $1 AND project_id = $2
        RETURNING user_id;
    `;

    const result = await db.query(query, [userId, projectId]);

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log(`User ${userId} removed from project ${projectId}:`, result.rowCount === 1 ? 'removed' : 'was not volunteering');
    }

    return result.rowCount === 1;
};

/**
 * Gets all the service projects a user has volunteered for, soonest first.
 * @param {number} userId - The ID of the user.
 * @returns {Promise<Array<object>>} The projects, each with its organization name.
 */
const getProjectsByVolunteer = async (userId) => {
    const query = `
        SELECT
            p.project_id,
            p.title,
            p.project_date AS date,
            p.location,
            p.organization_id,
            o.name AS organization_name,
            pv.signed_up_at
        FROM public.project_volunteers pv
        INNER JOIN public.service_projects p ON pv.project_id = p.project_id
        INNER JOIN public.organizations o ON p.organization_id = o.organization_id
        WHERE pv.user_id = $1
        ORDER BY p.project_date ASC, p.title ASC;
    `;

    const result = await db.query(query, [userId]);

    return result.rows;
};

/**
 * Checks whether a user is already a volunteer for a project.
 * @param {number} userId - The ID of the user.
 * @param {number} projectId - The ID of the service project.
 * @returns {Promise<boolean>} True if the user is volunteering for the project.
 */
const isUserVolunteer = async (userId, projectId) => {
    const query = `
        SELECT 1
        FROM public.project_volunteers
        WHERE user_id = $1 AND project_id = $2;
    `;

    const result = await db.query(query, [userId, projectId]);

    return result.rows.length > 0;
};

export { addVolunteer, removeVolunteer, getProjectsByVolunteer, isUserVolunteer };
