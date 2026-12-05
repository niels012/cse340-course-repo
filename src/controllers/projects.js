import { getUpcomingProjects, getProjectDetails } from '../models/projects.js';
import { getCategoriesByProjectId } from '../models/categories.js';
import { createProject, updateProject } from '../models/projects.js';
import { getAllOrganizations } from '../models/organizations.js';
import { isUserVolunteer, getProjectsByVolunteer } from '../models/volunteers.js';
import { body, validationResult } from 'express-validator';

// Define validation rules for the new project form
const projectValidation = [
    body('title')
        .trim()
        .notEmpty().withMessage('Title is required')
        .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
    body('description')
        .trim()
        .notEmpty().withMessage('Description is required')
        .isLength({ max: 1000 }).withMessage('Description must be less than 1000 characters'),
    body('location')
        .trim()
        .notEmpty().withMessage('Location is required')
        .isLength({ max: 200 }).withMessage('Location must be less than 200 characters'),
    body('date')
        .notEmpty().withMessage('Date is required')
        .isISO8601().withMessage('Date must be a valid date format'),
    body('organizationId')
        .notEmpty().withMessage('Organization is required')
        .isInt().withMessage('Organization must be a valid integer')
];

const NUMBER_OF_UPCOMING_PROJECTS = 5;

const showProjectsPage = async (req, res) => {
    const projects = await getUpcomingProjects(NUMBER_OF_UPCOMING_PROJECTS);
    const title = 'Upcoming Service Projects';

    // For logged-in users, the IDs of the projects they volunteer for,
    // so the list can mark those projects with a "Volunteering" badge
    const sessionUser = req.session.user;
    const volunteeringIds = sessionUser
        ? (await getProjectsByVolunteer(sessionUser.user_id)).map(project => project.project_id)
        : [];

    res.render('projects', { title, projects, volunteeringIds });
};

const showProjectDetailsPage = async (req, res) => {
    const id = Number(req.params.id);
    const project = Number.isInteger(id) ? await getProjectDetails(id) : null;

    if (!project) {
        return res.status(404).send('Service project not found');
    }

    const categories = await getCategoriesByProjectId(id);

    // For logged-in users, check whether they already volunteer for this project
    // so the page can show "Volunteer" or "You are volunteering" + "Remove"
    const sessionUser = req.session.user;
    const isVolunteering = sessionUser ? await isUserVolunteer(sessionUser.user_id, id) : false;

    res.render('project', { title: project.title, project, categories, isVolunteering });
};

const showNewProjectForm = async (req, res) => {
    const organizations = await getAllOrganizations();
    const title = 'Add New Service Project';

    res.render('new-project', { title, organizations });
};

const processNewProjectForm = async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        // Loop through validation errors and flash them
        errors.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        // Redirect back to the new project form
        return res.redirect('/new-project');
    }

    const { title, description, location, date, organizationId } = req.body;

    try {
        const projectId = await createProject(title, description, location, date, organizationId);
        req.flash('success', 'Service project added successfully!');
        res.redirect(`/project/${projectId}`);
    } catch (error) {
        console.error('Error creating new service project:', error);
        res.status(500).send('An error occurred while creating the service project.');
    }
};

const showEditProjectForm = async (req, res) => {
    const projectId = req.params.id;

    // Get the existing project data so the form can be pre-filled
    const projectDetails = await getProjectDetails(projectId);

    if (!projectDetails) {
        return res.status(404).send('Service project not found');
    }

    // Get all organizations for the organization dropdown
    const organizations = await getAllOrganizations();

    const title = 'Edit Service Project';

    res.render('edit-project', { title, projectDetails, organizations });
};

const processEditProjectForm = async (req, res) => {
    const projectId = req.params.id;

    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        // Loop through validation errors and flash them
        errors.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        // Redirect back to the edit project form
        return res.redirect(`/edit-project/${projectId}`);
    }

    const { title, description, location, date, organizationId } = req.body;

    try {
        await updateProject(projectId, title, description, location, date, organizationId);
        req.flash('success', 'Service project updated successfully!');
        res.redirect(`/project/${projectId}`);
    } catch (error) {
        console.error('Error updating service project:', error);
        res.status(500).send('An error occurred while updating the service project.');
    }
};

export {
    showProjectsPage,
    showProjectDetailsPage,
    showNewProjectForm,
    processNewProjectForm,
    projectValidation,
    showEditProjectForm,
    processEditProjectForm
};
