import { addVolunteer, removeVolunteer } from '../models/volunteers.js';
import { getProjectDetails } from '../models/projects.js';

/**
 * Gets the project from the :id route parameter, or null if the id is not
 * a whole number or no project has that id.
 */
const findProjectFromParams = async (req) => {
    const projectId = Number(req.params.id);
    return Number.isInteger(projectId) ? await getProjectDetails(projectId) : null;
};

// Signs the logged-in user up as a volunteer (requireLogin on the route guarantees req.session.user)
const processVolunteerSignup = async (req, res) => {
    const project = await findProjectFromParams(req);

    if (!project) {
        req.flash('error', 'That service project could not be found.');
        return res.redirect('/projects');
    }

    const added = await addVolunteer(req.session.user.user_id, project.project_id);

    if (added) {
        req.flash('success', `Thank you for volunteering for ${project.title}!`);
    } else {
        req.flash('info', `You are already volunteering for ${project.title}.`);
    }

    res.redirect(`/project/${project.project_id}`);
};

// Removes the logged-in user as a volunteer, then returns to the page the form came from
const processVolunteerRemoval = async (req, res) => {
    const project = await findProjectFromParams(req);

    // Only these two destinations are allowed, so the redirect cannot be pointed somewhere else.
    // req.body is undefined in Express 5 when a form sends no fields, hence the ?.
    const returnToDashboard = req.body?.from === 'dashboard';

    if (!project) {
        req.flash('error', 'That service project could not be found.');
        return res.redirect(returnToDashboard ? '/dashboard' : '/projects');
    }

    const removed = await removeVolunteer(req.session.user.user_id, project.project_id);

    if (removed) {
        req.flash('success', `You are no longer volunteering for ${project.title}.`);
    } else {
        req.flash('info', `You were not volunteering for ${project.title}.`);
    }

    res.redirect(returnToDashboard ? '/dashboard' : `/project/${project.project_id}`);
};

export { processVolunteerSignup, processVolunteerRemoval };
