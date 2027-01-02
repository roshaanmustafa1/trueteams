# Endpoints

`…` stands for `/api/v1/workspaces/:workspaceId`. "Input" and "Answer" name schemas in `packages/api-contracts`; `[]` means a list of them, "page" schemas are explained in the [README](README.md#pages), and an input in _italics_ is a query. Every route below `…` can answer 400, 401, 404, 429, 500 and 503. All routes that change something can also answer 403, 409 where noted, and 413.

A test compares these tables with the running routes.

## Service

| Method | Path               | Access | Input | Answer                       | Notes                                                              |
| ------ | ------------------ | ------ | ----- | ---------------------------- | ------------------------------------------------------------------ |
| `GET`  | `/health`          | public |       | `200 healthResponseSchema`   | For monitoring                                                     |
| `GET`  | `/api/v1/features` | public |       | `200 featuresResponseSchema` | What this server has turned on, such as email and sign-in services |

## Workspace

| Method | Path                    | Access | Input                    | Answer                  | Notes                                                                                               |
| ------ | ----------------------- | ------ | ------------------------ | ----------------------- | --------------------------------------------------------------------------------------------------- |
| `GET`  | `…/snapshot`            | read   |                          | `200 snapshotSchema`    | Everything the dashboard shows, in one answer. Not paginated; prefer the lists below in new clients |
| `GET`  | `…/reports/summary`     | read   | _reportQuerySchema_      | `200 reportSchema`      | Counts and minutes                                                                                  |
| `GET`  | `…/performance/:userId` | read   | _performanceQuerySchema_ | `200 performanceSchema` | One member's figures, in the caller's time zone                                                     |

## Projects

| Method   | Path                          | Access | Input                   | Answer                | Notes                                    |
| -------- | ----------------------------- | ------ | ----------------------- | --------------------- | ---------------------------------------- |
| `GET`    | `…/projects`                  | read   |                         | `200 projectSchema[]` |                                          |
| `POST`   | `…/projects`                  | manage | projectInputSchema      | `201 projectSchema`   |                                          |
| `PATCH`  | `…/projects/:id`              | manage | projectPatchSchema      | `200 projectSchema`   |                                          |
| `DELETE` | `…/projects/:id`              | manage |                         | `204`                 | 409 while it has tasks                   |
| `POST`   | `…/projects/:id/lists`        | manage | projectListSchema       | `201 projectSchema`   | Adds a board list                        |
| `PATCH`  | `…/projects/:id/lists`        | manage | projectListRenameSchema | `200 projectSchema`   | Also moves the tasks in it               |
| `POST`   | `…/projects/:id/lists/delete` | manage | projectListSchema       | `200 projectSchema`   | A `POST` because the name is in the body |

## Tasks

| Method   | Path                              | Access | Input              | Answer                     | Notes                                             |
| -------- | --------------------------------- | ------ | ------------------ | -------------------------- | ------------------------------------------------- |
| `GET`    | `…/tasks`                         | read   | _taskQuerySchema_  | `200 taskPageSchema`       | Filters: project, stage, assignee, priority, text |
| `GET`    | `…/tasks/:id`                     | read   |                    | `200 taskSchema`           |                                                   |
| `POST`   | `…/tasks`                         | write  | taskInputSchema    | `201 taskSchema`           |                                                   |
| `PATCH`  | `…/tasks/:id`                     | write  | taskPatchSchema    | `200 taskSchema`           | Needs `version`; 409 if it is old                 |
| `DELETE` | `…/tasks/:id`                     | manage |                    | `204`                      |                                                   |
| `POST`   | `…/tasks/:id/move`                | write  | taskMoveSchema     | `200 taskSchema`           | List and place in it                              |
| `POST`   | `…/tasks/bulk`                    | write  | taskBulkSchema     | `200 taskSchema[]`         | All of them or none                               |
| `GET`    | `…/tasks/:taskId/comments`        | read   |                    | `200 commentSchema[]`      |                                                   |
| `POST`   | `…/tasks/:taskId/comments`        | write  | commentInputSchema | `201 commentSchema`        |                                                   |
| `GET`    | `…/tasks/:taskId/subtasks`        | read   |                    | `200 subtaskSchema[]`      |                                                   |
| `POST`   | `…/tasks/:taskId/subtasks`        | write  | subtaskInputSchema | `201 subtaskSchema`        |                                                   |
| `PATCH`  | `…/tasks/:taskId/subtasks/:id`    | write  | subtaskPatchSchema | `200 subtaskSchema`        |                                                   |
| `DELETE` | `…/tasks/:taskId/subtasks/:id`    | write  |                    | `204`                      |                                                   |
| `POST`   | `…/tasks/:taskId/attachments`     | write  | attachmentSchema   | `201 taskAttachmentSchema` | The file as base64, up to 2 MB                    |
| `GET`    | `…/tasks/:taskId/attachments/:id` | read   |                    | `200 file`                 |                                                   |
| `DELETE` | `…/tasks/:taskId/attachments/:id` | write  |                    | `204`                      |                                                   |

## Backgrounds

The caller's own pictures for the background of the app, the same in every workspace, three at most.

| Method   | Path                | Access | Body                  | Answer                   | Notes                                |
| -------- | ------------------- | ------ | --------------------- | ------------------------ | ------------------------------------ |
| `GET`    | `…/backgrounds`     | read   |                       | `200 backgroundSchema[]` |                                      |
| `POST`   | `…/backgrounds`     | read   | backgroundInputSchema | `201 backgroundSchema`   | WebP or JPEG as base64, up to 512 KB |
| `GET`    | `…/backgrounds/:id` | read   |                       | `200 file`               | The browser keeps it for 30 days     |
| `DELETE` | `…/backgrounds/:id` | read   |                       | `204`                    |                                      |

## Messages and notifications

| Method   | Path                        | Access | Input                | Answer                         | Notes                                                        |
| -------- | --------------------------- | ------ | -------------------- | ------------------------------ | ------------------------------------------------------------ |
| `GET`    | `…/messages`                | read   | _messageQuerySchema_ | `200 messageSchema[]`          | The latest of one chat: the workspace, a project or a person |
| `GET`    | `…/messages/recent`         | read   |                      | `200 messageSchema[]`          | The latest of every chat you can see                         |
| `POST`   | `…/messages`                | write  | messageInputSchema   | `201 messageSchema`            | May carry a file, up to 2 MB                                 |
| `PATCH`  | `…/messages/:id`            | write  | messagePatchSchema   | `200 messageSchema`            | The sender's own only; anyone else gets a 404                |
| `DELETE` | `…/messages/:id`            | write  | –                    | `204`                          | The sender's own only, for everyone, with its file           |
| `POST`   | `…/messages/status`         | read   | chatStatusSchema     | `200 chatStatusResponseSchema` | Reports typing and reading, answers with the others'         |
| `GET`    | `…/messages/:id/attachment` | read   |                      | `200 file`                     |                                                              |
| `GET`    | `…/notifications`           | read   | _pageQuerySchema_    | `200 notificationPageSchema`   |                                                              |
| `PATCH`  | `…/notifications/:id`       | read   | readSchema           | `200 notificationSchema`       |                                                              |
| `POST`   | `…/notifications/read-all`  | read   |                      | `204`                          |                                                              |

## Documents, time, issues and test cases

| Method   | Path                 | Access | Input                 | Answer                    | Notes                                    |
| -------- | -------------------- | ------ | --------------------- | ------------------------- | ---------------------------------------- |
| `GET`    | `…/documents`        | read   | _documentQuerySchema_ | `200 documentPageSchema`  |                                          |
| `POST`   | `…/documents`        | write  | documentInputSchema   | `201 documentSchema`      |                                          |
| `PATCH`  | `…/documents/:id`    | write  | documentPatchSchema   | `200 documentSchema`      | Needs `version`; 409 if it is old        |
| `DELETE` | `…/documents/:id`    | write  |                       | `204`                     |                                          |
| `GET`    | `…/time-entries`     | read   | _timeQuerySchema_     | `200 timePageSchema`      |                                          |
| `POST`   | `…/time-entries`     | write  | timeInputSchema       | `201 timeEntrySchema`     |                                          |
| `PATCH`  | `…/time-entries/:id` | write  | timePatchSchema       | `200 timeEntrySchema`     |                                          |
| `DELETE` | `…/time-entries/:id` | write  |                       | `204`                     |                                          |
| `GET`    | `…/timer`            | read   |                       | `200 timerResponseSchema` | `{ "timer": null }` when none is running |
| `POST`   | `…/timer`            | write  | timerStartSchema      | `201 timerSchema`         | 409 if one is running                    |
| `POST`   | `…/timer/stop`       | write  | timerStopSchema       | `201 timeEntrySchema`     | Turns the timer into a time entry        |
| `DELETE` | `…/timer`            | write  |                       | `204`                     | Drops the timer without an entry         |
| `GET`    | `…/issues`           | read   | _issueQuerySchema_    | `200 issuePageSchema`     |                                          |
| `POST`   | `…/issues`           | write  | issueInputSchema      | `201 issueSchema`         |                                          |
| `PATCH`  | `…/issues/:id`       | write  | issuePatchSchema      | `200 issueSchema`         | Needs `version`; 409 if it is old        |
| `DELETE` | `…/issues/:id`       | write  |                       | `204`                     |                                          |
| `GET`    | `…/test-cases`       | read   | _pageQuerySchema_     | `200 testPageSchema`      |                                          |
| `POST`   | `…/test-cases`       | write  | testInputSchema       | `201 testCaseSchema`      |                                          |
| `PATCH`  | `…/test-cases/:id`   | write  | testPatchSchema       | `200 testCaseSchema`      |                                          |
| `DELETE` | `…/test-cases/:id`   | write  |                       | `204`                     |                                          |

## Accounts, workspaces and invitations

Better Auth serves these, and its [documentation](https://www.better-auth.com/docs) describes them in full. Listed here is what the web app uses, with the schema it checks each answer against. `invitation-status` is our own addition.

| Method | Path                                       | Session  | Answer                                                |
| ------ | ------------------------------------------ | -------- | ----------------------------------------------------- |
| `GET`  | `/api/auth/get-session`                    | optional | `200 sessionSchema`, `null` when signed out           |
| `POST` | `/api/auth/sign-up/email`                  | no       | `200 signUpSchema`                                    |
| `POST` | `/api/auth/sign-in/email`                  | no       | `200 signInSchema`                                    |
| `POST` | `/api/auth/sign-in/social`                 | no       | `200 socialSignInSchema`                              |
| `GET`  | `/api/auth/callback/:provider`             | no       | A redirect to the web app; opened by Google or GitHub |
| `POST` | `/api/auth/sign-out`                       | yes      | `200 signOutSchema`                                   |
| `POST` | `/api/auth/request-password-reset`         | no       | `200 authStatusSchema`                                |
| `POST` | `/api/auth/reset-password`                 | no       | `200 authStatusSchema`                                |
| `POST` | `/api/auth/change-password`                | yes      | `200 passwordChangedSchema`                           |
| `POST` | `/api/auth/update-user`                    | yes      | `200 authStatusSchema`                                |
| `POST` | `/api/auth/send-verification-email`        | no       | `200 authStatusSchema`                                |
| `GET`  | `/api/auth/verify-email`                   | no       | A redirect to the web app; opened from the email      |
| `GET`  | `/api/auth/reset-password/:token`          | no       | A redirect to the web app; opened from the email      |
| `GET`  | `/api/auth/organization/list`              | yes      | `200 organizationListSchema`                          |
| `POST` | `/api/auth/organization/create`            | yes      | `200 organizationSchema`                              |
| `POST` | `/api/auth/organization/update`            | yes      | `200 organizationSchema`                              |
| `POST` | `/api/auth/organization/delete`            | yes      | `200 organizationSchema`                              |
| `POST` | `/api/auth/organization/set-active`        | yes      | `200 organizationSchema`                              |
| `POST` | `/api/auth/organization/invite-member`     | yes      | `200 invitationSchema`                                |
| `GET`  | `/api/auth/organization/list-invitations`  | yes      | `200 invitationListSchema`                            |
| `GET`  | `/api/auth/organization/get-invitation`    | yes      | `200 invitationDetailsSchema`                         |
| `POST` | `/api/auth/organization/accept-invitation` | yes      | `200 invitationAnswerSchema`                          |
| `POST` | `/api/auth/organization/reject-invitation` | yes      | `200 invitationAnswerSchema`                          |
| `POST` | `/api/auth/organization/cancel-invitation` | yes      | `200 invitationSchema`                                |
| `GET`  | `/api/auth/invitation-status`              | yes      | `200 invitationStatusSchema`                          |

There is no route in use yet for changing a member's role or removing a member. Better Auth has both, but the web app does not call them.
