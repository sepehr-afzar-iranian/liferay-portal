/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React from 'react';

import SidebarPanel from '../../../SidebarPanel';
import {BaseRoleType} from '../../shared-components/BaseRoleType';

const RoleType = ({subSectionIdentifier, subSectionsLength, ...otherProps}) => {
	const {autoCreate, roleName, roleType} = otherProps.restProps;

	return (
		<SidebarPanel panelTitle={Liferay.Language.get('selected-role')}>
			<BaseRoleType
				{...otherProps}
				autoCreate={autoCreate}
				buttonName={Liferay.Language.get('new-section')}
				identifier={subSectionIdentifier}
				inputLabel={Liferay.Language.get('role-type')}
				roleName={roleName}
				roleType={roleType}
				sectionsLength={subSectionsLength}
			/>
		</SidebarPanel>
	);
};

export default RoleType;
