/**
 * Copyright (c) 2000-present Liferay, Inc. All rights reserved.
 *
 * This library is free software; you can redistribute it and/or modify it under
 * the terms of the GNU Lesser General Public License as published by the Free
 * Software Foundation; either version 2.1 of the License, or (at your option)
 * any later version.
 *
 * This library is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
 * FOR A PARTICULAR PURPOSE. See the GNU Lesser General Public License for more
 * details.
 */

package com.liferay.portal.security.audit.event.generators.user.management.internal.model.listener;

import com.liferay.petra.string.StringPool;
import com.liferay.portal.background.task.model.BackgroundTask;
import com.liferay.portal.kernel.audit.AuditMessage;
import com.liferay.portal.kernel.audit.AuditRouter;
import com.liferay.portal.kernel.exception.ModelListenerException;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.model.BaseModelListener;
import com.liferay.portal.kernel.model.Group;
import com.liferay.portal.kernel.model.ModelListener;
import com.liferay.portal.kernel.repository.model.FileEntry;
import com.liferay.portal.kernel.service.GroupLocalService;
import com.liferay.portal.security.audit.event.generators.constants.EventTypes;
import com.liferay.portal.security.audit.event.generators.user.management.util.AuditMessageHelperUtil;
import com.liferay.portal.security.audit.event.generators.util.AuditMessageBuilder;

import java.util.List;

import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;

/**
 * @author Yousef Ghadiri
 */
@Component(immediate = true, service = ModelListener.class)
public class BackgroundTaskModelListener
	extends BaseModelListener<BackgroundTask> {

	@Override
	public void onAfterCreate(BackgroundTask backgroundTask)
		throws ModelListenerException {

		audit(EventTypes.ADD, backgroundTask);
	}

	@Override
	public void onAfterRemove(BackgroundTask backgroundTask)
		throws ModelListenerException {

		audit(EventTypes.DELETE, backgroundTask);
	}

	@Override
	public void onAfterUpdate(BackgroundTask backgroundTask)
		throws ModelListenerException {

		audit(EventTypes.UPDATE, backgroundTask);
	}

	protected void audit(String eventType, BackgroundTask backgroundTask)
		throws ModelListenerException {

		try {
			long backgroundTaskId = backgroundTask.getBackgroundTaskId();

			AuditMessage auditMessage = AuditMessageBuilder.buildAuditMessage(
				eventType, BackgroundTask.class.getName(), backgroundTaskId,
				null);

			boolean backgroundTaskCompleted = backgroundTask.isCompleted();

			JSONObject additionalInfoJSONObject =
				auditMessage.getAdditionalInfo();

			additionalInfoJSONObject.put(
				"backgroundTaskCompleted", backgroundTaskCompleted
			).put(
				"backgroundTaskExecutorClassName",
				backgroundTask.getTaskExecutorClassName()
			).put(
				"backgroundTaskId", backgroundTaskId
			).put(
				"backgroundTaskName", backgroundTask.getName()
			).put(
				"backgroundTaskStatusLabel", backgroundTask.getStatusLabel()
			).put(
				"backgroundTaskStatusMessage", backgroundTask.getStatusMessage()
			);

			if (backgroundTaskCompleted) {
				additionalInfoJSONObject.put(
					"completionDate", backgroundTask.getCompletionDate());
			}

			String operation = _getOperation(
				backgroundTask.getTaskExecutorClassName());

			if (operation == null) {
				auditMessage.setMessage(
					AuditMessageHelperUtil.getMessage(
						eventType, auditMessage.getClassName(),
						backgroundTask.getName(), backgroundTaskId));
			}
			else {

				// Log a backup/restore only when it starts, ends or is deleted

				if (eventType.equals(EventTypes.UPDATE) &&
					!backgroundTaskCompleted) {

					return;
				}

				_auditBackupOrRestore(
					auditMessage, eventType, operation, backgroundTask);
			}

			_auditRouter.route(auditMessage);
		}
		catch (Exception exception) {
			if (_log.isWarnEnabled()) {
				_log.warn("Unable to route audit message", exception);
			}
		}
	}

	private static String _getOperation(String taskExecutorClassName) {
		if (taskExecutorClassName == null) {
			return null;
		}

		String shortName = taskExecutorClassName.substring(
			taskExecutorClassName.lastIndexOf('.') + 1);

		if (shortName.endsWith("ExportBackgroundTaskExecutor")) {
			return "Backup";
		}

		if (shortName.endsWith("ImportBackgroundTaskExecutor")) {
			return "Restore";
		}

		return null;
	}

	private void _auditBackupOrRestore(
		AuditMessage auditMessage, String eventType, String operation,
		BackgroundTask backgroundTask) {

		JSONObject additionalInfoJSONObject = auditMessage.getAdditionalInfo();

		additionalInfoJSONObject.put("operation", operation);

		// Updates run on a background thread with no request user

		if (auditMessage.getUserId() <= 0) {
			auditMessage.setUserId(backgroundTask.getUserId());
			auditMessage.setUserName(backgroundTask.getUserName());
		}

		additionalInfoJSONObject.put(
			"requestedByUserId", backgroundTask.getUserId()
		).put(
			"requestedByUserName", backgroundTask.getUserName()
		);

		String siteName = null;

		Group group = _groupLocalService.fetchGroup(
			backgroundTask.getGroupId());

		if (group != null) {
			try {
				siteName = group.getDescriptiveName();
			}
			catch (Exception exception) {
				siteName = group.getName(group.getDefaultLanguageId());
			}

			additionalInfoJSONObject.put(
				"sourceGroupId", group.getGroupId()
			).put(
				"sourceSiteName", siteName
			);
		}

		String fileName = null;

		try {
			List<FileEntry> fileEntries =
				backgroundTask.getAttachmentsFileEntries();

			if (!fileEntries.isEmpty()) {
				FileEntry fileEntry = fileEntries.get(0);

				fileName = fileEntry.getFileName();

				additionalInfoJSONObject.put(
					"fileEntryUuid", fileEntry.getUuid()
				).put(
					"fileName", fileName
				);
			}
		}
		catch (Exception exception) {
			if (_log.isDebugEnabled()) {
				_log.debug(exception, exception);
			}
		}

		StringBuilder sb = new StringBuilder();

		sb.append(operation);
		sb.append(" of site ");
		sb.append((siteName != null) ? siteName : backgroundTask.getGroupId());
		sb.append(" requested by ");
		sb.append(backgroundTask.getUserName());

		if (fileName != null) {
			sb.append(" (file ");
			sb.append(fileName);
			sb.append(")");
		}

		if (eventType.equals(EventTypes.ADD)) {
			sb.append(" was started");
		}
		else if (eventType.equals(EventTypes.DELETE)) {
			sb.append(" was deleted");
		}
		else {
			sb.append(" finished with status ");
			sb.append(backgroundTask.getStatusLabel());
		}

		sb.append(StringPool.PERIOD);

		auditMessage.setMessage(sb.toString());
	}

	private static final Log _log = LogFactoryUtil.getLog(
		BackgroundTaskModelListener.class);

	@Reference
	private AuditRouter _auditRouter;

	@Reference
	private GroupLocalService _groupLocalService;

}