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

package com.liferay.portal.security.audit.storage.internal.upgrade.v2_0_2;

import com.liferay.petra.string.StringBundler;
import com.liferay.portal.kernel.dao.db.DB;
import com.liferay.portal.kernel.dao.db.DBManagerUtil;
import com.liferay.portal.kernel.dao.db.DBType;
import com.liferay.portal.kernel.dao.db.Index;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.upgrade.UpgradeProcess;
import com.liferay.portal.kernel.util.LoggingTimer;
import com.liferay.portal.kernel.util.StringUtil;

import java.util.List;

/**
 * @author Yousef
 */
public class UpgradeAuditEventIndex extends UpgradeProcess {

	@Override
	protected void doUpgrade() throws Exception {
		try (LoggingTimer loggingTimer = new LoggingTimer()) {
			DB db = DBManagerUtil.getDB();

			if (_hasIndex(db, _INDEX_NAME)) {
				if (_log.isInfoEnabled()) {
					_log.info(
						StringBundler.concat(
							"Index ", _INDEX_NAME, " already exists on ",
							_TABLE_NAME));
				}

				return;
			}

			String createIndexSQL = StringBundler.concat(
				"create index ", _INDEX_NAME, " on ", _TABLE_NAME,
				" (className, classPK, eventType, createDate DESC)");

			if (db.getDBType() == DBType.ORACLE) {
				try {
					runSQL(createIndexSQL + " online");

					return;
				}
				catch (Exception exception) {
					if (_log.isWarnEnabled()) {
						_log.warn(
							"Unable to create index " + _INDEX_NAME +
								" online, retrying without ONLINE",
							exception);
					}
				}
			}

			runSQL(createIndexSQL);
		}
	}

	private boolean _hasIndex(DB db, String indexName) throws Exception {
		List<Index> indexes = db.getIndexes(connection);

		for (Index index : indexes) {
			if (StringUtil.equalsIgnoreCase(index.getIndexName(), indexName)) {
				return true;
			}
		}

		return false;
	}

	private static final String _INDEX_NAME = "IX_AUDIT_USER_AFTER";

	private static final String _TABLE_NAME = "Audit_AuditEvent";

	private static final Log _log = LogFactoryUtil.getLog(
		UpgradeAuditEventIndex.class);

}