/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

// The real frontend-js-web pulls in CSS Jest cannot parse; specs spy on these.

module.exports = {
	fetch: jest.fn(() => Promise.resolve({json: async () => ({})})),
	openToast: jest.fn(),
};
